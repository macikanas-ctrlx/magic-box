// Martynas's outdoor weather station posts readings here (same key as the Kompas agent):
// { k, lux?, temp?, humidity?, rain?, wind? }. A fresh reading overrides the forecast light level.
import { tokenOk, json } from '../../../lib/auth';
import { saveStation } from '../../../lib/meteo';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (!tokenOk(b.k, 'KOMPAS_KEY')) return json({ error: 'forbidden' }, 403);
  const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
  const r = await saveStation({ lux: num(b.lux), temp: num(b.temp), humidity: num(b.humidity), rain: num(b.rain), wind: num(b.wind) });
  return json({ ok: true, saved: r });
}
