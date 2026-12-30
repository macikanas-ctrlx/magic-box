// Every 10 min: compute the target LED brightness from the weather and log it (history report).
import { logBrightness } from '../../../../lib/meteo';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
export async function GET() {
  try { return Response.json({ ok: true, ...(await logBrightness()) }); }
  catch (e) { return Response.json({ ok: false, error: String((e && e.message) || e) }); }
}
