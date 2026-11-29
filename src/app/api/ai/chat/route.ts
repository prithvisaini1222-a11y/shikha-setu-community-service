import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { answerStudentDoubt, getGeminiConfig, resolveAuthenticatedLearner } from '@/lib/ai/gemini-service';
import { AIDoubtContext, ImageAttachmentInput } from '@/lib/ai/types';
import { checkUserAIRateLimit, validateImageAttachment, validateStudentMessage } from '@/lib/ai/rate-limit';
import { getMissingGeminiKeyMessage } from '@/lib/ai/grounding';
import { prisma } from '@/lib/db/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json(
      {
        errorCode: 'UNAUTHORIZED',
        error: 'Please sign in to ask Setu AI Tutor.',
      },
      { status: 401 }
    );
  }

  let body: {
    context?: Partial<AIDoubtContext>;
    message?: string;
    imageAttachment?: ImageAttachmentInput | null;
  };

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { errorCode: 'EMPTY_MESSAGE', error: 'Invalid request payload.' },
      { status: 400 }
    );
  }

  const msgValidation = validateStudentMessage(body?.message);
  if (!msgValidation.valid) {
    return Response.json(
      {
        errorCode: msgValidation.errorCode || 'EMPTY_MESSAGE',
        error: msgValidation.errorMessage,
      },
      { status: 400 }
    );
  }

  const attachValidation = validateImageAttachment(body?.imageAttachment);
  if (!attachValidation.valid) {
    return Response.json(
      {
        errorCode: 'INVALID_ATTACHMENT',
        error: attachValidation.error,
      },
      { status: 400 }
    );
  }

  const config = getGeminiConfig();
  if (!config) {
    const learner = await resolveAuthenticatedLearner(user);
    await prisma.aIUsageLog.create({
      data: {
        userId: user.id,
        learnerId: learner.learnerId,
        endpoint: 'chat',
        model: 'unconfigured',
        status: 'UNCONFIGURED',
        errorCode: 'AI_NOT_CONFIGURED',
      },
    }).catch(() => {});

    return Response.json(
      {
        errorCode: 'AI_NOT_CONFIGURED',
        error: getMissingGeminiKeyMessage(),
      },
      { status: 503 }
    );
  }

  const rateCheck = await checkUserAIRateLimit(user.id);
  if (!rateCheck.allowed) {
    return Response.json(
      {
        errorCode: 'RATE_LIMITED',
        error: rateCheck.reason,
      },
      {
        status: 429,
        headers: rateCheck.retryAfterSeconds
          ? { 'Retry-After': String(rateCheck.retryAfterSeconds) }
          : undefined,
      }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (eventType: string, payload: Record<string, unknown>) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: eventType, ...payload })}\n\n`)
          );
        } catch {
          // Stream already closed by client abort
        }
      };

      try {
        const result = await answerStudentDoubt({
          user,
          clientContext: body.context || {},
          userMessage: msgValidation.cleaned,
          imageAttachment: attachValidation.sanitized || null,
          abortSignal: request.signal,
          onMeta: (meta) => {
            sendEvent('meta', meta);
          },
          onChunk: (textDelta) => {
            sendEvent('delta', { text: textDelta });
          },
        });

        if (result.error && !result.answer) {
          sendEvent('error', {
            errorCode: result.errorCode || 'API_ERROR',
            error: result.error,
            conversationId: result.conversationId,
            videoAccessStatus: result.videoAccessStatus,
          });
        } else {
          sendEvent('done', {
            conversationId: result.conversationId,
            messageId: result.messageId,
            answer: result.answer,
            sourceReferences: result.sourceReferences,
            usedVideoInput: result.usedVideoInput,
            videoAccessStatus: result.videoAccessStatus,
            modelUsed: result.modelUsed,
          });
        }
      } catch (err) {
        sendEvent('error', {
          errorCode: 'API_ERROR',
          error:
            err instanceof Error
              ? err.message
              : 'Setu AI Tutor encountered an unexpected error.',
        });
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
