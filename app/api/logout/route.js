import { SESSION_COOKIE, json } from '../../../lib/auth';

export async function POST() {
  return json({ ok: true }, 200, { 'set-cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
}
