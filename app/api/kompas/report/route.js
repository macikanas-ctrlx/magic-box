// The on-site Kompas agent POSTs here with the current relay states + its own health.
// We write the states into power/full.json (the same blob the Maitinimas page already reads)
// so the dashboard lights up with zero page changes, plus a health record for diagnostics.
import { tokenOk, json } from '../../../../lib/auth';
import { writePowerFull } from '../../../../lib/store';
import { writeHealth } from '../../../../lib/kompas';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  if (!tokenOk(b.k, 'KOMPAS_KEY')) return json({ error: 'forbidden' }, 403);

  const relays = Array.isArray(b.relays) ? b.relays : [];
  if (relays.length) {
    const detail = relays.map((r) => ({
      id: r.id, name: r.name || r.id, code: r.code || 'switch',
      on: !!r.on, online: r.online !== false,
    }));
    const anyOn = detail.some((d) => d.on);
    const anyOnline = detail.some((d) => d.online);
    await writePowerFull({
      on: anyOn, online: anyOnline, name: 'Ekranas (moduliai)',
      source: 'kompas', deviceCount: detail.length, detail,
    });
  }

  await writeHealth({
    ip: b.ip || null,
    agentVersion: (b.agent && b.agent.version) || null,
    mode: (b.agent && b.agent.mode) || null, // 'lan' | 'cloud'
    relayCount: relays.length,
    online: relays.some((r) => r.online !== false),
    playerAlive: b.player ? !!b.player.alive : null,
    errors: Array.isArray(b.errors) ? b.errors.slice(-10) : [],
  });

  return json({ ok: true });
}

export async function GET() { return json({ error: 'POST only' }, 405); }
