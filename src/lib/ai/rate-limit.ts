import { prisma } from '@/lib/db/prisma';
import type { ImageAttachmentInput } from './types';

export const MAX_STUDENT_MESSAGE_LENGTH = 2000;
export const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
export const RATE_LIMIT_PER_MINUTE = 12;
export const RATE_LIMIT_PER_DAY = 120;

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

// Fast in-memory sliding-window guard per userId to prevent concurrent abuse bursts
const burstStore = new Map<string, number[]>();

/**
 * Checks per-user request rate limit across both in-memory burst window (1 minute)
 * and persistent DB AIUsageLog daily quota.
 */
export async function checkUserAIRateLimit(userId: string): Promise<{
  allowed: boolean;
  reason?: string;
  retryAfterSeconds?: number;
}> {
  const now = Date.now();
  const oneMinuteAgo = now - 60_000;

  const recentTimestamps = (burstStore.get(userId) || []).filter((ts) => ts > oneMinuteAgo);
  if (recentTimestamps.length >= RATE_LIMIT_PER_MINUTE) {
    const oldestInWindow = recentTimestamps[0] || now;
    const retryAfterSeconds = Math.max(5, Math.ceil((oldestInWindow + 60_000 - now) / 1000));
    burstStore.set(userId, recentTimestamps);
    return {
      allowed: false,
      reason: `You are asking questions very quickly. Please wait ${retryAfterSeconds} seconds before sending the next message.`,
      retryAfterSeconds,
    };
  }

  // Daily persistent check from AIUsageLog
  const startOfDay = new Date(now - 24 * 60 * 60 * 1000);
  try {
    const dailyCount = await prisma.aIUsageLog.count({
      where: {
        userId,
        status: { in: ['SUCCESS', 'ERROR'] },
        createdAt: { gte: startOfDay },
      },
    });

    if (dailyCount >= RATE_LIMIT_PER_DAY) {
      return {
        allowed: false,
        reason: 'You have reached today’s AI tutor question limit. You can review saved notes, watch lectures, or resume tomorrow.',
        retryAfterSeconds: 3600,
      };
    }
  } catch (err) {
    // Do not hard-fail if count query encounters transient DB lock; memory guard still protects burst
    console.warn('[RateLimit] Daily DB usage check skipped:', err instanceof Error ? err.message : 'unknown');
  }

  recentTimestamps.push(now);
  burstStore.set(userId, recentTimestamps);
  return { allowed: true };
}

/**
 * Validates student text input length and basic child-safe hygiene.
 */
export function validateStudentMessage(rawMessage: unknown): {
  valid: boolean;
  cleaned: string;
  errorCode?: 'EMPTY_MESSAGE' | 'MESSAGE_TOO_LONG';
  errorMessage?: string;
} {
  if (typeof rawMessage !== 'string') {
    return {
      valid: false,
      cleaned: '',
      errorCode: 'EMPTY_MESSAGE',
      errorMessage: 'Please type your question before sending.',
    };
  }

  const cleaned = rawMessage.replace(/\u0000/g, '').trim();
  if (!cleaned) {
    return {
      valid: false,
      cleaned: '',
      errorCode: 'EMPTY_MESSAGE',
      errorMessage: 'Please type your question before sending.',
    };
  }

  if (cleaned.length > MAX_STUDENT_MESSAGE_LENGTH) {
    return {
      valid: false,
      cleaned: cleaned.slice(0, MAX_STUDENT_MESSAGE_LENGTH),
      errorCode: 'MESSAGE_TOO_LONG',
      errorMessage: `Please keep your question under ${MAX_STUDENT_MESSAGE_LENGTH} characters.`,
    };
  }

  return { valid: true, cleaned };
}

/**
 * Validates optional image attachment (used for written notebook questions/diagrams).
 * Checks declared MIME, size ceiling, and actual binary magic signature.
 */
export function validateImageAttachment(
  attachment: ImageAttachmentInput | null | undefined
): { valid: boolean; sanitized?: ImageAttachmentInput; error?: string } {
  if (!attachment) return { valid: true };

  if (!ALLOWED_IMAGE_MIMES.has(attachment.mimeType)) {
    return {
      valid: false,
      error: 'Only PNG, JPEG, or WEBP images are supported for question attachments.',
    };
  }

  const base64Clean = (attachment.dataBase64 || '').replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
  if (!base64Clean) {
    return { valid: false, error: 'Uploaded image appears empty.' };
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(base64Clean, 'base64');
  } catch {
    return { valid: false, error: 'Invalid base64 image encoding.' };
  }

  if (buffer.length === 0 || buffer.length > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Image must be smaller than ${Math.round(MAX_IMAGE_SIZE_BYTES / (1024 * 1024))} MB.`,
    };
  }

  // Verify magic bytes match PNG, JPEG, or WEBP
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  const isWebp =
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP';

  if (
    (attachment.mimeType === 'image/png' && !isPng) ||
    (attachment.mimeType === 'image/jpeg' && !isJpeg) ||
    (attachment.mimeType === 'image/webp' && !isWebp)
  ) {
    return {
      valid: false,
      error: 'The uploaded file content does not match a valid PNG, JPEG, or WEBP image.',
    };
  }

  const safeName = (attachment.fileName || 'question-image').replace(/[^\w.\- ]+/g, '_').slice(0, 80);

  return {
    valid: true,
    sanitized: {
      fileName: safeName,
      mimeType: attachment.mimeType,
      dataBase64: base64Clean,
      sizeBytes: buffer.length,
    },
  };
}
