import crypto from 'node:crypto';

const INVITE_PENDING_PREFIX = '!INVITE_PENDING!';
const SCRYPT_PREFIX = 'scrypt';

/**
 * Hashes a plain-text password using Node's native scrypt with a random 16-byte salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${SCRYPT_PREFIX}$${salt}$${derived}`;
}

/**
 * Returns true if the account is waiting on an invitation / password setup flow.
 */
export function isPendingPasswordSetup(storedHash?: string | null): boolean {
  return Boolean(storedHash && storedHash.startsWith(INVITE_PENDING_PREFIX));
}

/**
 * Generates an unguessable locked placeholder hash until the user completes setup.
 */
export function createLockedPendingHash(): string {
  return `${INVITE_PENDING_PREFIX}${crypto.randomBytes(24).toString('hex')}`;
}

/**
 * Verifies a password against a stored scrypt hash or legacy pre-migration DB value.
 * Never falls back to hardcoded defaults.
 */
export function verifyPassword(password: string, storedHash?: string | null): boolean {
  if (!password || !storedHash || isPendingPasswordSetup(storedHash)) {
    return false;
  }

  if (storedHash.startsWith(`${SCRYPT_PREFIX}$`)) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const [, salt, hexDigest] = parts;
    if (!salt || !hexDigest) return false;
    try {
      const expectedBuffer = Buffer.from(hexDigest, 'hex');
      const actualBuffer = crypto.scryptSync(password, salt, 64);
      if (expectedBuffer.length !== actualBuffer.length) return false;
      return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
    } catch {
      return false;
    }
  }

  // Constant-time comparison for legacy seeded DB records
  const expectedBuf = Buffer.from(storedHash, 'utf8');
  const actualBuf = Buffer.from(password, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Creates a one-time invitation / password-recovery token and its SHA-256 DB digest.
 */
export function generateOneTimeResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(24).toString('hex');
  return {
    rawToken,
    tokenHash: hashOneTimeResetToken(rawToken),
  };
}

export function hashOneTimeResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}
