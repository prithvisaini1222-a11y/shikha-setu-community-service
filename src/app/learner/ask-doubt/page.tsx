import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { UserRole } from '@prisma/client';
import { GraduationCap } from 'lucide-react';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { getRoleDashboardPath } from '@/lib/auth/rbac';
import {
  getChapterContext,
  getConversationHistory,
  getLectureContext,
  isGeminiConfigured,
  resolveAuthenticatedLearner,
} from '@/lib/ai/gemini-service';
import { AIDoubtContext, ContextMode, TutorLanguage } from '@/lib/ai/types';
import { AskSetuPageClient } from '@/components/learning/AskSetuPageClient';
import { SubjectChapterOption } from '@/components/learning/AITutorChat';

export const dynamic = 'force-dynamic';

function safeSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default async function AskDoubtPage({
  searchParams,
}: {
  searchParams: Promise<{
    chapterId?: string;
    subjectId?: string;
    videoId?: string;
    lessonId?: string;
    conversationId?: string;
    mode?: string;
    lang?: string;
    prompt?: string;
    questionId?: string;
    attempted?: string;
    backUrl?: string;
  }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#F8F7F2] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E8E0] p-7 text-center space-y-4 shadow-xs">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF7F0] text-[#2E7D4E] border border-[#C8E6C9] flex items-center justify-center mx-auto">
            <GraduationCap className="w-5.5 h-5.5" strokeWidth={1.8} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-[#18261E]">Sign in to Ask Setu</h1>
            <p className="text-xs text-[#647067] leading-relaxed">
              Sign in with your ShikshaSetu learner account so Setu matches your exact class, NCERT syllabus, and saves your doubt history securely.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/auth/login?redirect=/learner/ask-doubt"
              className="px-4 py-2 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register?role=learner&redirect=/learner/ask-doubt"
              className="px-4 py-2 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] text-[#25352B] text-xs font-semibold hover:bg-white transition-colors"
            >
              Create Student Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user.role !== UserRole.LEARNER && user.role !== UserRole.ADMIN) {
    redirect(`${getRoleDashboardPath(user.role)}?accessDenied=1&from=Ask%20Setu%20Student%20Tutor`);
  }

  const sp = (await searchParams) || {};
  const learner = await resolveAuthenticatedLearner(user);
  const classNumber = learner.classLevel || 8;

  // Fetch all subjects & NCERT 2026-27 chapters for the learner's authenticated class
  const classData = await prisma.class.findUnique({
    where: { classNumber },
    include: {
      subjects: {
        orderBy: { order: 'asc' },
        include: {
          chapters: {
            where: { syllabusStatus: 'CURRENT_2026_27' },
            orderBy: { chapterNumber: 'asc' },
            include: {
              videos: {
                where: {
                  isApproved: true,
                  syllabusStatus: 'CURRENT_2026_27',
                  isPyq: false,
                },
                orderBy: [{ isRecommended: 'desc' }, { order: 'asc' }],
                select: {
                  id: true,
                  youtubeVideoId: true,
                  title: true,
                  order: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const availableSubjects: SubjectChapterOption[] = (classData?.subjects || []).map((s) => ({
    id: s.id,
    name: s.name,
    bookName: s.bookName,
    chapters: s.chapters.map((c) => ({
      id: c.id,
      chapterNumber: c.chapterNumber,
      title: c.title,
      videos: c.videos.map((v, idx) => ({
        id: v.id,
        youtubeVideoId: v.youtubeVideoId,
        title: v.title,
        order: v.order || idx + 1,
      })),
    })),
  }));

  // Resolve active chapter / lecture from URL params safely via DB
  let targetChapterId = sp.chapterId;
  const requestedSubject = sp.subjectId
    ? availableSubjects.find((s) => s.id === sp.subjectId)
    : undefined;

  if (!targetChapterId && requestedSubject && requestedSubject.chapters.length > 0) {
    targetChapterId = requestedSubject.chapters[0].id;
  }

  const chapterData = targetChapterId ? await getChapterContext(targetChapterId) : null;
  const fallbackSubject = requestedSubject || availableSubjects[0];
  const fallbackChapter = fallbackSubject?.chapters[0];

  const effectiveChapterId = chapterData?.chapterId || fallbackChapter?.id || 'global-doubt';

  const lectureData =
    sp.videoId || sp.lessonId
      ? await getLectureContext({
          lectureVideoId: sp.videoId,
          lessonId: sp.lessonId,
          chapterId: effectiveChapterId !== 'global-doubt' ? effectiveChapterId : undefined,
        })
      : null;

  // Resolve optional practice question context from DB cleanly
  let practiceQuestionCtx: AIDoubtContext['practiceQuestion'] | undefined;
  let prefilledPrompt = sp.prompt || '';

  if (sp.questionId) {
    const pq = await prisma.question.findUnique({
      where: { id: sp.questionId },
      include: {
        attempts: {
          where: { learnerId: learner.learnerId },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (pq) {
      const latestAttempt = pq.attempts[0];
      const attemptedAnswer = sp.attempted || latestAttempt?.submittedAnswer || undefined;
      const isCorrect =
        typeof latestAttempt?.isCorrect === 'boolean'
          ? latestAttempt.isCorrect
          : attemptedAnswer
          ? attemptedAnswer.trim().toLowerCase() === pq.correctAnswer.trim().toLowerCase()
          : undefined;

      practiceQuestionCtx = {
        questionId: pq.id,
        questionText: pq.questionText,
        attemptedAnswer,
        correctAnswer: attemptedAnswer ? pq.correctAnswer : undefined,
        isCorrect,
        difficulty: pq.difficulty,
      };
      if (!prefilledPrompt) {
        prefilledPrompt = `Help me understand this question: ${pq.questionText}`;
      }
    }
  }

  const defaultMode: ContextMode =
    sp.mode === 'ENTIRE_CHAPTER'
      ? 'ENTIRE_CHAPTER'
      : lectureData || sp.mode === 'CURRENT_LECTURE'
      ? lectureData
        ? 'CURRENT_LECTURE'
        : 'ENTIRE_CHAPTER'
      : 'ENTIRE_CHAPTER';

  const language: TutorLanguage =
    sp.lang === 'Hindi' || sp.lang === 'Hinglish' ? sp.lang : 'English';

  const initialContext: AIDoubtContext = {
    studentRollAlias: learner.rollAlias,
    studentClass: classNumber,
    board: 'CBSE',
    academicSession: chapterData?.academicSession || '2026-27',
    subjectId: chapterData?.subjectId || fallbackSubject?.id,
    subject: chapterData?.subjectName || fallbackSubject?.name || 'Science',
    bookName: chapterData?.bookName || fallbackSubject?.bookName || 'NCERT',
    textbookEdition: chapterData?.textbookEdition || 'NCERT 2026-27',
    chapterId: effectiveChapterId,
    chapterNumber: chapterData?.chapterNumber ?? fallbackChapter?.chapterNumber ?? 1,
    chapterTitle:
      chapterData?.chapterTitle ||
      fallbackChapter?.title ||
      `${fallbackSubject?.name || 'Study'} Overview`,
    chapterDescription: chapterData?.chapterDescription,
    topicTitle: lectureData?.topicName || undefined,
    lessonId: lectureData?.lessonId || sp.lessonId,
    lectureVideoId: lectureData?.videoId,
    youtubeVideoId: lectureData?.youtubeVideoId,
    videoUrl: lectureData?.sourceUrl,
    lectureTitle: lectureData?.title,
    lectureNumber: lectureData?.lectureNumber,
    contextMode: defaultMode,
    language,
    conversationId: sp.conversationId,
    practiceQuestion: practiceQuestionCtx,
  };

  const historyData = await getConversationHistory({
    userId: user.id,
    learnerId: learner.learnerId,
    conversationId: sp.conversationId,
    chapterId: sp.conversationId ? undefined : effectiveChapterId,
    lectureVideoId: lectureData?.videoId,
    contextMode: defaultMode,
  });

  // Validate safe internal return link so Back to Lecture / Back to Chapter preserves context
  let backHref = '/dashboard/learner';
  let backLabel = 'Back to My Learning';

  if (sp.backUrl && sp.backUrl.startsWith('/') && !sp.backUrl.startsWith('//')) {
    backHref = sp.backUrl;
    backLabel = lectureData ? 'Back to Lecture' : 'Back to Chapter';
  } else if (chapterData) {
    const slug = safeSlug(chapterData.subjectName);
    backHref = `/learn/${chapterData.classNumber}/${slug}/${chapterData.chapterId}${
      lectureData ? `?v=${encodeURIComponent(lectureData.videoId)}` : ''
    }`;
    backLabel = lectureData ? 'Back to Lecture' : 'Back to Chapter';
  }

  return (
    <AskSetuPageClient
      initialContext={initialContext}
      availableSubjects={availableSubjects}
      initialMessages={historyData.messages}
      initialConversations={historyData.conversations}
      initialConversationId={historyData.activeConversationId}
      isConfigured={isGeminiConfigured()}
      prefilledPrompt={prefilledPrompt}
      backHref={backHref}
      backLabel={backLabel}
    />
  );
}
