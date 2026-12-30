import { passwordOk, tempPasswordUntil, makeSession, SESSION_COOKIE, json } from '../../../lib/auth';

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch (e) {}
  // temporary password: the session ends when the password expires
  const until = passwordOk(body.password) ? 0 : tempPasswordUntil(body.password);
  if (until) {
    const age = Math.max(60, Math.floor((until - Date.now()) / 1000));
    return json({ ok: true }, 200, { 'set-cookie': `${SESSION_COOKIE}=${makeSession(0, until)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}` });
  }
  if (!passwordOk(body.password)) {
    await new Promise((r) => setTimeout(r, 600));
    return json({ ok: false, error: 'Neteisingas slaptažodis' }, 401);
  }
  const token = makeSession(365);
  return json({ ok: true }, 200, { 'set-cookie': `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${365 * 86400}` });
}
