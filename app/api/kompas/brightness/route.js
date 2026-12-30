// Brightness for the on-site program (kompas/ryskumas.py).
// GET  – public, read-only: target % now and hour by hour for the next 24 h (used if the internet drops).
// POST – what was really set on the NovaStar player; needs KOMPAS_KEY.
import { tokenOk, json } from '../../../../lib/auth';
import { brightnessState, saveBrightnessApplied } from '../../../../lib/meteo';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

export async function GET() {
  try {
    const b = await brightnessState();
    return json({ pct: b.target, mode: b.cfg.mode, next: b.forecast.map((f) => f.pct) });
  } catch (e) { return json({ error: 'unavailable' }, 503); }
}

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  if (!tokenOk(b.k, 'KOMPAS_KEY')) return json({ error: 'forbidden' }, 403);
  await saveBrightnessApplied(b.brightness);
  return json({ ok: true });
}
