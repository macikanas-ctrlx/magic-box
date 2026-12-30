import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE = 'ae_session';

function secret() {
  return process.env.APP_SECRET || 'dev-secret-change-me';
}

function sign(v) {
  return crypto.createHmac('sha256', secret()).update(v).digest('base64url');
}

export function makeSession(days = 30, untilMs = 0) {
  const exp = String(untilMs || Date.now() + days * 86400000);
  return exp + '.' + sign(exp);
}

export function validSession(token) {
  if (!token || typeof token !== 'string') return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig) return false;
  const good = sign(exp);
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return false;
  return Number(exp) > Date.now();
}

export async function isAdmin() {
  const c = await cookies();
  return validSession(c.get(COOKIE)?.value);
}

export function passwordOk(p) {
  const want = process.env.ADMIN_PASSWORD || '';
  if (!want || !p) return false;
  const a = Buffer.from(String(p));
  const b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
// Temporary admin passwords: env ADMIN_TEMP_PASSWORDS = "password|2027-01-06T23:59:59+02:00,other|…"
// Returns the expiry (ms) of a matching, still valid temporary password, else 0.
export function tempPasswordUntil(p) {
  if (!p) return 0;
  for (const item of String(process.env.ADMIN_TEMP_PASSWORDS || '').split(',')) {
    const i = item.lastIndexOf('|'); if (i < 1) continue;
    const pw = item.slice(0, i).trim(), until = Date.parse(item.slice(i + 1).trim());
    if (pw && until > Date.now() && eq(p, pw)) return until;
  }
  return 0;
}

export function tokenOk(given, envName) {
  const want = process.env[envName] || '';
  if (!want || !given) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---- client magic-link token (email-scoped, no cookie) ----
// Used by the client self-serve portal (/portalas/paskyra). The link in the email carries
// this token; it grants read access to that email's own orders only.
export function signEmail(email, days = 30) {
  const payload = Buffer.from(JSON.stringify({ e: String(email || '').toLowerCase(), x: Date.now() + days * 86400000 })).toString('base64url');
  return payload + '.' + sign(payload);
}
export function verifyEmail(token) {
  if (!token || typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const good = sign(payload);
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  let d;
  try { d = JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch (e) { return null; }
  if (!d || !d.e || !(Number(d.x) > Date.now())) return null;
  return d.e;
}

export const SESSION_COOKIE = COOKIE;

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
}
