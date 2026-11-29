import crypto from 'node:crypto';

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET || process.env.AUTH_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET or SESSION_SECRET must be set in production.');
  }
  return 'shikshasetu-local-dev-session-hmac-secret-do-not-use-in-prod';
}

function computeHmacHex(userId: string): string {
  return crypto.createHmac('sha256', getSessionSecret()).update(userId).digest('hex');
}

/**
 * Signs a session userId into `<userId>.<hmacHex>`.
 */
export function signSessionToken(userId: string): string {
  const sig = computeHmacHex(userId);
  return `${userId}.${sig}`;
}

/**
 * Verifies a session cookie value and extracts the userId.
 * Rejects forged/tampered tokens strictly via timingSafeEqual.
 */
export function verifySessionToken(rawCookieValue?: string | null): string | null {
  if (!rawCookieValue || typeof rawCookieValue !== 'string') {
    return null;
  }

  const trimmed = rawCookieValue.trim();
  if (!trimmed) return null;

  const dotIndex = trimmed.indexOf('.');
  if (dotIndex !== -1) {
    const userId = trimmed.slice(0, dotIndex);
    const providedSig = trimmed.slice(dotIndex + 1);
    if (!userId || !providedSig) return null;

    const expectedSig = computeHmacHex(userId);
    try {
      const providedBuf = Buffer.from(providedSig, 'hex');
      const expectedBuf = Buffer.from(expectedSig, 'hex');
      if (providedBuf.length !== expectedBuf.length) return null;
      return crypto.timingSafeEqual(providedBuf, expectedBuf) ? userId : null;
    } catch {
      return null;
    }
  }

  // Unsigned raw IDs are rejected in production; allowed in non-production only for local QA scripts
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  return /^[a-z0-9]{15,40}$/i.test(trimmed) ? trimmed : null;
}
