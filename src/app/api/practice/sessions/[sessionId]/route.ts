import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { resolvePracticeLearner } from '@/lib/practice/practice-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const ctx = await resolvePracticeLearner(user);
  if (!ctx.learnerId) {
    return Response.json({ error: 'Learner profile required.' }, { status: 403 });
  }

  const { sessionId } = await context.params;
  const session = await prisma.practiceSession.findFirst({
    where: {
      id: sessionId,
      learnerId: ctx.learnerId, // Strict cross-student isolation
    },
  });

  if (!session) {
    return Response.json({ error: 'Practice session not found or access denied.' }, { status: 404 });
  }

  let reviewItems: any[] = [];
  try {
    reviewItems = JSON.parse(session.answersJson || '[]');
  } catch {}

  return Response.json({
    success: true,
    session,
    reviewItems,
  });
}
