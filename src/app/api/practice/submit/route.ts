import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { evaluatePracticeSubmission } from '@/lib/practice/practice-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  let body: {
    questionId?: string;
    submittedAnswer?: string;
    sessionId?: string;
    timeTakenSeconds?: number;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  if (!body.questionId || typeof body.submittedAnswer !== 'string') {
    return Response.json({ error: 'questionId and submittedAnswer are required.' }, { status: 400 });
  }

  const res = await evaluatePracticeSubmission(user, {
    questionId: body.questionId,
    submittedAnswer: body.submittedAnswer,
    sessionId: body.sessionId,
    timeTakenSeconds: body.timeTakenSeconds,
  });

  if (!res.success) {
    return Response.json({ error: res.error }, { status: res.status || 400 });
  }

  return Response.json(res);
}
