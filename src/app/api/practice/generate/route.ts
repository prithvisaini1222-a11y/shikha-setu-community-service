import { NextRequest } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { getGeminiConfig } from '@/lib/ai/gemini-service';
import { checkUserAIRateLimit } from '@/lib/ai/rate-limit';
import { getAllowedQuestionFormatsForSubject, resolvePracticeLearner } from '@/lib/practice/practice-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const cfg = getGeminiConfig();
  if (!cfg) {
    return Response.json(
      { error: 'Gemini API is not configured on the server.' },
      { status: 503 }
    );
  }

  const rate = await checkUserAIRateLimit(user.id);
  if (!rate.allowed) {
    return Response.json({ error: rate.reason }, { status: 429 });
  }

  let body: { chapterId?: string; topicId?: string; difficulty?: string; count?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!body.chapterId) {
    return Response.json({ error: 'chapterId is required.' }, { status: 400 });
  }

  const ctx = await resolvePracticeLearner(user);
  const chapter = await prisma.chapter.findUnique({
    where: { id: body.chapterId },
    include: {
      subject: { include: { class: true } },
      topics: { where: { syllabusStatus: 'CURRENT_2026_27' }, orderBy: { order: 'asc' } },
      notes: { take: 2 },
      questions: { select: { questionText: true } },
    },
  });

  if (!chapter) {
    return Response.json({ error: 'Chapter not found.' }, { status: 404 });
  }
  if (chapter.subject.class.classNumber !== ctx.classNumber && !ctx.isAdmin) {
    return Response.json({ error: 'Cross-class question generation blocked.' }, { status: 403 });
  }

  const selectedTopic = body.topicId
    ? chapter.topics.find((t) => t.id === body.topicId)
    : undefined;

  const allowedFormats = getAllowedQuestionFormatsForSubject(
    chapter.subject.name,
    chapter.subject.class.classNumber
  );

  const count = Math.min(5, Math.max(1, body.count || 3));
  const existingSet = new Set(chapter.questions.map((q) => q.questionText.trim().toLowerCase()));

  const ai = new GoogleGenAI({ apiKey: cfg.apiKey, apiVersion: 'v1beta' });
  const prompt = [
    `Generate ${count} NCERT/CBSE 2026-27 practice questions for Class ${chapter.subject.class.classNumber} ${chapter.subject.name}.`,
    `Textbook: ${chapter.textbookName || chapter.subject.bookName || 'NCERT 2026-27'}`,
    `Chapter ${chapter.chapterNumber}: ${chapter.title}`,
    chapter.description ? `Chapter Summary: ${chapter.description}` : '',
    selectedTopic ? `Focus Topic: ${selectedTopic.name}` : `Topics: ${chapter.topics.map((t) => t.name).join(', ')}`,
    chapter.notes[0]?.contentMarkdown ? `Verified Notes Excerpt: ${chapter.notes[0].contentMarkdown.slice(0, 700)}` : '',
    `Allowed formats: ${allowedFormats.join(', ')}`,
    body.difficulty && body.difficulty !== 'ALL' ? `Target Difficulty: ${body.difficulty}` : '',
    'Validate all calculations/answers carefully. Never duplicate existing textbook trivia. For MCQ/ASSERTION_REASON/CASE_BASED/COMPETENCY_BASED include 4 options and match correctAnswer verbatim.',
    'Return ONLY valid JSON: { "questions": [ { "format": "...", "difficulty": "Easy|Medium|Hard", "questionText": "...", "options": ["..."], "correctAnswer": "...", "explanation": "..." } ] }',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const res = await ai.models.generateContent({
      model: cfg.model,
      contents: prompt,
      config: {
        temperature: 0.25,
        responseMimeType: 'application/json',
        abortSignal: AbortSignal.timeout(30000),
      },
    });

    const parsed = JSON.parse((res.text || '{}').trim());
    const createdIds: string[] = [];

    for (const q of parsed?.questions || []) {
      if (!q?.questionText || !q?.correctAnswer || !q?.explanation) continue;
      const norm = String(q.questionText).trim().toLowerCase();
      if (existingSet.has(norm)) continue;

      const fmt = allowedFormats.includes(String(q.format || '').toUpperCase())
        ? String(q.format).toUpperCase()
        : 'MCQ';
      let options: string[] = Array.isArray(q.options) ? q.options.map(String) : [];
      let correctAnswer = String(q.correctAnswer).trim();

      if (['MCQ', 'ASSERTION_REASON', 'CASE_BASED', 'COMPETENCY_BASED'].includes(fmt)) {
        if (options.length < 4) continue;
        options = options.slice(0, 4);
        const match = options.find((o) => o.toLowerCase() === correctAnswer.toLowerCase());
        if (!match) continue;
        correctAnswer = match;
      } else if (fmt === 'TRUE_FALSE') {
        options = ['True', 'False'];
        correctAnswer = correctAnswer.toLowerCase().startsWith('t') ? 'True' : 'False';
      } else {
        options = [];
      }

      const legacyType = fmt === 'TRUE_FALSE' ? 'TRUE_FALSE' : fmt === 'NUMERICAL' ? 'NUMERICAL' : 'MCQ';

      const created = await prisma.question.create({
        data: {
          classId: chapter.subject.classId,
          subjectId: chapter.subjectId,
          chapterId: chapter.id,
          topicId: selectedTopic?.id || chapter.topics[0]?.id || null,
          academicSession: '2026-27',
          textbookEdition: 'NCERT 2026-27',
          type: legacyType,
          questionFormat: fmt,
          questionText: String(q.questionText).trim(),
          optionsJson: JSON.stringify(options),
          correctAnswer,
          acceptedAnswersJson: JSON.stringify([correctAnswer]),
          explanation: String(q.explanation).trim(),
          difficulty: ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : 'Medium',
          source: 'Gemini + NCERT 2026-27 Board-Style',
          sourceReference: `${chapter.subject.name} Ch ${chapter.chapterNumber}: ${chapter.title}`,
          verificationStatus: 'AI_GENERATED_VERIFIED',
          isPyq: false,
        },
      });
      existingSet.add(norm);
      createdIds.push(created.id);
    }

    return Response.json({
      success: true,
      generatedCount: createdIds.length,
      createdIds,
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Unable to generate questions right now.' },
      { status: 500 }
    );
  }
}
