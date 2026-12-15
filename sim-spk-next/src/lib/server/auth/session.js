import crypto from 'node:crypto';
import { deleteSession, findSession, saveSession } from '../repositories/sessions.js';

const COOKIE_NAME = 'connect.sid';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function secret() {
  const value = process.env.SESSION_SECRET || '';
  if (value.length < 32) throw new Error('SESSION_SECRET minimal 32 karakter');
  return value;
}

function sign(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('base64').replace(/=+$/, '');
}

function readSignedId(cookieHeader = '') {
  const raw = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(COOKIE_NAME + '='));
  if (!raw) return null;
  let value;
  try { value = decodeURIComponent(raw.slice(COOKIE_NAME.length + 1)); } catch { return null; }
  if (!value.startsWith('s:')) return null;
  const signed = value.slice(2);
  const separator = signed.lastIndexOf('.');
  if (separator < 1) return null;
  const id = signed.slice(0, separator);
  const supplied = Buffer.from(signed.slice(separator + 1));
  const expected = Buffer.from(sign(id));
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected) ? id : null;
}

function createEmptySession() {
  return {
    id: crypto.randomBytes(24).toString('base64url'),
    data: { cookie: { originalMaxAge: null, expires: null, secure: false, httpOnly: true, path: '/', sameSite: 'lax' } },
    isNew: true,
    persistent: false,
  };
}

export async function getSession(request) {
  const id = readSignedId(request.headers.get('cookie') || '');
  if (id) {
    const row = await findSession(id);
    if (row && Number(row.expires) * 1000 > Date.now()) {
      try {
        const data = JSON.parse(row.data || '{}');
        const expires = data.cookie?.expires ? Date.parse(data.cookie.expires) : null;
        if (!expires || expires > Date.now()) {
          return { id, data, isNew: false, persistent: Boolean(data.cookie?.expires) };
        }
      } catch { /* Invalid legacy session data is treated as expired. */ }
    }
    if (row) await deleteSession(id);
  }
  return createEmptySession();
}

export function rotateSession(session) {
  session.previousId = session.id;
  session.id = crypto.randomBytes(24).toString('base64url');
  session.data = { cookie: { originalMaxAge: null, expires: null, secure: false, httpOnly: true, path: '/', sameSite: 'lax' } };
  session.isNew = true;
  session.persistent = false;
}

export function issueCsrf(session) {
  session.data.csrf ||= crypto.randomBytes(32).toString('hex');
  return session.data.csrf;
}

export function matchesCsrf(session, token) {
  if (typeof token !== 'string' || typeof session.data.csrf !== 'string') return false;
  const left = Buffer.from(token);
  const right = Buffer.from(session.data.csrf);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export async function persistSession(session) {
  if (session.previousId) await deleteSession(session.previousId);
  const now = Date.now();
  const persistent = session.persistent || Boolean(session.data.cookie?.expires);
  const expiresAt = persistent && session.data.cookie?.expires
    ? Date.parse(session.data.cookie.expires)
    : now + SESSION_TTL_MS;
  const maxAge = persistent ? REMEMBER_TTL_MS : null;
  session.data.cookie = {
    ...(session.data.cookie || {}),
    originalMaxAge: maxAge,
    expires: persistent ? new Date(expiresAt).toISOString() : null,
    secure: process.env.SESSION_COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
    httpOnly: true,
    path: '/',
    sameSite: 'lax',
  };
  const expirySeconds = Math.floor(expiresAt / 1000);
  await saveSession(session.id, expirySeconds, JSON.stringify(session.data));
  const cookieValue = encodeURIComponent('s:' + session.id + '.' + sign(session.id));
  const parts = [COOKIE_NAME + '=' + cookieValue, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (persistent) parts.push('Max-Age=' + Math.max(0, Math.floor((expiresAt - now) / 1000)));
  if (session.data.cookie.secure) parts.push('Secure');
  return parts.join('; ');
}
