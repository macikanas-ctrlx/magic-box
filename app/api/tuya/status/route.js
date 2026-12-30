// Live screen power state for the dashboard. Admin-only.
import { isAdmin, json } from '../../../../lib/auth';
import { readState, samplePower, readPowerFull, writePowerFull } from '../../../../lib/store';
import { readScreenPower, tuyaConfigured } from '../../../../lib/tuya';
import { readHealth, kompasFresh, pendingCount } from '../../../../lib/kompas';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function withTimeout(p, ms) {
  let t;
  const to = new Promise((res) => { t = setTimeout(() => res('__timeout__'), ms); });
  return Promise.race([p, to]).finally(() => clearTimeout(t));
}

export async function GET() {
  if (!(await isAdmin())) return json({ error: 'forbidden' }, 403);

  // On-site Kompas agent health (surfaced on the dashboard; also decides whether control works).
  const health = await readHealth();
  const kompas = health ? {
    at: health.at, fresh: kompasFresh(health), mode: health.mode, ip: health.ip,
    playerAlive: health.playerAlive, agentVersion: health.agentVersion,
    relayCount: health.relayCount, pending: await pendingCount(),
  } : null;

  const s = await readState();
  const tcfg = s.tuya || null;
  const schedule = { onHour: (tcfg && tcfg.onHour) ?? 6, onMinute: (tcfg && tcfg.onMinute) ?? 30, offHour: (tcfg && tcfg.offHour) ?? 0, offMinute: (tcfg && tcfg.offMinute) ?? 0 };
  const lastAction = (s.tuya && s.tuya.lastAction) || null;

  // Cache-first: show the last-known full module list IMMEDIATELY so the page never sits on
  // "Kraunama...". It is refreshed in the background either by the Kompas agent (/api/kompas/
  // report) or, once Tuya quota allows, by the cloud cron (/api/cron/power) — whichever is live.
  const full = await readPowerFull();
  if (full && full.power && Array.isArray(full.power.detail) && full.power.detail.length) {
    const ageMs = full.at ? (Date.now() - Date.parse(full.at)) : null;
    const stale = ageMs == null || ageMs > 90 * 1000;
    return json({ configured: true, power: { ...full.power, stale, at: full.at }, schedule, lastAction, kompas }, 200);
  }

  // No cached module list yet. If neither the cloud is configured nor a Kompas agent is live,
  // there is nothing to read.
  if (!tuyaConfigured() && !(health && kompasFresh(health))) return json({ configured: false, kompas }, 200);
  // If a Kompas agent is live but hasn't reported module detail yet, say so (configured, no data).
  if (!tuyaConfigured()) return json({ configured: true, power: { on: null, online: null, detail: [], stale: true }, schedule, lastAction, kompas }, 200);
  // No cache yet (e.g. right after a deploy, before the cron seeds it) — do one bounded live
  // read with a generous budget (maxDuration is 30s) to seed the cache, then it's instant.
  const res = await withTimeout(readScreenPower(tcfg).catch(() => null), 25000);
  if (res && res !== '__timeout__') {
    if (res && Array.isArray(res.detail) && res.detail.length) writePowerFull(res).catch(() => {});
    return json({ configured: true, power: res, schedule, lastAction, kompas }, 200);
  }
  let cached = null;
  try { cached = await samplePower(tcfg); } catch (e) { /* ignore */ }
  const power = cached && cached.configured
    ? { on: !!cached.on, online: !!cached.online, detail: [], stale: true, at: cached.at }
    : { on: null, online: null, detail: [], stale: true };
  return json({ configured: true, power, schedule, lastAction, slow: true, kompas }, 200);
}
