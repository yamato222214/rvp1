import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const configuredKey = process.env.SESSION_SIGNING_KEY;
if ((configuredKey || process.env.PUBLIC_DEPLOYMENT === '1') && !/^[a-f0-9]{64}$/i.test(configuredKey || '')) {
  throw new Error('SESSION_SIGNING_KEY must be 32 random bytes encoded as 64 hex characters');
}
const signingKey = configuredKey ? Buffer.from(configuredKey, 'hex') : randomBytes(32);
const sessionLifetime = 12 * 60 * 60 * 1000;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt, 64);
  return `scrypt:${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password, storedHash) {
  const match = /^scrypt:([0-9a-f]{32}):([0-9a-f]{128})$/.exec(storedHash);
  if (!match) return false;
  const actual = await derive(password, match[1], 64);
  return timingSafeEqual(actual, Buffer.from(match[2], 'hex'));
}

function sign(payload) {
  return createHmac('sha256', signingKey).update(payload).digest();
}

export function issueToken(userId) {
  const payload = `${userId}.${Date.now() + sessionLifetime}`;
  return `${payload}.${sign(payload).toString('hex')}`;
}

export function readToken(token) {
  const match = /^([1-9]\d{0,9})\.(\d{13})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return null;
  const [, id, expiry, signature] = match;
  const userId = Number(id);
  if (userId > 2147483647 || Number(expiry) <= Date.now()) return null;
  return timingSafeEqual(sign(`${id}.${expiry}`), Buffer.from(signature, 'hex')) ? userId : null;
}
