import { isAdmin } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

// Serverio pusės proxy: skaito SmartBox ad-events magistralę (HF Space) ir grąžina
// įvykius SmartBox tab'ui. Taip apeinam CORS / same-origin apsaugą magistralėje.
const JSON_H = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const LIVE_HOSTS = new Set(['3dalytus.lt', 'www.3dalytus.lt']);

export async function GET(req) {
  const host = (req.headers.get('host') || '').toLowerCase();
  if (LIVE_HOSTS.has(host) && !(await isAdmin())) {
    return new Response(JSON.stringify({ error: 'auth' }), { status: 401, headers: JSON_H });
  }
  const BUS = (process.env.SMARTBOX_BUS_URL || '').replace(/\/$/, '');
  const KEY = process.env.SMARTBOX_KEY || '';
  if (!BUS || !KEY) {
    return new Response(JSON.stringify({ events: [], config: false }), { status: 200, headers: JSON_H });
  }
  try {
    const spaceHost = new URL(BUS).hostname;
    const r = await fetch(BUS + '/api/ad-events/read', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://' + spaceHost,
        'X-TV': '14',
        'X-Smart-Box-Key': KEY,
      },
      cache: 'no-store',
    });
    const j = await r.json().catch(() => ({ events: [] }));
    return new Response(JSON.stringify({ events: j.events || [], config: true, status: r.status }), { status: 200, headers: JSON_H });
  } catch (e) {
    return new Response(JSON.stringify({ events: [], config: true, error: String(e && e.message || e) }), { status: 200, headers: JSON_H });
  }
}
