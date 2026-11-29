import { GoogleGenAI } from '@google/genai';
import { prisma } from '@/lib/db/prisma';
import type { AuthSessionUser } from '@/lib/auth/session';
import type {
  AIDoubtContext,
  AIDoubtResponse,
  ChatMessageDTO,
  ContextMode,
  ConversationSummary,
  ImageAttachmentInput,
  LectureKnowledgeDTO,
  SourceReference,
  TutorLanguage,
  VideoProcessingStatus,
} from './types';
import {
  buildSetuTutorPrompt,
  getMissingGeminiKeyMessage,
} from './grounding';
import type {
  ChapterContextData,
  LectureContextData,
} from './grounding';
import {
  checkUserAIRateLimit,
  validateImageAttachment,
  validateStudentMessage,
} from './rate-limit';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.1-flash-lite';
const GEMINI_TEXT_TIMEOUT_MS = 75_000;
const GEMINI_VIDEO_TIMEOUT_MS = 120_000;

export interface GeminiConfig {
  apiKey: string;
  model: string;
}

/**
 * Reads Gemini credentials strictly from server environment variables.
 * Rejects blank values or obvious placeholder tokens.
 */
export function getGeminiConfig(): GeminiConfig | null {
  const rawKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!rawKey) return null;

  const lower = rawKey.toLowerCase();
  if (
    lower.includes('your_') ||
    lower.includes('placeholder') ||
    lower === 'changeme' ||
    rawKey.length < 16
  ) {
    return null;
  }

  const rawModel = (process.env.GEMINI_MODEL || '').trim();
  const model =
    rawModel &&
      !rawModel.toLowerCase().startsWith('any model') &&
      !rawModel.toLowerCase().includes('placeholder')
      ? rawModel
      : DEFAULT_GEMINI_MODEL;

  return { apiKey: rawKey, model };
}

export function isGeminiConfigured(): boolean {
  return getGeminiConfig() !== null;
}

function createGeminiClient(config: GeminiConfig): GoogleGenAI {
  return new GoogleGenAI({ apiKey: config.apiKey, apiVersion: 'v1beta' });
}

function extractInteractionText(interaction: any): string {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  const parts: string[] = [];
  for (const step of steps) {
    if (typeof step?.text === 'string') parts.push(step.text);
    const contents = Array.isArray(step?.content) ? step.content : [];
    for (const c of contents) {
      if (c?.type === 'text' && typeof c.text === 'string') parts.push(c.text);
    }
  }
  return parts.join('\n').trim();
}

function parseJsonArray<T = string>(raw: string | null | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function canonicalYouTubeWatchUrl(youtubeVideoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeVideoId)}`;
}

/**
 * Safely derives server-authenticated learner profile & class level.
 * Never trusts client-supplied classNumber or learnerId.
 */
export async function resolveAuthenticatedLearner(user: AuthSessionUser): Promise<{
  learnerId: string;
  classLevel: number;
  rollAlias: string;
}> {
  if (user.learnerId) {
    const existing = await prisma.learner.findUnique({
      where: { id: user.learnerId },
      select: { id: true, classLevel: true, rollAlias: true },
    });
    if (existing) {
      return {
        learnerId: existing.id,
        classLevel: existing.classLevel || 8,
        rollAlias: existing.rollAlias,
      };
    }
  }

  const byUser = await prisma.learner.findFirst({
    where: { userId: user.id },
    select: { id: true, classLevel: true, rollAlias: true },
  });
  if (byUser) {
    return {
      learnerId: byUser.id,
      classLevel: byUser.classLevel || 8,
      rollAlias: byUser.rollAlias,
    };
  }

  // Admin/Volunteer/Institution previewing tutor keeps safe fallback ID tied to authenticated user
  return {
    learnerId: `user:${user.id}`,
    classLevel: user.classLevel && user.classLevel >= 6 && user.classLevel <= 10 ? user.classLevel : 8,
    rollAlias: `USR-${user.id.slice(-4).toUpperCase()}`,
  };
}

/**
 * Retrieves verified NCERT chapter, subject, topics, notes, and approved videos from DB.
 */
export async function getChapterContext(chapterId: string): Promise<ChapterContextData | null> {
  if (!chapterId || chapterId === 'global-doubt' || chapterId === 'dashboard-doubt') {
    return null;
  }

  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: {
      subject: {
        include: { class: true },
      },
      topics: {
        where: { syllabusStatus: 'CURRENT_2026_27' },
        orderBy: { order: 'asc' },
      },
      notes: {
        orderBy: { createdAt: 'asc' },
      },
      videos: {
        where: {
          isApproved: true,
          syllabusStatus: 'CURRENT_2026_27',
        },
        orderBy: [{ isRecommended: 'desc' }, { order: 'asc' }],
        take: 15,
      },
    },
  });

  if (!chapter) return null;

  const importantPoints = await prisma.chapterImportantPoint.findMany({
    where: { chapterId: chapter.id },
    orderBy: { createdAt: 'asc' },
    take: 12,
  });

  return {
    chapterId: chapter.id,
    classNumber: chapter.subject.class.classNumber,
    subjectId: chapter.subjectId,
    subjectName: chapter.subject.name,
    bookName: chapter.textbookName || chapter.subject.bookName || 'NCERT',
    academicSession: chapter.academicSession || chapter.subject.academicSession || '2026-27',
    textbookEdition: chapter.textbookEdition || chapter.subject.textbookEdition || 'NCERT 2026-27',
    chapterNumber: chapter.chapterNumber,
    chapterTitle: chapter.title,
    chapterDescription: chapter.description || undefined,
    topics: chapter.topics.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
    })),
    notes: chapter.notes.map((n) => ({
      title: n.title,
      contentMarkdown: n.contentMarkdown,
      keyFormulas: n.keyFormulas,
      summary: n.summary,
    })),
    importantPoints: importantPoints.map((p) => ({
      category: p.category,
      title: p.title,
      content: p.content,
      examTip: p.examTip,
    })),
    verifiedLectures: chapter.videos.map((v) => ({
      id: v.id,
      title: v.title,
      youtubeVideoId: v.youtubeVideoId,
      lectureType: v.lectureType,
    })),
  };
}

/**
 * Resolves exact server-verified lecture record and any cached LectureKnowledge.
 * Strictly ignores any URL passed from the browser and uses only verified DB records.
 */
export async function getLectureContext(params: {
  lectureVideoId?: string;
  youtubeVideoId?: string;
  lessonId?: string;
  chapterId?: string;
}): Promise<LectureContextData | null> {
  let video = null;

  if (params.lectureVideoId) {
    video = await prisma.learningVideo.findUnique({
      where: { id: params.lectureVideoId },
      include: { topic: true },
    });
    if (!video) {
      video = await prisma.learningVideo.findUnique({
        where: { youtubeVideoId: params.lectureVideoId },
        include: { topic: true },
      });
    }
  }

  if (!video && params.youtubeVideoId) {
    video = await prisma.learningVideo.findUnique({
      where: { youtubeVideoId: params.youtubeVideoId },
      include: { topic: true },
    });
  }

  // Fallback check via Lesson if lessonId was passed
  let lessonRef: { id: string; title: string; chapterId: string; videoUrl: string; lessonNumber: number; lectureType: string } | null = null;
  if (!video && params.lessonId) {
    lessonRef = await prisma.lesson.findUnique({
      where: { id: params.lessonId },
      select: { id: true, title: true, chapterId: true, videoUrl: true, lessonNumber: true, lectureType: true },
    });

    if (lessonRef?.videoUrl) {
      const ytMatch = lessonRef.videoUrl.match(/(?:v=|youtu\.be\/|\/embed\/)([a-zA-Z0-9_-]{11})/);
      const extractedId = ytMatch?.[1];
      if (extractedId) {
        video = await prisma.learningVideo.findUnique({
          where: { youtubeVideoId: extractedId },
          include: { topic: true },
        });
      }
      if (!video) {
        const targetChapterId = params.chapterId || lessonRef.chapterId;
        video = await prisma.learningVideo.findFirst({
          where: { chapterId: targetChapterId, isApproved: true, syllabusStatus: 'CURRENT_2026_27' },
          include: { topic: true },
          orderBy: [{ order: 'asc' }],
        });
      }
    }
  }

  if (!video || !video.isApproved) {
    return null;
  }

  // Verify chapter alignment if chapterId provided
  if (params.chapterId && video.chapterId && video.chapterId !== params.chapterId) {
    return null;
  }

  const cached = await prisma.lectureKnowledge.findFirst({
    where: {
      OR: [{ videoId: video.id }, { youtubeVideoId: video.youtubeVideoId }],
    },
  });

  const knowledge: LectureKnowledgeDTO | null = cached
    ? {
      id: cached.id,
      videoId: cached.videoId,
      youtubeVideoId: cached.youtubeVideoId,
      sourceUrl: cached.sourceUrl,
      processingStatus: cached.processingStatus as VideoProcessingStatus,
      videoSummary: cached.videoSummary,
      transcriptOrVerifiedNotes: cached.transcriptOrVerifiedNotes,
      keyConcepts: parseJsonArray<string>(cached.keyConceptsJson),
      importantExamples: parseJsonArray<string>(cached.importantExamplesJson),
      formulas: parseJsonArray<string>(cached.formulasJson),
      verifiedTimestamps: parseJsonArray<{ time: string; label: string }>(cached.verifiedTimestampsJson),
      modelUsed: cached.modelUsed,
      errorMessage: cached.errorMessage,
      lastAnalyzedAt: cached.lastAnalyzedAt ? cached.lastAnalyzedAt.toISOString() : null,
    }
    : null;

  const sourceUrl =
    video.youtubeUrl && video.youtubeUrl.startsWith('https://www.youtube.com/watch')
      ? video.youtubeUrl
      : canonicalYouTubeWatchUrl(video.youtubeVideoId);

  return {
    videoId: video.id,
    youtubeVideoId: video.youtubeVideoId,
    sourceUrl,
    title: video.title,
    lectureNumber: video.order || 1,
    lectureType: video.lectureType || 'Concept Explanation',
    duration: video.duration || 'Full Lecture',
    description: video.description,
    topicName: video.topic?.name || null,
    chapterId: video.chapterId || params.chapterId || '',
    lessonId: lessonRef?.id,
    knowledge,
  };
}

/**
 * Checks whether a YouTube video is publicly reachable via oEmbed without bypassing any restrictions.
 */
export async function checkYouTubePublicAvailability(youtubeUrl: string): Promise<{
  accessible: boolean;
  reason?: string;
}> {
  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeUrl)}&format=json`;
    const res = await fetch(endpoint, {
      method: 'GET',
      signal: AbortSignal.timeout(4500),
    });

    if (res.ok) {
      return { accessible: true };
    }
    if (res.status === 401 || res.status === 403) {
      return {
        accessible: false,
        reason: 'This video is private, unlisted, or embedding is disabled by its publisher.',
      };
    }
    if (res.status === 404) {
      return {
        accessible: false,
        reason: 'This YouTube lecture video could not be found publicly.',
      };
    }
    return {
      accessible: false,
      reason: `YouTube metadata check returned HTTP ${res.status}.`,
    };
  } catch (err) {
    return {
      accessible: false,
      reason: err instanceof Error ? err.message : 'Unable to reach YouTube public metadata endpoint.',
    };
  }
}

function classifyGeminiError(err: unknown): {
  errorCode: NonNullable<AIDoubtResponse['errorCode']>;
  publicMessage: string;
} {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key') ||
    lower.includes('api key not valid') ||
    lower.includes('status: 401') ||
    lower.includes('status: 403') ||
    lower.includes('unauthenticated') ||
    lower.includes('permission_denied')
  ) {
    return {
      errorCode: 'INVALID_API_KEY',
      publicMessage: 'The server Gemini API credential was rejected. Please contact the administrator to update GEMINI_API_KEY.',
    };
  }

  if (lower.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted') || lower.includes('rate limit')) {
    return {
      errorCode: 'RATE_LIMITED',
      publicMessage: 'Setu AI Tutor is temporarily busy due to high request volume. Please try again in a moment.',
    };
  }

  if (lower.includes('abort') || lower.includes('timeout') || lower.includes('timed out') || lower.includes('deadline_exceeded')) {
    return {
      errorCode: 'TIMEOUT',
      publicMessage: 'The request took too long to complete. Please try asking again.',
    };
  }

  if (
    lower.includes('video') &&
    (lower.includes('private') ||
      lower.includes('unavailable') ||
      lower.includes('not found') ||
      lower.includes('cannot access') ||
      lower.includes('unable to process') ||
      lower.includes('permission'))
  ) {
    return {
      errorCode: 'VIDEO_INACCESSIBLE',
      publicMessage: 'This lecture video could not be accessed publicly for inspection.',
    };
  }

  if (lower.includes('safety') || lower.includes('blocked')) {
    return {
      errorCode: 'SAFETY_BLOCKED',
      publicMessage: 'Please rephrase your question clearly around your school subject or textbook topic.',
    };
  }

  return {
    errorCode: 'API_ERROR',
    publicMessage: 'Setu AI Tutor is temporarily unavailable. Please try again in a moment.',
  };
}

function shouldFallbackFromInteractionsError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  const authOrRate =
    msg.includes('api_key_invalid') ||
    msg.includes('invalid api key') ||
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('429') ||
    msg.includes('quota');
  if (authOrRate) return false;
  return (
    msg.includes('interaction') ||
    msg.includes('not found') ||
    msg.includes('not supported') ||
    msg.includes('404') ||
    msg.includes('400') ||
    msg.includes('unimplemented')
  );
}

/**
 * Processes and caches structured educational knowledge from an eligible public YouTube lecture.
 * Only marks processingStatus = 'READY' after successful Gemini inspection.
 */
export async function prepareOrRefreshLectureKnowledge(params: {
  videoId: string;
  userId: string;
  forceRefresh?: boolean;
}): Promise<{
  success: boolean;
  knowledge?: LectureKnowledgeDTO;
  error?: string;
  errorCode?: string;
}> {
  const config = getGeminiConfig();
  const lecture = await getLectureContext({ lectureVideoId: params.videoId });
  if (!lecture) {
    return { success: false, error: 'Verified lecture record not found.', errorCode: 'NOT_FOUND' };
  }

  if (lecture.knowledge && lecture.knowledge.processingStatus === 'READY' && !params.forceRefresh) {
    return { success: true, knowledge: lecture.knowledge };
  }

  if (!config) {
    return {
      success: false,
      error: getMissingGeminiKeyMessage(),
      errorCode: 'AI_NOT_CONFIGURED',
    };
  }

  const startMs = Date.now();
  const availability = await checkYouTubePublicAvailability(lecture.sourceUrl);
  if (!availability.accessible) {
    const saved = await prisma.lectureKnowledge.upsert({
      where: { videoId: lecture.videoId },
      update: {
        youtubeVideoId: lecture.youtubeVideoId,
        chapterId: lecture.chapterId || null,
        sourceUrl: lecture.sourceUrl,
        processingStatus: 'VIDEO_INACCESSIBLE',
        errorMessage: availability.reason || 'Public YouTube access check failed.',
        lastAnalyzedAt: new Date(),
      },
      create: {
        lectureId: lecture.lessonId || null,
        videoId: lecture.videoId,
        youtubeVideoId: lecture.youtubeVideoId,
        chapterId: lecture.chapterId || null,
        sourceUrl: lecture.sourceUrl,
        processingStatus: 'VIDEO_INACCESSIBLE',
        errorMessage: availability.reason || 'Public YouTube access check failed.',
        lastAnalyzedAt: new Date(),
      },
    });

    await prisma.aIUsageLog.create({
      data: {
        userId: params.userId,
        endpoint: 'lecture-knowledge',
        model: config.model,
        usedVideoInput: false,
        latencyMs: Date.now() - startMs,
        status: 'ERROR',
        errorCode: 'VIDEO_INACCESSIBLE',
      },
    });

    return {
      success: false,
      error: availability.reason || 'Lecture video is not publicly accessible.',
      errorCode: 'VIDEO_INACCESSIBLE',
      knowledge: {
        id: saved.id,
        videoId: saved.videoId,
        youtubeVideoId: saved.youtubeVideoId,
        sourceUrl: saved.sourceUrl,
        processingStatus: 'VIDEO_INACCESSIBLE',
        keyConcepts: [],
        importantExamples: [],
        formulas: [],
        verifiedTimestamps: [],
        errorMessage: saved.errorMessage,
        lastAnalyzedAt: saved.lastAnalyzedAt?.toISOString() || null,
      },
    };
  }

  const ai = createGeminiClient(config);
  const extractionPrompt = [
    `Analyze this CBSE / NCERT school lecture video titled "${lecture.title}".`,
    'Return ONLY valid JSON (no markdown fences) with these exact keys:',
    '{',
    '  "videoSummary": "Concise 2-4 sentence summary of what the teacher actually covers in this video.",',
    '  "keyConcepts": ["Up to 6 core concepts explicitly taught in the video"],',
    '  "importantExamples": ["Up to 4 worked examples or illustrations actually shown"],',
    '  "formulas": ["Up to 5 formulas, rules, or definitions stated"],',
    '  "verifiedTimestamps": [{"time": "MM:SS", "label": "Topic covered at that timestamp"}]',
    '}',
    'Only include timestamps that you can directly verify from the video.',
  ].join('\n');

  try {
    let rawOutput = '';
    let promptTokens = 0;
    let outputTokens = 0;
    let totalTokens = 0;

    try {
      const interaction = await ai.interactions.create(
        {
          model: config.model,
          input: [
            { type: 'video', uri: lecture.sourceUrl },
            { type: 'text', text: extractionPrompt },
          ],
          generation_config: {
            temperature: 0.1,
            max_output_tokens: 1500,
          },
          store: false,
        },
        { timeout: GEMINI_VIDEO_TIMEOUT_MS }
      );
      rawOutput = extractInteractionText(interaction);
      promptTokens = interaction.usage?.total_input_tokens || 0;
      outputTokens = interaction.usage?.total_output_tokens || 0;
      totalTokens = interaction.usage?.total_tokens || promptTokens + outputTokens;
    } catch (interErr) {
      if (!shouldFallbackFromInteractionsError(interErr)) {
        throw interErr;
      }
      const response = await ai.models.generateContent({
        model: config.model,
        contents: [
          { fileData: { fileUri: lecture.sourceUrl } },
          { text: extractionPrompt },
        ],
        config: {
          temperature: 0.1,
          maxOutputTokens: 1500,
          abortSignal: AbortSignal.timeout(GEMINI_VIDEO_TIMEOUT_MS),
        },
      });
      rawOutput = response.text || '';
      promptTokens = response.usageMetadata?.promptTokenCount || 0;
      outputTokens = response.usageMetadata?.candidatesTokenCount || 0;
      totalTokens = response.usageMetadata?.totalTokenCount || promptTokens + outputTokens;
    }

    const cleanedJson = rawOutput
      .trim()
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleanedJson);

    const videoSummary = typeof parsed.videoSummary === 'string' ? parsed.videoSummary.trim() : '';
    if (!videoSummary) {
      throw new Error('Structured lecture summary could not be extracted.');
    }

    const keyConcepts = Array.isArray(parsed.keyConcepts) ? parsed.keyConcepts.slice(0, 8).map(String) : [];
    const importantExamples = Array.isArray(parsed.importantExamples) ? parsed.importantExamples.slice(0, 6).map(String) : [];
    const formulas = Array.isArray(parsed.formulas) ? parsed.formulas.slice(0, 6).map(String) : [];
    const verifiedTimestamps = Array.isArray(parsed.verifiedTimestamps)
      ? parsed.verifiedTimestamps
        .filter((t: any) => t && typeof t.time === 'string' && typeof t.label === 'string')
        .slice(0, 10)
      : [];

    const saved = await prisma.lectureKnowledge.upsert({
      where: { videoId: lecture.videoId },
      update: {
        youtubeVideoId: lecture.youtubeVideoId,
        chapterId: lecture.chapterId || null,
        sourceUrl: lecture.sourceUrl,
        processingStatus: 'READY',
        videoSummary,
        keyConceptsJson: JSON.stringify(keyConcepts),
        importantExamplesJson: JSON.stringify(importantExamples),
        formulasJson: JSON.stringify(formulas),
        verifiedTimestampsJson: JSON.stringify(verifiedTimestamps),
        modelUsed: config.model,
        errorMessage: null,
        lastAnalyzedAt: new Date(),
      },
      create: {
        lectureId: lecture.lessonId || null,
        videoId: lecture.videoId,
        youtubeVideoId: lecture.youtubeVideoId,
        chapterId: lecture.chapterId || null,
        sourceUrl: lecture.sourceUrl,
        processingStatus: 'READY',
        videoSummary,
        keyConceptsJson: JSON.stringify(keyConcepts),
        importantExamplesJson: JSON.stringify(importantExamples),
        formulasJson: JSON.stringify(formulas),
        verifiedTimestampsJson: JSON.stringify(verifiedTimestamps),
        modelUsed: config.model,
        errorMessage: null,
        lastAnalyzedAt: new Date(),
      },
    });

    await prisma.aIUsageLog.create({
      data: {
        userId: params.userId,
        endpoint: 'lecture-knowledge',
        model: config.model,
        promptTokens,
        outputTokens,
        totalTokens,
        usedVideoInput: true,
        latencyMs: Date.now() - startMs,
        status: 'SUCCESS',
      },
    });

    return {
      success: true,
      knowledge: {
        id: saved.id,
        videoId: saved.videoId,
        youtubeVideoId: saved.youtubeVideoId,
        sourceUrl: saved.sourceUrl,
        processingStatus: 'READY',
        videoSummary: saved.videoSummary,
        transcriptOrVerifiedNotes: saved.transcriptOrVerifiedNotes,
        keyConcepts,
        importantExamples,
        formulas,
        verifiedTimestamps,
        modelUsed: saved.modelUsed,
        lastAnalyzedAt: saved.lastAnalyzedAt?.toISOString() || null,
      },
    };
  } catch (err) {
    const classified = classifyGeminiError(err);
    const statusToSave = classified.errorCode === 'VIDEO_INACCESSIBLE' ? 'VIDEO_INACCESSIBLE' : 'FAILED';

    await prisma.lectureKnowledge.upsert({
      where: { videoId: lecture.videoId },
      update: {
        youtubeVideoId: lecture.youtubeVideoId,
        chapterId: lecture.chapterId || null,
        sourceUrl: lecture.sourceUrl,
        processingStatus: statusToSave,
        errorMessage: classified.publicMessage,
        lastAnalyzedAt: new Date(),
      },
      create: {
        lectureId: lecture.lessonId || null,
        videoId: lecture.videoId,
        youtubeVideoId: lecture.youtubeVideoId,
        chapterId: lecture.chapterId || null,
        sourceUrl: lecture.sourceUrl,
        processingStatus: statusToSave,
        errorMessage: classified.publicMessage,
        lastAnalyzedAt: new Date(),
      },
    });

    await prisma.aIUsageLog.create({
      data: {
        userId: params.userId,
        endpoint: 'lecture-knowledge',
        model: config.model,
        usedVideoInput: true,
        latencyMs: Date.now() - startMs,
        status: 'ERROR',
        errorCode: classified.errorCode,
      },
    });

    return {
      success: false,
      error: classified.publicMessage,
      errorCode: classified.errorCode,
    };
  }
}

/**
 * Ensures/updates an owned AIConversation record cleanly.
 */
export async function saveConversation(params: {
  userId: string;
  learnerId: string;
  conversationId?: string;
  context: AIDoubtContext;
  lastMessagePreview?: string;
}) {
  const { userId, learnerId, conversationId, context, lastMessagePreview } = params;

  if (conversationId) {
    const existing = await prisma.aIConversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ userId }, { learnerId }],
      },
    });

    if (existing) {
      return prisma.aIConversation.update({
        where: { id: existing.id },
        data: {
          userId,
          classNumber: context.studentClass,
          subjectId: context.subjectId || existing.subjectId,
          subjectName: context.subject || existing.subjectName,
          chapterId: context.chapterId || existing.chapterId,
          chapterNumber: context.chapterNumber ?? existing.chapterNumber,
          chapterTitle: context.chapterTitle || existing.chapterTitle,
          topicTitle: context.topicTitle || existing.topicTitle,
          lectureVideoId: context.lectureVideoId ?? existing.lectureVideoId,
          lectureTitle: context.lectureTitle || existing.lectureTitle,
          contextMode: context.contextMode,
          language: context.language,
          ...(lastMessagePreview ? { lastMessagePreview: lastMessagePreview.slice(0, 180) } : {}),
          updatedAt: new Date(),
        },
      });
    }
  }

  return prisma.aIConversation.create({
    data: {
      userId,
      learnerId,
      classNumber: context.studentClass,
      subjectId: context.subjectId || null,
      subjectName: context.subject,
      chapterId: context.chapterId,
      chapterNumber: context.chapterNumber,
      chapterTitle: context.chapterTitle,
      topicTitle: context.topicTitle || null,
      lectureVideoId: context.lectureVideoId || null,
      lectureTitle: context.lectureTitle || null,
      contextMode: context.contextMode,
      language: context.language,
      title: `${context.subject}: ${context.chapterTitle}`.slice(0, 120),
      lastMessagePreview: lastMessagePreview ? lastMessagePreview.slice(0, 180) : null,
    },
  });
}

/**
 * Fetches owned conversation history list or single conversation messages.
 * Strictly isolated per authenticated student (userId / learnerId).
 */
export async function getConversationHistory(params: {
  userId: string;
  learnerId: string;
  conversationId?: string;
  chapterId?: string;
  lectureVideoId?: string;
  contextMode?: ContextMode;
  limit?: number;
}): Promise<{
  conversations: ConversationSummary[];
  activeConversationId?: string;
  messages: ChatMessageDTO[];
}> {
  const { userId, learnerId, conversationId, chapterId, lectureVideoId, contextMode, limit = 25 } = params;

  const ownerFilter = { OR: [{ userId }, { learnerId }] };

  const recentConversations = await prisma.aIConversation.findMany({
    where: ownerFilter,
    orderBy: { updatedAt: 'desc' },
    take: limit,
    include: {
      _count: { select: { messages: true } },
    },
  });

  const summaries: ConversationSummary[] = recentConversations.map((c) => ({
    id: c.id,
    title: c.title || c.chapterTitle || 'Study Doubt',
    classNumber: c.classNumber,
    subjectId: c.subjectId,
    subjectName: c.subjectName,
    chapterId: c.chapterId,
    chapterNumber: c.chapterNumber,
    chapterTitle: c.chapterTitle,
    lectureVideoId: c.lectureVideoId,
    lectureTitle: c.lectureTitle,
    contextMode: (c.contextMode === 'CURRENT_LECTURE' ? 'CURRENT_LECTURE' : 'ENTIRE_CHAPTER') as ContextMode,
    language: (c.language === 'Hindi' || c.language === 'Hinglish' ? c.language : 'English') as TutorLanguage,
    lastMessagePreview: c.lastMessagePreview,
    updatedAt: c.updatedAt.toISOString(),
    messageCount: c._count.messages,
  }));

  let targetConversation = null;

  if (conversationId) {
    targetConversation = await prisma.aIConversation.findFirst({
      where: {
        id: conversationId,
        ...ownerFilter,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 60,
          include: { sourceReferences: true },
        },
      },
    });
  } else if (chapterId) {
    targetConversation = await prisma.aIConversation.findFirst({
      where: {
        ...ownerFilter,
        chapterId,
        ...(lectureVideoId ? { lectureVideoId } : {}),
        ...(contextMode ? { contextMode } : {}),
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 60,
          include: { sourceReferences: true },
        },
      },
    });
  }

  const messages: ChatMessageDTO[] = targetConversation
    ? targetConversation.messages.map((m) => {
      const refs =
        m.sourceReferences && m.sourceReferences.length > 0
          ? m.sourceReferences.map((r) => ({
            type: r.type as SourceReference['type'],
            title: r.title,
            detail: r.detail || undefined,
            url: r.url || undefined,
          }))
          : parseJsonArray<SourceReference>(m.sourceReferencesJson);

      return {
        id: m.id,
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
        contextMode: (m.contextMode === 'CURRENT_LECTURE' ? 'CURRENT_LECTURE' : 'ENTIRE_CHAPTER') as ContextMode,
        language: (m.language === 'Hindi' || m.language === 'Hinglish' ? m.language : 'English') as TutorLanguage,
        hasAttachment: m.hasAttachment,
        attachmentName: m.attachmentName,
        sourceReferences: refs,
        followUps: parseJsonArray<string>(m.followUpsJson),
        createdAt: m.createdAt.toISOString(),
      };
    })
    : [];

  return {
    conversations: summaries,
    activeConversationId: targetConversation?.id,
    messages,
  };
}

/**
 * Deletes an owned conversation with authorization check.
 */
export async function deleteOwnedConversation(params: {
  userId: string;
  learnerId: string;
  conversationId: string;
}): Promise<{ deleted: boolean }> {
  const existing = await prisma.aIConversation.findFirst({
    where: {
      id: params.conversationId,
      OR: [{ userId: params.userId }, { learnerId: params.learnerId }],
    },
    select: { id: true },
  });

  if (!existing) {
    return { deleted: false };
  }

  await prisma.aIConversation.delete({ where: { id: existing.id } });
  return { deleted: true };
}

/**
 * Primary Ask Setu execution path:
 * - Authenticates learner class & DB curriculum context server-side
 * - Validates input, attachment, and rate limits
 * - Attaches cached LectureKnowledge or direct public YouTube lecture URL via @google/genai
 * - Streams real Gemini tokens via Interactions API (or official SDK fallback)
 * - Logs token usage and saves conversation history cleanly
 */
export async function answerStudentDoubt(params: {
  user: AuthSessionUser;
  clientContext: Partial<AIDoubtContext>;
  userMessage: string;
  imageAttachment?: ImageAttachmentInput | null;
  onMeta?: (meta: {
    conversationId: string;
    usedVideoInput: boolean;
    videoAccessStatus: VideoProcessingStatus;
    sourceReferences: SourceReference[];
    resolvedContext: AIDoubtContext;
  }) => void;
  onChunk?: (textDelta: string) => void;
  abortSignal?: AbortSignal;
}): Promise<AIDoubtResponse> {
  const startMs = Date.now();
  const { user, clientContext, userMessage, imageAttachment, onMeta, onChunk, abortSignal } = params;

  const learner = await resolveAuthenticatedLearner(user);

  const msgCheck = validateStudentMessage(userMessage);
  if (!msgCheck.valid) {
    return {
      answer: msgCheck.errorMessage || 'Invalid question.',
      sourceReferences: [],
      followUps: [],
      isGrounded: false,
      isConfigured: isGeminiConfigured(),
      error: msgCheck.errorMessage,
      errorCode: msgCheck.errorCode,
    };
  }

  const attachCheck = validateImageAttachment(imageAttachment);
  if (!attachCheck.valid) {
    return {
      answer: attachCheck.error || 'Invalid image attachment.',
      sourceReferences: [],
      followUps: [],
      isGrounded: false,
      isConfigured: isGeminiConfigured(),
      error: attachCheck.error,
      errorCode: 'INVALID_ATTACHMENT',
    };
  }

  const config = getGeminiConfig();
  if (!config) {
    await prisma.aIUsageLog.create({
      data: {
        userId: user.id,
        learnerId: learner.learnerId,
        endpoint: 'chat',
        model: DEFAULT_GEMINI_MODEL,
        status: 'UNCONFIGURED',
        errorCode: 'AI_NOT_CONFIGURED',
        latencyMs: Date.now() - startMs,
      },
    }).catch(() => { });

    return {
      answer: '',
      sourceReferences: [],
      followUps: [],
      isGrounded: false,
      isConfigured: false,
      error: getMissingGeminiKeyMessage(),
      errorCode: 'AI_NOT_CONFIGURED',
    };
  }

  const rateCheck = await checkUserAIRateLimit(user.id);
  if (!rateCheck.allowed) {
    await prisma.aIUsageLog.create({
      data: {
        userId: user.id,
        learnerId: learner.learnerId,
        endpoint: 'chat',
        model: config.model,
        status: 'RATE_LIMITED',
        errorCode: 'RATE_LIMITED',
        latencyMs: Date.now() - startMs,
      },
    }).catch(() => { });

    return {
      answer: '',
      sourceReferences: [],
      followUps: [],
      isGrounded: false,
      isConfigured: true,
      error: rateCheck.reason,
      errorCode: 'RATE_LIMITED',
    };
  }

  // Strictly resolve chapter & lecture context from database (never trust client videoUrl or class)
  const chapterId = clientContext.chapterId || 'global-doubt';
  const chapterData = await getChapterContext(chapterId);
  const lectureData = await getLectureContext({
    lectureVideoId: clientContext.lectureVideoId || clientContext.youtubeVideoId,
    youtubeVideoId: clientContext.youtubeVideoId,
    lessonId: clientContext.lessonId,
    chapterId: chapterData?.chapterId || (chapterId !== 'global-doubt' && chapterId !== 'dashboard-doubt' ? chapterId : undefined),
  });

  const resolvedMode: ContextMode =
    lectureData && clientContext.contextMode !== 'ENTIRE_CHAPTER'
      ? 'CURRENT_LECTURE'
      : clientContext.contextMode === 'CURRENT_LECTURE' && lectureData
        ? 'CURRENT_LECTURE'
        : 'ENTIRE_CHAPTER';

  const resolvedLanguage: TutorLanguage =
    clientContext.language === 'Hindi' || clientContext.language === 'Hinglish'
      ? clientContext.language
      : 'English';

  // Server-authoritative studentClass
  const verifiedClass = learner.classLevel;

  const resolvedContext: AIDoubtContext = {
    studentRollAlias: learner.rollAlias,
    studentClass: verifiedClass,
    board: 'CBSE',
    academicSession: chapterData?.academicSession || '2026-27',
    subjectId: chapterData?.subjectId || clientContext.subjectId,
    subject: chapterData?.subjectName || clientContext.subject || 'Science',
    bookName: chapterData?.bookName || 'NCERT',
    textbookEdition: chapterData?.textbookEdition || 'NCERT 2026-27',
    chapterId: chapterData?.chapterId || chapterId,
    chapterNumber: chapterData?.chapterNumber ?? clientContext.chapterNumber ?? 1,
    chapterTitle: chapterData?.chapterTitle || clientContext.chapterTitle || `${clientContext.subject || 'Curriculum'} Overview`,
    chapterDescription: chapterData?.chapterDescription,
    topicTitle: lectureData?.topicName || clientContext.topicTitle,
    lessonId: lectureData?.lessonId || clientContext.lessonId,
    lectureVideoId: lectureData?.videoId,
    youtubeVideoId: lectureData?.youtubeVideoId,
    videoUrl: lectureData?.sourceUrl,
    lectureTitle: lectureData?.title,
    lectureNumber: lectureData?.lectureNumber,
    videoTimestampSeconds: clientContext.videoTimestampSeconds,
    contextMode: resolvedMode,
    language: resolvedLanguage,
    conversationId: clientContext.conversationId,
    practiceQuestion: clientContext.practiceQuestion,
  };

  // Determine video understanding mode cleanly (Cached READY -> Public direct YouTube input -> Inaccessible transparent fallback)
  let videoAccessStatus: VideoProcessingStatus = 'NONE';
  let attachDirectYouTubeVideo = false;

  if (lectureData && resolvedMode === 'CURRENT_LECTURE') {
    if (lectureData.knowledge?.processingStatus === 'READY' && lectureData.knowledge.videoSummary) {
      videoAccessStatus = 'READY';
    } else if (lectureData.knowledge?.processingStatus === 'VIDEO_INACCESSIBLE') {
      videoAccessStatus = 'VIDEO_INACCESSIBLE';
    } else {
      const ytAvail = await checkYouTubePublicAvailability(lectureData.sourceUrl);
      if (ytAvail.accessible) {
        videoAccessStatus = 'READY';
        attachDirectYouTubeVideo = true;
      } else {
        videoAccessStatus = 'VIDEO_INACCESSIBLE';
        await prisma.lectureKnowledge.upsert({
          where: { videoId: lectureData.videoId },
          update: {
            processingStatus: 'VIDEO_INACCESSIBLE',
            errorMessage: ytAvail.reason || 'YouTube video unavailable publicly.',
            lastAnalyzedAt: new Date(),
          },
          create: {
            lectureId: lectureData.lessonId || null,
            videoId: lectureData.videoId,
            youtubeVideoId: lectureData.youtubeVideoId,
            chapterId: lectureData.chapterId || null,
            sourceUrl: lectureData.sourceUrl,
            processingStatus: 'VIDEO_INACCESSIBLE',
            errorMessage: ytAvail.reason || 'YouTube video unavailable publicly.',
            lastAnalyzedAt: new Date(),
          },
        }).catch(() => { });
      }
    }
  }

  // Ensure / resume owned conversation & retrieve prior history BEFORE appending user turn
  const conversation = await saveConversation({
    userId: user.id,
    learnerId: learner.learnerId,
    conversationId: clientContext.conversationId,
    context: resolvedContext,
    lastMessagePreview: msgCheck.cleaned,
  });
  resolvedContext.conversationId = conversation.id;

  const priorMessages = await prisma.aIMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: 'asc' },
    take: 14,
    select: { role: true, content: true },
  });

  const { systemInstruction, contextualTurnText, sourceReferences } = buildSetuTutorPrompt({
    context: resolvedContext,
    chapterData,
    lectureData,
    videoAccessStatus,
    userMessage: msgCheck.cleaned,
    historyMessages: priorMessages.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
    directVideoAttached: attachDirectYouTubeVideo,
  });

  if (onMeta) {
    onMeta({
      conversationId: conversation.id,
      usedVideoInput: attachDirectYouTubeVideo || (lectureData?.knowledge?.processingStatus === 'READY'),
      videoAccessStatus,
      sourceReferences,
      resolvedContext,
    });
  }

  // Persist user's validated message immediately so conversation turn order stays consistent
  await prisma.aIMessage.create({
    data: {
      conversationId: conversation.id,
      role: 'user',
      content: msgCheck.cleaned,
      contextMode: resolvedMode,
      language: resolvedLanguage,
      hasAttachment: Boolean(attachCheck.sanitized),
      attachmentName: attachCheck.sanitized?.fileName || null,
    },
  });

  const ai = createGeminiClient(config);
  const effectiveTimeoutMs = attachDirectYouTubeVideo ? GEMINI_VIDEO_TIMEOUT_MS : GEMINI_TEXT_TIMEOUT_MS;
  const timeoutController = new AbortController();
  const timeoutTimer = setTimeout(() => timeoutController.abort(), effectiveTimeoutMs);
  const forwardAbort = () => timeoutController.abort();
  if (abortSignal) {
    if (abortSignal.aborted) timeoutController.abort();
    else abortSignal.addEventListener('abort', forwardAbort, { once: true });
  }

  let fullAnswer = '';
  let promptTokens = 0;
  let outputTokens = 0;
  let totalTokens = 0;

  try {
    const interactionInputs: Array<any> = [];
    if (attachDirectYouTubeVideo && lectureData) {
      interactionInputs.push({
        type: 'video',
        uri: lectureData.sourceUrl,
      });
    }
    if (attachCheck.sanitized) {
      interactionInputs.push({
        type: 'image',
        data: attachCheck.sanitized.dataBase64,
        mime_type: attachCheck.sanitized.mimeType,
      });
    }
    interactionInputs.push({
      type: 'text',
      text: contextualTurnText,
    });

    try {
      const stream = await ai.interactions.create(
        {
          model: config.model,
          system_instruction: systemInstruction,
          input: interactionInputs,
          generation_config: {
            temperature: 0.25,
            top_p: 0.95,
            max_output_tokens: 2048,
          },
          stream: true,
          store: false,
        },
        { signal: timeoutController.signal, timeout: effectiveTimeoutMs }
      );

      for await (const event of stream) {
        if (timeoutController.signal.aborted) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          fullAnswer += event.delta.text;
          if (onChunk) onChunk(event.delta.text);
        } else if (event.event_type === 'interaction.completed' && event.interaction?.usage) {
          const u = event.interaction.usage;
          promptTokens = u.total_input_tokens || 0;
          outputTokens = u.total_output_tokens || 0;
          totalTokens = u.total_tokens || promptTokens + outputTokens;
        } else if (event.event_type === 'error') {
          throw new Error(event.error?.message || 'Gemini stream returned an error event.');
        }
      }
    } catch (interErr) {
      if (timeoutController.signal.aborted || !shouldFallbackFromInteractionsError(interErr)) {
        throw interErr;
      }

      // Fallback to official SDK generateContentStream on the same @google/genai client
      const modelParts: Array<any> = [];
      if (attachDirectYouTubeVideo && lectureData) {
        modelParts.push({ fileData: { fileUri: lectureData.sourceUrl } });
      }
      if (attachCheck.sanitized) {
        modelParts.push({
          inlineData: {
            data: attachCheck.sanitized.dataBase64,
            mimeType: attachCheck.sanitized.mimeType,
          },
        });
      }
      modelParts.push({ text: contextualTurnText });

      const streamResult = await ai.models.generateContentStream({
        model: config.model,
        contents: [{ role: 'user', parts: modelParts }],
        config: {
          systemInstruction,
          temperature: 0.25,
          topP: 0.95,
          maxOutputTokens: 2048,
          abortSignal: timeoutController.signal,
        },
      });

      for await (const chunk of streamResult) {
        if (timeoutController.signal.aborted) break;
        const delta = chunk.text || '';
        if (delta) {
          fullAnswer += delta;
          if (onChunk) onChunk(delta);
        }
        if (chunk.usageMetadata) {
          promptTokens = chunk.usageMetadata.promptTokenCount || promptTokens;
          outputTokens = chunk.usageMetadata.candidatesTokenCount || outputTokens;
          totalTokens = chunk.usageMetadata.totalTokenCount || promptTokens + outputTokens;
        }
      }
    }

    clearTimeout(timeoutTimer);
    if (abortSignal) abortSignal.removeEventListener('abort', forwardAbort);

    const cleanedAnswer = fullAnswer.trim();
    if (!cleanedAnswer) {
      throw new Error('No response content was generated by Gemini.');
    }

    // Save assistant message and normalized SourceReferences
    const savedAssistantMsg = await prisma.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'assistant',
        content: cleanedAnswer,
        contextMode: resolvedMode,
        language: resolvedLanguage,
        modelUsed: config.model,
        groundingStatus: videoAccessStatus === 'VIDEO_INACCESSIBLE' ? 'CHAPTER_TEXT_FALLBACK' : 'GROUNDED',
        sourceReferencesJson: JSON.stringify(sourceReferences),
        followUpsJson: '[]',
        sourceReferences: {
          create: sourceReferences.map((sr) => ({
            type: sr.type,
            title: sr.title,
            detail: sr.detail || null,
            url: sr.url || null,
          })),
        },
      },
    });

    await prisma.aIConversation.update({
      where: { id: conversation.id },
      data: {
        language: resolvedLanguage,
        contextMode: resolvedMode,
        lastMessagePreview: cleanedAnswer.slice(0, 160),
        updatedAt: new Date(),
      },
    });

    await prisma.aIUsageLog.create({
      data: {
        userId: user.id,
        learnerId: learner.learnerId,
        conversationId: conversation.id,
        endpoint: 'chat',
        model: config.model,
        promptTokens,
        outputTokens,
        totalTokens: totalTokens || promptTokens + outputTokens,
        usedVideoInput: attachDirectYouTubeVideo,
        latencyMs: Date.now() - startMs,
        status: 'SUCCESS',
      },
    });

    return {
      answer: cleanedAnswer,
      sourceReferences,
      followUps: [],
      isGrounded: true,
      isConfigured: true,
      usedVideoInput: attachDirectYouTubeVideo || lectureData?.knowledge?.processingStatus === 'READY',
      videoAccessStatus,
      conversationId: conversation.id,
      messageId: savedAssistantMsg.id,
      modelUsed: config.model,
    };
  } catch (err) {
    clearTimeout(timeoutTimer);
    if (abortSignal) abortSignal.removeEventListener('abort', forwardAbort);

    // If user aborted manually after receiving partial text, keep partial text cleanly or report cancellation
    if (abortSignal?.aborted && fullAnswer.trim()) {
      const partial = fullAnswer.trim();
      const savedPartial = await prisma.aIMessage.create({
        data: {
          conversationId: conversation.id,
          role: 'assistant',
          content: partial,
          contextMode: resolvedMode,
          language: resolvedLanguage,
          modelUsed: config.model,
          groundingStatus: 'STOPPED_BY_USER',
          sourceReferencesJson: JSON.stringify(sourceReferences),
        },
      });
      return {
        answer: partial,
        sourceReferences,
        followUps: [],
        isGrounded: true,
        isConfigured: true,
        conversationId: conversation.id,
        messageId: savedPartial.id,
        modelUsed: config.model,
      };
    }

    const classified = classifyGeminiError(err);
    await prisma.aIUsageLog.create({
      data: {
        userId: user.id,
        learnerId: learner.learnerId,
        conversationId: conversation.id,
        endpoint: 'chat',
        model: config.model,
        usedVideoInput: attachDirectYouTubeVideo,
        latencyMs: Date.now() - startMs,
        status: 'ERROR',
        errorCode: classified.errorCode,
      },
    }).catch(() => { });

    return {
      answer: '',
      sourceReferences,
      followUps: [],
      isGrounded: false,
      isConfigured: true,
      usedVideoInput: false,
      videoAccessStatus,
      conversationId: conversation.id,
      modelUsed: config.model,
      error: classified.publicMessage,
      errorCode: classified.errorCode,
    };
  }
}
