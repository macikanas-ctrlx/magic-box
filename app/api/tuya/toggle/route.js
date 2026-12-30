// Manual screen on/off from the dashboard. Admin-only.
// Prefers the on-site Kompas agent (quota-free, works when no laptop is on); falls back to the
// Tuya cloud when the agent is not connected.
import { isAdmin, json } from '../../../../lib/auth';
import { readState, mutate } from '../../../../lib/store';
import { setScreenPower, tuyaConfigured } from '../../../../lib/tuya';
import { readHealth, kompasFresh, enqueueCommand } from '../../../../lib/kompas';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(req) {
  if (!(await isAdmin())) return json({ error: 'forbidden' }, 403);
  let body = {};
  try { body = await req.json(); } catch (e) { /* empty */ }
  const on = !!body.on;

  // 1) On-site Kompas agent live → queue a command for it to run locally (no Tuya quota).
  const health = await readHealth();
  if (health && kompasFresh(health)) {
    const cmd = await enqueueCommand({ type: 'set_all', on });
    await mutate('admin', 'ekranas ' + (on ? 'įjungtas' : 'išjungtas') + ' (Kompas)', (st) => {
      st.tuya = st.tuya || {};
      st.tuya.lastAction = { on, at: new Date().toISOString(), by: 'admin', via: 'kompas', cmd };
    });
    return json({ ok: true, via: 'kompas', cmd }, 200);
  }

  // 2) Fallback: Tuya cloud (needs quota).
  if (!tuyaConfigured()) return json({ error: 'tuya not configured' }, 500);
  const s = await readState();
  try {
    const res = await setScreenPower(on, s.tuya || null);
    await mutate('admin', 'ekranas ' + (on ? 'įjungtas' : 'išjungtas') + ' rankiniu būdu', (st) => {
      st.tuya = st.tuya || {};
      st.tuya.lastAction = { on, at: new Date().toISOString(), by: 'admin', via: 'cloud', okAll: res.okAll };
    });
    return json({ ok: res.okAll, via: 'cloud', result: res }, 200);
  } catch (e) {
    return json({ error: String(e.message || e) }, 500);
  }
}
