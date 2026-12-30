// Magic Box
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';
import { tokenOk } from '../../../../lib/auth';
import { readState, readPowerFull } from '../../../../lib/store';
import { readHealth, kompasFresh, enqueueCommand, pendingCount } from '../../../../lib/kompas';
import { S } from '../../../../lib/sched';
import * as ops from '../../../../lib/ops';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const PKG_KEYS = Object.keys(S.PACKAGES);
const DATE = { type: 'string', description: 'Date YYYY-MM-DD (Lithuanian local date)' };

const TOOLS = [
  {
    name: 'get_status',
    description: 'Overview of the Magic Box LED screen right now: is the player online, what plays in the current 2-minute loop, this week\'s fill %, live campaigns, campaigns ending soon, reservations still missing a clip.',
    inputSchema: { type: 'object', properties: {} },
    run: () => ops.status()
  },
  {
    name: 'get_packages',
    description: 'List sellable packages with default weekly/daily prices and what they mean (slot count, alternating loops, hours).',
    inputSchema: { type: 'object', properties: {} },
    run: () => ({ packages: S.PACKAGES, loop: '2 min loop = 12 slots × 10 s, screen on 06–24 Europe/Vilnius' })
  },
  {
    name: 'list_campaigns',
    description: 'List campaigns. Filter by status (active, reserved, paused, archived) or by a date that must fall inside the campaign.',
    inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['active', 'reserved', 'paused', 'archived'] }, onDate: DATE, client: { type: 'string', description: 'Substring of client name' } } },
    run: async (a) => {
      const s = await readState();
      let list = s.campaigns;
      if (a.status) list = list.filter((c) => c.status === a.status);
      else list = list.filter((c) => c.status !== 'archived');
      if (a.onDate) list = list.filter((c) => c.start <= a.onDate && c.end >= a.onDate);
      if (a.client) list = list.filter((c) => c.client.toLowerCase().includes(String(a.client).toLowerCase()));
      return { count: list.length, campaigns: list };
    }
  },
  {
    name: 'check_availability',
    description: 'Find free airtime for a package between two dates. Returns free slot placements; empty means sold out.',
    inputSchema: { type: 'object', required: ['start'], properties: { package: { type: 'string', enum: PKG_KEYS, default: 'standartas' }, start: DATE, end: DATE } },
    run: (a) => ops.availability(a)
  },
  {
    name: 'get_calendar',
    description: 'Week-by-week occupancy grid: for each week and each of the 12 slots, which client holds it. Use to see free capacity.',
    inputSchema: { type: 'object', properties: { start: { ...DATE, description: 'Monday to start from (default: this week)' }, weeks: { type: 'number', default: 8 } } },
    run: async (a) => {
      const s = await readState();
      const t = S.lt().date;
      const start = a.start || S.addDays(t, 1 - S.weekday(t));
      return { weeks: ops.occupancy(s, start, Math.min(Number(a.weeks) || 8, 26)) };
    }
  },
  {
    name: 'create_campaign',
    description: 'Book a campaign. Slots are picked automatically unless given. Without creativeId it is saved as a reservation (holds the slot but does not play). Price defaults to the package price for the period. Fails with a clear message if the airtime is taken.',
    inputSchema: {
      type: 'object',
      required: ['client', 'start'],
      properties: {
        client: { type: 'string' }, name: { type: 'string', description: 'Campaign name' },
        package: { type: 'string', enum: PKG_KEYS, default: 'standartas' },
        start: DATE, end: DATE, creativeId: { type: 'string' },
        priceEur: { type: 'number', description: 'Total price excl. VAT; default = package price' },
        viaAgency: { type: 'boolean' }, contact: { type: 'string' }, notes: { type: 'string' },
        hours: { type: 'array', items: { type: 'array', items: { type: 'number' } }, description: 'Optional hour ranges, e.g. [[7,9],[16,18]]' },
        weekdays: { type: 'array', items: { type: 'number' }, description: 'Optional, 1=Mon…7=Sun' },
        slots: { type: 'array', items: { type: 'number' }, description: 'Optional slot indexes 0–11' },
        parity: { type: 'string', enum: ['all', 'even', 'odd'] }
      }
    },
    run: (a) => ops.createCampaign(a, 'agent')
  },
  {
    name: 'update_campaign',
    description: 'Change a campaign: dates, clip (creativeId), price, status (active, reserved, paused, archived), notes, hours. Attaching a clip to a reservation activates it.',
    inputSchema: {
      type: 'object', required: ['id'],
      properties: {
        id: { type: 'string' }, client: { type: 'string' }, name: { type: 'string' }, start: DATE, end: DATE, creativeId: { type: 'string' },
        priceEur: { type: 'number' }, status: { type: 'string', enum: ['active', 'reserved', 'paused', 'archived'] }, notes: { type: 'string' }, contact: { type: 'string' },
        hours: { type: 'array', items: { type: 'array', items: { type: 'number' } } }, weekdays: { type: 'array', items: { type: 'number' } }
      }
    },
    run: (a) => { const { id, ...rest } = a; return ops.updateCampaign(id, rest, 'agent'); }
  },
  {
    name: 'archive_campaign',
    description: 'Stop and archive a campaign (frees its slot). Kept in history for reports.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
    run: (a) => ops.deleteCampaign(a.id, 'agent', false)
  },
  {
    name: 'list_creatives',
    description: 'List uploaded clips/images/web slots with id, duration, whether it is house (filler) content.',
    inputSchema: { type: 'object', properties: {} },
    run: async () => { const s = await readState(); return { count: s.creatives.length, creatives: s.creatives }; }
  },
  {
    name: 'add_creative_from_url',
    description: 'Import a clip into the screen library from a public URL (MP4 2160×720 recommended, or JPG/PNG). kind=web registers a web page (e.g. Eskimi player link) without downloading. Give durationSec for videos.',
    inputSchema: {
      type: 'object', required: ['sourceUrl'],
      properties: { sourceUrl: { type: 'string' }, name: { type: 'string' }, kind: { type: 'string', enum: ['video', 'image', 'web'] }, durationSec: { type: 'number' }, isHouse: { type: 'boolean', description: 'Use as filler for empty slots' }, client: { type: 'string' } }
    },
    run: (a) => (/\.blob\.vercel-storage\.com\//.test(a.sourceUrl || '') ? ops.addCreative({ ...a, url: a.sourceUrl }, 'agent') : ops.importCreativeFromUrl(a, 'agent'))
  },
  {
    name: 'create_upload_token',
    description: 'For large local files: returns a one-time client token to upload a file straight to the screen media storage (Vercel Blob, put() with access public). Then call add_creative_from_url with the resulting blob URL.',
    inputSchema: { type: 'object', required: ['filename'], properties: { filename: { type: 'string' } } },
    run: async (a) => {
      const pathname = 'media/' + String(a.filename).replace(/[^a-zA-Z0-9._-]+/g, '_');
      const clientToken = await generateClientTokenFromReadWriteToken({ pathname, addRandomSuffix: true, maximumSizeInBytes: 500 * 1024 * 1024, allowedContentTypes: ['video/mp4', 'video/quicktime', 'video/webm', 'image/jpeg', 'image/png', 'image/webp'], validUntil: Date.now() + 3600 * 1000 });
      return { pathname, clientToken, validMinutes: 60 };
    }
  },
  {
    name: 'update_creative',
    description: 'Rename a creative, fix its duration, mark/unmark as house filler, or disable it.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' }, name: { type: 'string' }, durationSec: { type: 'number' }, isHouse: { type: 'boolean' }, disabled: { type: 'boolean' } } },
    run: (a) => { const { id, ...rest } = a; return ops.updateCreative(id, rest, 'agent'); }
  },
  {
    name: 'play_now',
    description: 'Show one clip on the screen right now (within ~5 s), interrupting the loop once; the loop then continues. Use for tests or urgent messages. Confirm with the user first – it is live.',
    inputSchema: { type: 'object', required: ['creativeId'], properties: { creativeId: { type: 'string' }, campaignId: { type: 'string', description: 'optional, for proof-of-play counting' } } },
    run: (a) => ops.playNow(a, 'agent')
  },
  {
    name: 'get_report',
    description: 'Proof-of-play report: plays and airtime per campaign and per day, logged by the player itself. Max 93 days.',
    inputSchema: { type: 'object', properties: { from: DATE, to: DATE, campaignId: { type: 'string' } } },
    run: (a) => ops.report(a)
  },
  {
    name: 'preview_loop',
    description: 'Show exactly what the screen will play in a 2-minute loop at a given moment (both even and odd loops).',
    inputSchema: { type: 'object', properties: { at: { type: 'string', description: 'ISO date-time, default now' } } },
    run: (a) => ops.preview(a.at)
  },
  {
    name: 'update_settings',
    description: 'Change screen settings: openHour, closeHour (0–24, Lithuanian time), slotSec, slotsPerLoop, agencyCommissionPct, screenName.',
    inputSchema: { type: 'object', properties: { openHour: { type: 'number' }, closeHour: { type: 'number' }, slotSec: { type: 'number' }, slotsPerLoop: { type: 'number' }, agencyCommissionPct: { type: 'number' }, screenName: { type: 'string' } } },
    run: (a) => ops.updateSettings(a, 'agent')
  },
  {
    name: 'get_relays',
    description: 'Read the power-relay (circuit breaker) modules of the Magic Box screen: each module on/off + online, how many are on, and the on-site Kompas agent health (last seen, mode lan/cloud). States are fed by the on-site Kompas agent or the Tuya cloud.',
    inputSchema: { type: 'object', properties: {} },
    run: async () => {
      const full = await readPowerFull();
      const health = await readHealth();
      const mods = ((full && full.power && full.power.detail) || []).filter((x) => !x.error);
      return {
        configured: mods.length > 0,
        count: mods.length,
        on: mods.filter((m) => m.on).length,
        at: full && full.at,
        stale: full && full.at ? (Date.now() - Date.parse(full.at) > 90 * 1000) : true,
        modules: mods.map((m, i) => ({ n: i + 1, name: m.name || m.id, id: m.id, code: m.code, on: !!m.on, online: m.online !== false })),
        kompas: health ? { lastSeen: health.at, connected: kompasFresh(health), mode: health.mode, ip: health.ip, playerAlive: health.playerAlive } : null,
      };
    }
  },
  {
    name: 'set_relay',
    description: 'Switch screen power. Without "module" switches ALL modules (whole screen). With "module" (1-based number from get_relays, a module name, or a Tuya device id) switches just that one. The on-site Kompas agent runs it within ~1 minute. It is LIVE — confirm with the user first.',
    inputSchema: { type: 'object', required: ['on'], properties: { on: { type: 'boolean', description: 'true = on, false = off' }, module: { type: 'string', description: 'Optional. Module number (1..N), name, or device id. Omit for all modules.' } } },
    run: async (a) => {
      const health = await readHealth();
      if (!(health && kompasFresh(health))) throw new Error('Kompas agentas neprisijungęs (nėra šviežios būsenos) — valdymas be jo negalimas.');
      let target = null;
      if (a.module != null && String(a.module).trim() !== '') {
        const full = await readPowerFull();
        const mods = ((full && full.power && full.power.detail) || []).filter((x) => !x.error);
        const q = String(a.module).trim();
        const m = (/^\d+$/.test(q) ? mods[parseInt(q, 10) - 1] : null)
          || mods.find((x) => x.id === q)
          || mods.find((x) => (x.name || '').toLowerCase() === q.toLowerCase())
          || mods.find((x) => (x.name || '').toLowerCase().includes(q.toLowerCase()));
        if (!m) throw new Error('Modulis nerastas: ' + q);
        target = { id: m.id, code: m.code };
      }
      const cmd = await enqueueCommand(target ? { type: 'set', id: target.id, code: target.code, on: !!a.on } : { type: 'set_all', on: !!a.on });
      return { queued: true, cmd, scope: target ? ('module ' + a.module) : 'all', on: !!a.on, note: 'Kompas agentas įvykdys per ~1 min.' };
    }
  },
  {
    name: 'restart_player',
    description: 'Restart the screen player on the Kompas PC (relaunches the kiosk browser showing the screen). Use if the screen is frozen or stuck on an old loop.',
    inputSchema: { type: 'object', properties: {} },
    run: async () => {
      const health = await readHealth();
      if (!(health && kompasFresh(health))) throw new Error('Kompas agentas neprisijungęs — negaliu restartinti pleierio.');
      const cmd = await enqueueCommand({ type: 'restart_player' });
      return { queued: true, cmd, note: 'Kompas agentas restartins pleierį per ~1 min.' };
    }
  },
  {
    name: 'kompas_status',
    description: 'Health of the on-site Kompas PC agent: last check-in, whether it is connected now, its mode (lan/cloud), IP, whether the player is alive, pending commands, and recent errors.',
    inputSchema: { type: 'object', properties: {} },
    run: async () => {
      const health = await readHealth();
      if (!health) return { present: false, note: 'Kompas agentas dar nei karto neprisijungė.' };
      return {
        present: true, connected: kompasFresh(health), lastSeen: health.at,
        ageSec: health.at ? Math.round((Date.now() - Date.parse(health.at)) / 1000) : null,
        mode: health.mode, ip: health.ip, relayCount: health.relayCount,
        playerAlive: health.playerAlive, agentVersion: health.agentVersion,
        pending: await pendingCount(), errors: health.errors || [],
      };
    }
  }
];

function rpc(id, result) { return { jsonrpc: '2.0', id, result }; }
function rpcErr(id, code, message) { return { jsonrpc: '2.0', id, error: { code, message } }; }

async function handle(msg) {
  const { id, method, params = {} } = msg;
  if (method === 'initialize') {
    return rpc(id, {
      protocolVersion: params.protocolVersion || '2025-06-18',
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'alytus-ekranas', version: '1.0.0' },
      instructions: 'Controls the Magic Box LED screen (69 m², 2160×720, Alytus, Lithuania). One 2-minute loop = 12 slots of 10 s, on 06–24 Europe/Vilnius. Start with get_status. Book with check_availability then create_campaign. Prices are EUR excl. VAT. Confirm with the user before archiving campaigns or changing settings.'
    });
  }
  if (method === 'ping') return rpc(id, {});
  if (method === 'tools/list') return rpc(id, { tools: TOOLS.map(({ run, ...t }) => t) });
  if (method === 'tools/call') {
    const tool = TOOLS.find((t) => t.name === params.name);
    if (!tool) return rpcErr(id, -32602, 'Unknown tool ' + params.name);
    try {
      const out = await tool.run(params.arguments || {});
      return rpc(id, { content: [{ type: 'text', text: JSON.stringify(out, null, 1) }] });
    } catch (e) {
      return rpc(id, { content: [{ type: 'text', text: 'Klaida: ' + (e.message || String(e)) }], isError: true });
    }
  }
  if (method && method.startsWith('notifications/')) return null;
  return rpcErr(id ?? null, -32601, 'Method not found: ' + method);
}

export async function POST(req, { params }) {
  const { token } = await params;
  if (!tokenOk(token, 'MCP_TOKEN')) return new Response('forbidden', { status: 403 });
  let body;
  try { body = await req.json(); } catch (e) { return Response.json(rpcErr(null, -32700, 'Parse error'), { status: 400 }); }
  const msgs = Array.isArray(body) ? body : [body];
  const out = (await Promise.all(msgs.map(handle))).filter(Boolean);
  if (!out.length) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? out : out[0], { headers: { 'cache-control': 'no-store' } });
}

export async function GET() {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}

export async function DELETE() {
  return new Response(null, { status: 204 });
}
