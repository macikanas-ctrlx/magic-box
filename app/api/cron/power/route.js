// Seeds the full screen-power read (per-module detail) into cache every few minutes so the
// admin Maitinimas page always has data, independent of the player heartbeat. Runs with a
// generous budget because it is a background cron, never a user-facing request.
import { readState, writePowerFull } from '../../../../lib/store';
import { readScreenPower, tuyaConfigured } from '../../../../lib/tuya';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  if (!tuyaConfigured()) {
    return Response.json({ ok: false, configured: false });
  }
  try {
    const s = await readState();
    const p = await readScreenPower(s.tuya || null);
    if (p && Array.isArray(p.detail) && p.detail.length) {
      await writePowerFull(p);
      return Response.json({ ok: true, modules: p.detail.length, on: !!p.on, online: !!p.online });
    }
    return Response.json({ ok: false, modules: 0 });
  } catch (e) {
    return Response.json({ ok: false, error: String((e && e.message) || e) });
  }
}
