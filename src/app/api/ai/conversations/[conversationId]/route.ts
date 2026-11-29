import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import {
  deleteOwnedConversation,
  getConversationHistory,
  resolveAuthenticatedLearner,
} from '@/lib/ai/gemini-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ conversationId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json(
      { errorCode: 'UNAUTHORIZED', error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const { conversationId } = await context.params;
  const learner = await resolveAuthenticatedLearner(user);
  const data = await getConversationHistory({
    userId: user.id,
    learnerId: learner.learnerId,
    conversationId,
  });

  if (!data.activeConversationId) {
    return Response.json(
      { errorCode: 'NOT_FOUND', error: 'Conversation not found.' },
      { status: 404 }
    );
  }

  return Response.json({
    success: true,
    conversationId: data.activeConversationId,
    messages: data.messages,
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ conversationId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json(
      { errorCode: 'UNAUTHORIZED', error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const { conversationId } = await context.params;
  const learner = await resolveAuthenticatedLearner(user);
  const res = await deleteOwnedConversation({
    userId: user.id,
    learnerId: learner.learnerId,
    conversationId,
  });

  if (!res.deleted) {
    return Response.json(
      { errorCode: 'NOT_FOUND', error: 'Conversation not found or access denied.' },
      { status: 404 }
    );
  }

  return Response.json({ success: true, deletedId: conversationId });
}
