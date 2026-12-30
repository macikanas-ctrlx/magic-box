import { put, list, del } from '@vercel/blob';
import { unstable_cache, revalidateTag } from 'next/cache';
import { readScreenPower, tuyaConfigured } from './tuya';
import { dbEnabled, readStateRow, seedStateIfEmpty, writeStateRow,
  savePopRow, dayCountsRow, lastHeartbeatRow,
  readPowerSampleRow, writePowerSampleRow, readPowerFullRow, writePowerFullRow, insertPowerLogRow } from './db';

const STATE_PREFIX = 'state/';
let cache = { at: 0, data: null };

export const DEFAULT_SETTINGS = {
  screenName: 'Magic Box ekranas',
  address: 'Naujoji g. 52, Alytus',
  width: 2160,
  height: 720,
  openHour: 6,
  closeHour: 24,
  slotSec: 10,
  slotsPerLoop: 12,
  agencyCommissionPct: 15,
  peopleFactor: 1.4
};

const BASE = 'https://app-uploads.krea.ai/public/';
export const DEFAULT_LANDING = [
  { kick: 'Nepravažiuosi nepastebėjęs.', h: 'Didžiausias ekranas Alytuje.', s: '69 m² prie judriausios sankryžos.', img: BASE + 'e150eb1f-8c85-4e18-a8df-48294dd9df46.png', video: BASE + 'ba7e46dd-5747-43f5-846a-7f96692146ae-cgt-20261210032634-z4rxk-2e997307dab017dd693a708677e6e378-video.mp4', imgPos: '50% center', thumbPos: '50% 38%' },
  { kick: 'Tave pamatys visi.', h: '19 278 automobiliai per dieną.', s: 'Du pikai – 7–8 ir 16–17 val. Prie raudono šviesoforo dėmesys tavo reklamai.', img: BASE + '8280f5df-cd0d-4321-9278-f5b4feb8ecd4.png', video: BASE + '7b230614-8e20-4caa-8312-73c168f71b89-cgt-20261208031714-ox1lu-e3b4a599d618dabb474d042fb7e20b6c-video.mp4', imgPos: '58% center', thumbPos: '52% 40%' },
  { kick: 'Sustabdo žvilgsnį.', h: 'Tikras 3D efektas.', s: 'Matomas net iš kito gatvės galo, iš 90° kampo.', img: BASE + 'b2ed3742-edbf-4ab9-a2e1-803f37eafd6f.png', video: '', imgPos: '58% center', thumbPos: '50% 34%' },
  { kick: 'Kiekviena detalė ryški.', h: 'Tik 6,7 mm tarp pikselių.', s: 'Perpus smulkiau nei įprasti ekranai (16,7 mm) – 3D išlieka aštrus.', img: BASE + 'c8117f50-d5cc-41ac-b9b6-f093342b4675.png', video: '', imgPos: '50% center', thumbPos: '46% 42%' },
  { kick: 'L formos kampinis ekranas.', h: '2160 × 720 px raiška.', s: '69 m², pilna raiška – matoma iš toli.', img: BASE + 'b4fb34dd-a6b4-47cf-9651-3b1b46fedd8a.png', video: '', imgPos: '72% center', thumbPos: '52% 42%' },
  { kick: 'Be skambučių.', h: 'Užsisakykite online.', s: 'Pasirinkite paketą, įkelkite klipą, pateikite – per kelias minutes.', img: BASE + '170314c3-6b90-4b6b-9769-a5a7a48d7022.png', video: '', imgPos: '52% center', thumbPos: '60% 42%' },
];

export function emptyState() {
  return { version: 0, settings: { ...DEFAULT_SETTINGS }, campaigns: [], creatives: [], invoices: [], log: [], landing: structuredClone(DEFAULT_LANDING) };
}

async function listAll(prefix) {
  let cursor;
  const out = [];
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

async function loadFromBlob() {
  const { blobs } = await list({ prefix: STATE_PREFIX, limit: 1000 });
  if (!blobs.length) return null;
  blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
  const r = await fetch(blobs[0].url, { cache: 'no-store' });
  return await r.json();
}

// Primary load path: Neon Postgres when DATABASE_URL is set, else Vercel Blob.
// On an empty Postgres table the current Blob state is seeded in (one-time, idempotent
// migration), so the switch-over needs no manual step and self-heals. Any Postgres error
// falls back to Blob, so the live site never breaks on a DB hiccup.
async function loadState() {
  if (dbEnabled()) {
    try {
      const row = await readStateRow();
      if (row && row.data) return row.data;
      // Postgres empty → migrate from Blob (or seed an empty doc), then use it.
      const blobData = await loadFromBlob();
      const seed = normalize(blobData || emptyState());
      try { await seedStateIfEmpty(seed); } catch (e) { /* seed best-effort */ }
      return seed;
    } catch (e) {
      return await loadFromBlob();
    }
  }
  return await loadFromBlob();
}

// Shared across all server instances; cleared on every write (revalidateTag),
// so frequent player polls cost no Blob list()/DB calls.
const loadCached = unstable_cache(loadState, ['ae-state-v2'], { tags: ['ae-state'], revalidate: 3600 });

function normalize(data) {
  if (!data) return emptyState();
  data.settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
  data.campaigns = data.campaigns || [];
  data.creatives = data.creatives || [];
  data.invoices = data.invoices || [];
  data.log = data.log || [];
  data.landing = (Array.isArray(data.landing) && data.landing.length) ? data.landing : structuredClone(DEFAULT_LANDING);
  return data;
}

export async function readState(fresh = false) {
  if (!fresh && cache.data && Date.now() - cache.at < 1500) return cache.data;
  let data;
  if (fresh) data = await loadState();
  else { try { data = await loadCached(); } catch (e) { data = await loadState(); } }
  data = normalize(data);
  if (!cache.data || (data.version || 0) >= (cache.data.version || 0)) cache = { at: Date.now(), data };
  return cache.data;
}

// Write the state doc to Blob (keeps the newest 40 snapshots). Used as the primary
// store when Postgres is off, and as a warm backup/rollback copy when it is on.
async function writeBlobState(data) {
  const name = STATE_PREFIX + String(Date.now()).padStart(15, '0') + '.json';
  await put(name, JSON.stringify(data), {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'application/json',
    cacheControlMaxAge: 31536000
  });
  try {
    const { blobs } = await list({ prefix: STATE_PREFIX, limit: 1000 });
    blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
    const old = blobs.slice(40).map((b) => b.url);
    if (old.length) await del(old);
  } catch (e) { /* cleanup is best effort */ }
}

async function writeState(data) {
  data.version = (data.version || 0) + 1;
  data.updatedAt = new Date().toISOString();
  data.log = (data.log || []).slice(-200);
  if (dbEnabled()) {
    let pgOk = false;
    try { await writeStateRow(data); pgOk = true; } catch (e) { /* fall through to Blob */ }
    // Keep Blob in sync as a backup (and as the write of record if Postgres failed).
    try { await writeBlobState(data); } catch (e) { if (!pgOk) throw e; }
  } else {
    await writeBlobState(data);
  }
  cache = { at: Date.now(), data };
  try { revalidateTag('ae-state'); } catch (e) { /* outside request scope */ }
  return data;
}

// Read-modify-write. fn may return a value which is passed through.
export async function mutate(actor, what, fn) {
  const s = structuredClone(await readState(true));
  const out = await fn(s);
  s.log.push({ at: new Date().toISOString(), actor, what });
  await writeState(s);
  return out;
}

// ---- proof of play ----
async function savePopBlob(payload) {
  const d = payload.date || new Date().toISOString().slice(0, 10);
  // One file per player batch id: a retried batch overwrites itself instead of counting twice.
  const bid = /^[a-z0-9]{6,40}$/i.test(String(payload.bid || '')) ? payload.bid : null;
  const name = bid ? `pop/${d}/b-${bid}.json` : `pop/${d}/${String(Date.now()).padStart(15, '0')}.json`;
  await put(name, JSON.stringify(payload), { access: 'public', addRandomSuffix: !bid, allowOverwrite: !!bid, contentType: 'application/json' });
}

export async function savePop(payload) {
  const d = payload.date || new Date().toISOString().slice(0, 10);
  if (dbEnabled()) {
    // Real batch id dedups retries; a batch without one gets a synthetic unique id.
    const vbid = /^[a-z0-9]{6,40}$/i.test(String(payload.bid || '')) ? payload.bid
      : ('x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
    try { await savePopRow({ ...payload, day: d, bid: vbid }); return; }
    catch (e) { /* never lose a heartbeat batch — fall back to Blob */ }
  }
  await savePopBlob(payload);
}

// Cached screen-power sample. Reads Tuya at most once per POWER_MAX_AGE_MS regardless of
// how often the player beats, and logs on/off transitions for a blackout timeline.
// Returns { at, on, online, configured } — on/online are null when Tuya is not configured.
const POWER_SAMPLE = 'power/state.json';
// Full last-known read (with per-module detail) so the admin Maitinimas page can always
// show the module list even when a live Tuya read times out this request.
const POWER_FULL = 'power/full.json';
const POWER_MAX_AGE_MS = 60 * 1000;

export async function readPowerFull() {
  if (dbEnabled()) { try { const f = await readPowerFullRow(); if (f) return f; } catch (e) { /* fall back */ } }
  try {
    const { blobs } = await list({ prefix: POWER_FULL, limit: 1 });
    if (blobs.length) { const r = await fetch(blobs[0].url, { cache: 'no-store' }); return await r.json(); }
  } catch (e) { /* ignore */ }
  return null;
}

export async function writePowerFull(power) {
  const doc = { at: new Date().toISOString(), power };
  if (dbEnabled()) { try { await writePowerFullRow(doc); return; } catch (e) { /* fall back */ } }
  try {
    await put(POWER_FULL, JSON.stringify(doc), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 0 });
  } catch (e) { /* ignore */ }
}
// The Tuya read (readScreenPower) crawls up to ~15 relay modules serially and can take
// minutes when Tuya is slow/unreachable. It must NEVER run inline on the player heartbeat
// or it times the whole request out (300s) and the player drops offline. So: refresh the
// cached sample behind a single in-flight lock, and cap how long any caller waits on it.
const POWER_READ_BUDGET_MS = 4000;
let POWER_INFLIGHT = null;

// Power sample storage — Postgres when enabled, Blob otherwise (fallback on any error).
async function writePowerSample(sample) {
  if (dbEnabled()) { try { await writePowerSampleRow(sample); return; } catch (e) { /* fall back */ } }
  try { await put(POWER_SAMPLE, JSON.stringify(sample), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 0 }); } catch (e) { /* ignore */ }
}
async function readPowerSample() {
  if (dbEnabled()) { try { const s = await readPowerSampleRow(); if (s) return s; } catch (e) { /* fall back */ } }
  try { const { blobs } = await list({ prefix: POWER_SAMPLE, limit: 1 }); if (blobs.length) { const r = await fetch(blobs[0].url, { cache: 'no-store' }); return await r.json(); } } catch (e) { /* ignore */ }
  return null;
}
async function writePowerTransition(sample) {
  if (dbEnabled()) { try { await insertPowerLogRow(sample.at, !!sample.on, !!sample.online); return; } catch (e) { /* fall back */ } }
  try { const d = sample.at.slice(0, 10); await put(`power/log/${d}/${String(Date.now()).padStart(15, '0')}.json`, JSON.stringify({ at: sample.at, on: sample.on, online: sample.online }), { access: 'public', addRandomSuffix: true, contentType: 'application/json' }); } catch (e) { /* ignore */ }
}

async function refreshPower(tcfg, prev) {
  try {
    if (!tuyaConfigured()) return { at: new Date().toISOString(), on: null, online: null, configured: false };
    const p = await readScreenPower(tcfg || null);
    const sample = { at: new Date().toISOString(), on: !!p.on, online: !!p.online, configured: true };
    // Keep the full module detail as last-known so Maitinimas never shows 0/0 on a slow read.
    try {
      if (p && Array.isArray(p.detail) && p.detail.length) await writePowerFull(p);
    } catch (e) { /* ignore */ }
    await writePowerSample(sample);
    // blackout transition log (only when both samples are real Tuya reads and on-state flipped)
    if (prev && prev.configured && sample.configured && (!!prev.on !== !!sample.on)) await writePowerTransition(sample);
    return sample;
  } catch (e) {
    return null;
  }
}

export async function samplePower(tcfg) {
  let prev = await readPowerSample();
  if (prev && prev.at && Date.now() - Date.parse(prev.at) < POWER_MAX_AGE_MS) return prev;
  if (!tuyaConfigured()) return { at: new Date().toISOString(), on: null, online: null, configured: false };
  // Start (or join) a single background refresh, but wait at most POWER_READ_BUDGET_MS.
  if (!POWER_INFLIGHT) {
    POWER_INFLIGHT = refreshPower(tcfg, prev).finally(() => { POWER_INFLIGHT = null; });
  }
  let timer;
  const timeout = new Promise((res) => { timer = setTimeout(() => res('__timeout__'), POWER_READ_BUDGET_MS); });
  const res = await Promise.race([POWER_INFLIGHT, timeout]);
  clearTimeout(timer);
  if (res && res !== '__timeout__') return res;
  // Tuya too slow this time — don't block the heartbeat; use last known, else unknown.
  return prev || { at: new Date().toISOString(), on: null, online: null, configured: true, stale: true };
}

async function fetchJsonMany(urls, conc = 16) {
  const out = [];
  let i = 0;
  async function worker() {
    while (i < urls.length) {
      const u = urls[i++];
      try { const r = await fetch(u, { cache: 'no-store' }); out.push(await r.json()); } catch (e) { /* skip */ }
    }
  }
  await Promise.all(Array.from({ length: Math.min(conc, urls.length) }, worker));
  return out;
}

// counts shape: { [date]: { [hour]: { [campaignId]: { plays, sec } } } }
function mergeCounts(target, counts) {
  for (const date of Object.keys(counts || {})) {
    for (const hour of Object.keys(counts[date] || {})) {
      for (const cid of Object.keys(counts[date][hour] || {})) {
        const v = counts[date][hour][cid];
        target[date] = target[date] || {};
        target[date][hour] = target[date][hour] || {};
        const t = (target[date][hour][cid] = target[date][hour][cid] || { plays: 0, sec: 0 });
        t.plays += v.plays || 0;
        t.sec += v.sec || 0;
      }
    }
  }
}

// Public base URL of the blob store, learned once from any listed blob, so cached files can be
// fetched directly (a list() call per day was slow and rate-limited).
let BLOB_BASE = null;
async function blobBase() {
  if (BLOB_BASE) return BLOB_BASE;
  try { const { blobs } = await list({ limit: 1 }); if (blobs.length) BLOB_BASE = new URL(blobs[0].url).origin; } catch (e) {}
  return BLOB_BASE;
}
async function getJson(key) {
  const base = await blobBase(); if (!base) return null;
  try { const r = await fetch(`${base}/${key}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return null; return await r.json(); } catch (e) { return null; }
}
async function putJson(key, obj) {
  try { await put(key, JSON.stringify(obj), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 0 }); } catch (e) { /* ignore */ }
}

export async function dayCounts(date, today) {
  // Postgres for days that have batches there; Blob for older days not yet in Postgres.
  if (dbEnabled()) {
    try {
      const r = await dayCountsRow(date);
      if (r && r.batches > 0) return { date, hours: r.hours, batches: r.batches };
      // no Postgres batches for this day → historical day still on Blob; fall through
    } catch (e) { /* fall back to Blob */ }
  }
  return await dayCountsBlob(date, today);
}

async function dayCountsBlob(date, today) {
  // Counts every logged play from the raw proof-of-play batches (no power/blackout filter).
  // Finished days are final two days later (batches are filed by UTC date, counts use the
  // Lithuanian date): they are read from one cached rollup file.
  // Days still in progress keep an incremental rollup: only batches not yet counted are fetched,
  // so opening a report no longer refetches ~1 400 small files per day.
  const today0 = today || new Date().toISOString().slice(0, 10);
  const final = date <= new Date(Date.parse(today0 + 'T00:00:00Z') - 2 * 86400000).toISOString().slice(0, 10);
  const RKEY = `poprollup/v3/${date}.json`;
  if (final) {
    const j = await getJson(RKEY);
    if (j && j.hours) return j;
  }
  const LKEY = `poprollup/live/${date}.json`;
  const blobs = await listAll(`pop/${date}/`);
  const live = (!final && (await getJson(LKEY))) || { merged: {}, seen: [] };
  const seen = new Set(live.seen || []);
  const fresh = blobs.filter((b) => !seen.has(b.pathname));
  const merged = live.merged || {};
  // fetch only new batches; a failed download stays unseen and is retried next time
  let i = 0;
  async function worker() {
    while (i < fresh.length) {
      const b = fresh[i++];
      try { const r = await fetch(b.url, { cache: 'no-store' }); if (!r.ok) continue; const d = await r.json(); mergeCounts(merged, d.counts); seen.add(b.pathname); } catch (e) { /* retry next time */ }
    }
  }
  await Promise.all(Array.from({ length: Math.min(32, fresh.length) }, worker));
  const out = { date, hours: merged[date] || {}, batches: seen.size };
  if (final) { if (blobs.length) await putJson(RKEY, out); }
  else if (fresh.length) await putJson(LKEY, { merged, seen: [...seen] });
  return out;
}

export async function lastHeartbeat() {
  if (dbEnabled()) {
    try { const r = await lastHeartbeatRow(); if (r) return r; } catch (e) { /* fall back to Blob */ }
  }
  return await lastHeartbeatBlob();
}

async function lastHeartbeatBlob() {
  const today = new Date().toISOString().slice(0, 10);
  const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  for (const d of [today, y]) {
    const blobs = await listAll(`pop/${d}/`);
    if (blobs.length) {
      blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
      try {
        const r = await fetch(blobs[0].url, { cache: 'no-store' });
        const doc = await r.json();
        return { at: doc.sentAt || blobs[0].uploadedAt, info: doc.info || {}, nowPlaying: doc.nowPlaying || null };
      } catch (e) {
        return { at: blobs[0].uploadedAt, info: {} };
      }
    }
  }
  return null;
}
