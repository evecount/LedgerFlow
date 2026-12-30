export const DEFAULT_PRICE_ID = 'price_1UsGpKJX7P4FcFtY4MFeBgZO';
export const EXPECTED_AMOUNT_CENTS = 900;
export const EXPECTED_CURRENCY = 'usd';
export const ORDER_TTL_MS = 48 * 60 * 60 * 1000;
export const MAX_CSV_BYTES = 2 * 1024 * 1024;
export const MAX_ROWS = 5000;
export const PREVIEW_ROWS = 10;

export function getPriceId() {
  return (process.env.STRIPE_PRICE_ID || DEFAULT_PRICE_ID).trim();
}

export function getBaseUrl(req) {
  const explicit = (process.env.APP_BASE_URL || '').trim().replace(/\/$/, '');
  if (explicit) return explicit;
  const protoHeader = String(req.get('x-forwarded-proto') || '').split(',')[0].trim();
  const proto = protoHeader || req.protocol || 'http';
  const host = String(req.get('x-forwarded-host') || req.get('host') || '127.0.0.1').split(',')[0].trim();
  return `${proto}://${host}`;
}

export function randomLetters(length = 8) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}
