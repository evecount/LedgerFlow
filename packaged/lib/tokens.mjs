import crypto from 'node:crypto';

export function signDownloadToken({ orderId, kind, expiresAt, secret }) {
  const payload = `${orderId}.${kind}.${expiresAt}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${expiresAt}.${signature}`;
}

export function verifyDownloadToken({ orderId, kind, token, secret }) {
  if (!token || !secret) return false;
  const [expiresAt, signature] = String(token).split('.');
  if (!expiresAt || !signature) return false;
  if (Number(expiresAt) < Date.now()) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}.${kind}.${expiresAt}`).digest('hex');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function randomSecret() {
  return crypto.randomBytes(32).toString('hex');
}
