import crypto from 'node:crypto';

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string | null;
  signInProvider: string;
}

let cachedCerts: { certs: Record<string, string>; expiresAtMs: number } | null = null;

function decodeBase64Url(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

function getExpectedProjectId(): string {
  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error('FIREBASE_PROJECT_ID is not configured on the server.');
  }
  return projectId;
}

export async function fetchGoogleFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && cachedCerts.expiresAtMs > now) {
    return cachedCerts.certs;
  }

  const res = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, {
    method: 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Google Firebase public keys (${res.status}).`);
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  const certs = (await res.json()) as Record<string, string>;

  cachedCerts = {
    certs,
    expiresAtMs: now + Math.max(60, ttlSeconds) * 1000,
  };

  return certs;
}

/**
 * Verifies a Firebase Auth JWT (`idToken`) using RS256 and strict claim validation.
 */
export function verifyFirebaseJwtWithCerts(
  idToken: string,
  certs: Record<string, string>,
  projectId: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): VerifiedFirebaseToken {
  const parts = (idToken || '').split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: Record<string, any>;

  try {
    header = JSON.parse(decodeBase64Url(headerB64).toString('utf8'));
    payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8'));
  } catch {
    throw new Error('Invalid Firebase ID token encoding.');
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported Firebase ID token algorithm or missing key ID.');
  }

  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Signing certificate not found for Firebase ID token.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signatureValid = verifier.verify(certPem, decodeBase64Url(signatureB64));
  if (!signatureValid) {
    throw new Error('Firebase ID token cryptographic signature verification failed.');
  }

  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  if (payload.aud !== projectId) {
    throw new Error('Firebase ID token audience mismatch.');
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error('Firebase ID token issuer mismatch.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 128) {
    throw new Error('Firebase ID token subject (uid) is invalid.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) {
    throw new Error('Firebase ID token has expired. Please sign in again.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSeconds + 300) {
    throw new Error('Firebase ID token issued-at timestamp is invalid.');
  }
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSeconds + 300) {
    throw new Error('Firebase ID token authentication timestamp is invalid.');
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!email) {
    throw new Error('Verified Google/Firebase account must include an email address.');
  }

  const signInProvider =
    typeof payload?.firebase?.sign_in_provider === 'string'
      ? payload.firebase.sign_in_provider
      : 'firebase';

  return {
    uid: payload.sub,
    email,
    emailVerified: Boolean(payload.email_verified),
    name:
      typeof payload.name === 'string' && payload.name.trim()
        ? payload.name.trim()
        : email.split('@')[0],
    picture: typeof payload.picture === 'string' ? payload.picture : null,
    signInProvider,
  };
}

/**
 * Fetches Google's official X.509 public certs and cryptographically verifies a Firebase ID token.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken> {
  const projectId = getExpectedProjectId();
  const certs = await fetchGoogleFirebasePublicCerts();
  try {
    return verifyFirebaseJwtWithCerts(idToken, certs, projectId);
  } catch (err) {
    // Force cache refresh once in case Google rotated signing keys
    if (err instanceof Error && err.message.includes('Signing certificate not found')) {
      cachedCerts = null;
      const freshCerts = await fetchGoogleFirebasePublicCerts();
      return verifyFirebaseJwtWithCerts(idToken, freshCerts, projectId);
    }
    throw err;
  }
}
