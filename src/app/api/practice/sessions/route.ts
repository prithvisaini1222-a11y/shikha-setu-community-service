import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { resolvePracticeLearner } from '@/lib/practice/practice-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const ctx = await resolvePracticeLearner(user);
  if (!ctx.learnerId) {
    return Response.json({ success: true, sessions: [] });
  }

  const sessions = await prisma.practiceSession.findMany({
    where: {
      learnerId: ctx.learnerId,
      classId: ctx.classId,
      completedAt: { not: null },
    },
    orderBy: { completedAt: 'desc' },
    take: 25,
  });

  return Response.json({ success: true, sessions });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const ctx = await resolvePracticeLearner(user);
  if (!ctx.learnerId || !ctx.classId) {
    return Response.json({ error: 'Active learner profile required to save sessions.' }, { status: 400 });
  }

  let body: {
    action?: 'START' | 'COMPLETE';
    sessionId?: string;
    subjectId?: string;
    chapterId?: string;
    topicId?: string;
    mode?: string;
    totalQuestions?: number;
    timeTakenSeconds?: number;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  if (body.action === 'COMPLETE' && body.sessionId) {
    const existing = await prisma.practiceSession.findFirst({
      where: { id: body.sessionId, learnerId: ctx.learnerId },
    });
    if (!existing) {
      return Response.json({ error: 'Session not found.' }, { status: 404 });
    }

    // Recompute exact real score from database PracticeAttempt records (never trust client-sent score)
    const attempts = await prisma.practiceAttempt.findMany({
      where: { sessionId: existing.id, learnerId: ctx.learnerId },
      include: {
        question: {
          select: {
            id: true,
            questionText: true,
            correctAnswer: true,
            explanation: true,
            chapterId: true,
            questionFormat: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const totalQ = Math.max(existing.totalQuestions, attempts.length);
    const correctCount = attempts.filter((a) => a.isCorrect).length;
    const totalScore = attempts.reduce((acc, a) => acc + (a.score || (a.isCorrect ? 1 : 0)), 0);
    const accuracy = totalQ > 0 ? Math.round((correctCount / totalQ) * 100) : 0;

    const updated = await prisma.practiceSession.update({
      where: { id: existing.id },
      data: {
        totalQuestions: totalQ,
        correctAnswers: correctCount,
        score: totalScore,
        maxScore: totalQ,
        accuracy,
        timeTakenSeconds: Math.max(1, body.timeTakenSeconds || attempts.reduce((acc, a) => acc + a.timeTakenSeconds, 0)),
        answersJson: JSON.stringify(
          attempts.map((a) => ({
            questionId: a.questionId,
            questionText: a.question.questionText,
            submittedAnswer: a.submittedAnswer,
            correctAnswer: a.question.correctAnswer,
            explanation: a.question.explanation,
            isCorrect: a.isCorrect,
            chapterId: a.question.chapterId,
          }))
        ),
        completedAt: new Date(),
      },
    });

    return Response.json({
      success: true,
      session: updated,
      reviewItems: JSON.parse(updated.answersJson || '[]'),
    });
  }

  const created = await prisma.practiceSession.create({
    data: {
      learnerId: ctx.learnerId,
      classId: ctx.classId,
      subjectId: body.subjectId && body.subjectId !== 'ALL' ? body.subjectId : null,
      chapterId: body.chapterId && body.chapterId !== 'ALL' ? body.chapterId : null,
      topicId: body.topicId && body.topicId !== 'ALL' ? body.topicId : null,
      mode: body.mode || 'QUICK_PRACTICE',
      totalQuestions: body.totalQuestions || 5,
    },
  });

  return Response.json({ success: true, sessionId: created.id });
}
