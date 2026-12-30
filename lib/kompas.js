// On-site Kompas PC agent: health + command queue (Vercel Blob backed).
//
// The agent runs on the always-on Kompas computer at the screen site. It calls OUT to this
// server (no inbound ports): it POSTs relay states to /api/kompas/report and polls
// /api/kompas/poll for commands. This lets the dashboard/MCP read + control the relays even
// when nobody's laptop is on, and (once local keys are set) over the LAN with no Tuya quota.
import { put, list, del } from '@vercel/blob';

const HEALTH = 'kompas/health.json';
const CMD_PREFIX = 'kompas/cmd/';

// How recent a health report must be for the agent to count as "connected".
export const KOMPAS_FRESH_MS = 150 * 1000;

export function kompasFresh(h, ms = KOMPAS_FRESH_MS) {
  return !!(h && h.at && (Date.now() - Date.parse(h.at)) < ms);
}

export async function writeHealth(h) {
  try {
    await put(HEALTH, JSON.stringify({ ...h, at: new Date().toISOString() }), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json', cacheControlMaxAge: 0,
    });
  } catch (e) { /* ignore */ }
}

export async function readHealth() {
  try {
    const { blobs } = await list({ prefix: HEALTH, limit: 1 });
    if (blobs.length) { const r = await fetch(blobs[0].url, { cache: 'no-store' }); return await r.json(); }
  } catch (e) { /* ignore */ }
  return null;
}

// Enqueue one command for the agent. Append-only (one blob per command) so there is never a
// read-modify-write race between the dashboard, the MCP tools and the poller.
export async function enqueueCommand(cmd) {
  const id = String(Date.now()).padStart(15, '0') + '-' + Math.random().toString(36).slice(2, 8);
  await put(CMD_PREFIX + id + '.json', JSON.stringify({ id, at: new Date().toISOString(), ...cmd }), {
    access: 'public', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 0,
  });
  return id;
}

// Claim-on-read: return every pending command and delete them, so each is delivered once.
// (The single on-site agent executes them; if it crashes mid-execute the admin re-issues.)
export async function claimCommands() {
  let blobs = [];
  try { ({ blobs } = await list({ prefix: CMD_PREFIX, limit: 100 })); } catch (e) { return []; }
  if (!blobs.length) return [];
  const cmds = [];
  for (const b of blobs) {
    try { const r = await fetch(b.url, { cache: 'no-store' }); cmds.push(await r.json()); } catch (e) { /* skip */ }
  }
  try { await del(blobs.map((b) => b.url)); } catch (e) { /* best effort */ }
  cmds.sort((a, b) => (a.id < b.id ? -1 : 1));
  return cmds;
}

// For the dashboard: how many commands are still waiting (not yet claimed by the agent).
export async function pendingCount() {
  try { const { blobs } = await list({ prefix: CMD_PREFIX, limit: 100 }); return blobs.length; } catch (e) { return 0; }
}
