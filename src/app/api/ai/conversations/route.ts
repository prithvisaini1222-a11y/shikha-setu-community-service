import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import {
  getConversationHistory,
  resolveAuthenticatedLearner,
} from '@/lib/ai/gemini-service';
import { ContextMode } from '@/lib/ai/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json(
      { errorCode: 'UNAUTHORIZED', error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const learner = await resolveAuthenticatedLearner(user);
  const sp = request.nextUrl.searchParams;

  const conversationId = sp.get('conversationId') || undefined;
  const chapterId = sp.get('chapterId') || undefined;
  const lectureVideoId = sp.get('lectureVideoId') || undefined;
  const rawMode = sp.get('contextMode');
  const contextMode: ContextMode | undefined =
    rawMode === 'CURRENT_LECTURE' || rawMode === 'ENTIRE_CHAPTER'
      ? rawMode
      : undefined;

  const history = await getConversationHistory({
    userId: user.id,
    learnerId: learner.learnerId,
    conversationId,
    chapterId,
    lectureVideoId,
    contextMode,
  });

  return Response.json({
    success: true,
    ...history,
  });
}
