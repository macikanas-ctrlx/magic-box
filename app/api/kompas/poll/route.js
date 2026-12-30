// The on-site Kompas agent polls here for pending commands (set relay on/off, restart player).
// Claim-on-read: each command is returned exactly once, then deleted server-side.
import { tokenOk, json } from '../../../../lib/auth';
import { claimCommands } from '../../../../lib/kompas';
import { brightnessState } from '../../../../lib/meteo';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch (e) { /* empty body ok */ }
  if (!tokenOk(b.k, 'KOMPAS_KEY')) return json({ error: 'forbidden' }, 403);
  const commands = await claimCommands();
  // target LED brightness for the agent to apply to the Novastar controller (when it supports it)
  let brightness = null;
  try { const b = await brightnessState(); brightness = { pct: b.target, mode: b.cfg.mode, lux: b.lux, source: b.source }; } catch (e) {}
  return json({ ok: true, commands, brightness });
}

export async function GET() { return json({ error: 'POST only' }, 405); }
