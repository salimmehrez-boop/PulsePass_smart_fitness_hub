import crypto from 'crypto';

const PEM_HEADER_PRIVATE = '-----BEGIN RSA PRIVATE KEY-----';
const PEM_FOOTER_PRIVATE = '-----END RSA PRIVATE KEY-----';
const PEM_HEADER_PUBLIC = '-----BEGIN PUBLIC KEY-----';
const PEM_FOOTER_PUBLIC = '-----END PUBLIC KEY-----';

function formatPemKey(key: string, header: string, footer: string): string {
  const trimmed = key.trim();
  if (trimmed.startsWith(header)) {
    return trimmed;
  }
  const base64 = Buffer.from(trimmed, 'base64').toString('base64');
  const lines = base64.match(/.{1,64}/g) ?? [];
  return [header, ...lines, footer].join('\n');
}

export function loadJwtKeys(): { privateKey: string; publicKey: string } {
  const privateEnv = process.env.JWT_PRIVATE_KEY;
  const publicEnv = process.env.JWT_PUBLIC_KEY;

  if (privateEnv && publicEnv) {
    return {
      privateKey: formatPemKey(privateEnv, PEM_HEADER_PRIVATE, PEM_FOOTER_PRIVATE),
      publicKey: formatPemKey(publicEnv, PEM_HEADER_PUBLIC, PEM_FOOTER_PUBLIC),
    };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_PRIVATE_KEY and JWT_PUBLIC_KEY must be set in production');
  }

  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  });

  return { privateKey, publicKey };
}
