import { tokenOk, json } from '../../../../lib/auth';
import { savePop, samplePower, readState } from '../../../../lib/store';

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  if (!tokenOk(body.k, 'PLAYER_KEY')) return json({ error: 'forbidden' }, 403);
  const now = new Date();
  const info = body.info && typeof body.info === 'object' ? body.info : {};
  // Validate against real screen power: a play only counts when the wall is actually on.
  // powered: true (on) / false (off → excluded from stats) / 'unknown' (Tuya not configured).
  let powered = 'unknown';
  try {
    const s = await readState();
    const sp = await samplePower((s && s.tuya) || null);
    // Only trust the power reading when it is real AND fresh. A dead/stale/unknown
    // sensor (e.g. Tuya quota exhausted → sp.on null or stale) must NOT be treated as
    // "off", or every play gets excluded from stats as a false blackout.
    const fresh = sp && sp.at && (Date.now() - Date.parse(sp.at) < 10 * 60 * 1000);
    if (sp && sp.configured && !sp.stale && fresh && typeof sp.on === 'boolean') powered = sp.on;
  } catch (e) { /* keep unknown on any failure — never block the heartbeat */ }
  // File a retried batch under the day it was first made (its id starts with that time).
  let day = now.toISOString().slice(0, 10);
  const bts = body.bid ? parseInt(String(body.bid).slice(0, 8), 36) : NaN;
  if (bts && Math.abs(Date.now() - bts) < 3 * 86400000) day = new Date(bts).toISOString().slice(0, 10);
  await savePop({
    date: day,
    sentAt: now.toISOString(),
    powered,
    bid: body.bid || null,
    counts: body.counts || {},
    nowPlaying: body.nowPlaying || null,
    info: { ua: String(info.ua || '').slice(0, 300), w: info.w, h: info.h, uptimeMin: info.uptimeMin, jank: info.jank && typeof info.jank === 'object' ? { g50: +info.jank.g50 || 0, g100: +info.jank.g100 || 0, maxMs: +info.jank.maxMs || 0, dropped: +info.jank.dropped || 0 } : null, stateVersion: info.stateVersion, errors: (info.errors || []).slice(-10) }
  });
  return json({ ok: true });
}
