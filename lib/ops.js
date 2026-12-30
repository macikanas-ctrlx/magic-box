import { put } from '@vercel/blob';
import { S } from './sched';
import { readState, mutate, dayCounts, lastHeartbeat } from './store';

const STATUSES = ['active', 'reserved', 'paused', 'archived'];

function rid(prefix) {
  return prefix + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
}

function err(msg) {
  const e = new Error(msg);
  e.userError = true;
  return e;
}

function isDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }

function daysBetween(a, b) {
  return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000) + 1;
}

export function defaultPrice(pkgKey, start, end) {
  const p = S.PACKAGES[pkgKey];
  if (!p || !p.price) return 0;
  const days = daysBetween(start, end);
  if (p.unit === 'd.') return p.price * days;
  return Math.round((p.price * days) / 7);
}

function cleanHours(h) {
  if (!h) return null;
  if (!Array.isArray(h)) throw err('hours turi būti masyvas, pvz. [[7,9],[16,18]]');
  return h.map((r) => [Number(r[0]), Number(r[1])]).filter((r) => r[0] >= 0 && r[1] <= 24 && r[0] < r[1]);
}

export async function getState() {
  return readState();
}

export async function availability({ package: pkg = 'standartas', start, end, hours, playsPerWeek }) {
  if (!isDate(start)) throw err('start turi būti data YYYY-MM-DD');
  end = end || S.addDays(start, 6);
  const state = await readState();
  const opts = S.freeOptions(state, pkg, start, end, { hours: cleanHours(hours), playsPerWeek: playsPerWeek ? Number(playsPerWeek) : undefined });
  return { package: pkg, start, end, freeOptions: opts, freeCount: opts.length };
}

export async function createCampaign(input, actor = 'admin') {
  const pkgKey = input.package || 'standartas';
  const pkg = S.PACKAGES[pkgKey];
  if (!pkg) throw err('Nežinomas paketas: ' + pkgKey + '. Galimi: ' + Object.keys(S.PACKAGES).join(', '));
  if (!input.client) throw err('Nurodykite klientą (client).');
  if (!isDate(input.start)) throw err('start turi būti data YYYY-MM-DD');
  const end = input.end || S.addDays(input.start, pkg.unit === 'd.' ? 0 : 6);
  if (!isDate(end) || end < input.start) throw err('end turi būti data ne ankstesnė už start');

  return mutate(actor, `Nauja kampanija: ${input.client}`, (s) => {
    if (input.creativeId && !S.creativeById(s, input.creativeId)) throw err('Tokio klipo nėra: ' + input.creativeId);
    const c = {
      id: rid('cmp'),
      client: String(input.client).trim(),
      name: String(input.name || input.client).trim(),
      package: pkgKey,
      start: input.start,
      end,
      hours: input.hours !== undefined ? cleanHours(input.hours) : pkg.hours || null,
      weekdays: Array.isArray(input.weekdays) && input.weekdays.length ? input.weekdays.map(Number) : null,
      takeover: !!pkg.takeover,
      creativeId: input.creativeId || null,
      priceEur: input.priceEur != null ? Number(input.priceEur) : defaultPrice(pkgKey, input.start, end),
      viaAgency: !!input.viaAgency,
      contact: input.contact || '',
      notes: input.notes || '',
      createdAt: new Date().toISOString(),
      createdBy: actor
    };
    c.status = input.status && STATUSES.includes(input.status) ? input.status : c.creativeId ? 'active' : 'reserved';
    if (c.status === 'active' && !c.creativeId) c.status = 'reserved';

    // Parodymų garantijos politika: no fixed slots any more. Paid campaigns carry their
    // promised plays per week; the loop builder delivers them, capacity is checked below.
    if (input.playsPerWeek) c.playsPerWeek = Number(input.playsPerWeek);
    if (input.political) c.political = true;
    c.slots = [];
    c.parity = 'all';
    const clashes = S.conflicts(s, c);
    if (clashes.length) throw err(c.takeover ? 'Vieta užimta: ' + clashes.map((x) => `${x.client} (${x.start}–${x.end})`).join(', ') : 'Šiomis datomis ekranas jau išparduotas – mokamų parodymų nebetelpa. Pasirinkite kitas datas.');
    s.campaigns.push(c);
    return c;
  });
}

const EDITABLE = ['client', 'name', 'start', 'end', 'hours', 'weekdays', 'creativeId', 'priceEur', 'viaAgency', 'contact', 'notes', 'status', 'slots', 'parity', 'playsPerWeek', 'package'];

export async function updateCampaign(id, patch, actor = 'admin') {
  return mutate(actor, `Pakeista kampanija ${id}`, (s) => {
    const c = s.campaigns.find((x) => x.id === id);
    if (!c) throw err('Kampanija nerasta: ' + id);
    const next = { ...c };
    for (const k of EDITABLE) if (patch[k] !== undefined) next[k] = patch[k];
    if (patch.hours !== undefined) next.hours = cleanHours(patch.hours);
    if (patch.priceEur !== undefined) next.priceEur = Number(patch.priceEur);
    if (next.status && !STATUSES.includes(next.status)) throw err('Neteisinga būsena. Galimos: ' + STATUSES.join(', '));
    if (next.creativeId && !S.creativeById(s, next.creativeId)) throw err('Tokio klipo nėra: ' + next.creativeId);
    if (next.status === 'active' && !next.creativeId) throw err('Aktyvinti galima tik įkėlus klipą.');
    if (!isDate(next.start) || !isDate(next.end) || next.end < next.start) throw err('Neteisingos datos.');
    if (patch.creativeId && c.status === 'reserved' && patch.status === undefined) next.status = 'active';
    const clashes = S.conflicts(s, next);
    if (clashes.length && next.status !== 'archived') throw err('Vieta užimta: ' + clashes.map((x) => `${x.client} (${x.start}–${x.end})`).join(', '));
    Object.assign(c, next, { updatedAt: new Date().toISOString() });
    return c;
  });
}

export async function deleteCampaign(id, actor = 'admin', hard = false, cancel = false) {
  return mutate(actor, `${hard ? 'Ištrinta' : cancel ? 'Atšaukta' : 'Archyvuota'} kampanija ${id}`, (s) => {
    const i = s.campaigns.findIndex((x) => x.id === id);
    if (i < 0) throw err('Kampanija nerasta: ' + id);
    if (hard) return s.campaigns.splice(i, 1)[0];
    if (cancel) {
      // cancelled order: the client's account shows "Atšaukta"
      s.campaigns[i].cancelled = true;
      const cr = s.creatives.find((x) => x.id === s.campaigns[i].creativeId);
      if (cr && cr.portal) { cr.portal.cancelled = true; cr.portal.decidedAt = new Date().toISOString(); cr.disabled = true; }
    }
    s.campaigns[i].status = 'archived';
    return s.campaigns[i];
  });
}

export async function addCreative(input, actor = 'admin') {
  if (!input.url) throw err('Trūksta url');
  const kind = input.kind || (/\.(png|jpe?g|webp|gif)(\?|$)/i.test(input.url) ? 'image' : /\.(mp4|mov|webm|m4v)(\?|$)/i.test(input.url) ? 'video' : 'web');
  return mutate(actor, `Naujas klipas: ${input.name || input.url}`, (s) => {
    const cr = {
      id: rid('crv'),
      name: String(input.name || input.url.split('/').pop().split('?')[0]).slice(0, 120),
      kind,
      url: input.url,
      durationSec: Number(input.durationSec) || (kind === 'web' ? 10 : 10),
      width: input.width ? Number(input.width) : null,
      height: input.height ? Number(input.height) : null,
      sizeBytes: input.sizeBytes ? Number(input.sizeBytes) : null,
      isHouse: !!input.isHouse,
      client: input.client || '',
      createdAt: new Date().toISOString(),
      createdBy: actor
    };
    s.creatives.push(cr);
    return cr;
  });
}

export async function importCreativeFromUrl(input, actor = 'agent') {
  if (!input.sourceUrl) throw err('Trūksta sourceUrl');
  if (input.kind === 'web') return addCreative({ ...input, url: input.sourceUrl }, actor);
  const r = await fetch(input.sourceUrl);
  if (!r.ok) throw err('Nepavyko atsisiųsti failo: HTTP ' + r.status);
  const type = r.headers.get('content-type') || 'application/octet-stream';
  const base = (input.name || input.sourceUrl.split('/').pop().split('?')[0] || 'klipas').replace(/[^a-zA-Z0-9._-]+/g, '_');
  const blob = await put('media/' + base, r.body, { access: 'public', addRandomSuffix: true, contentType: type });
  return addCreative({ ...input, url: blob.url, kind: input.kind || (type.startsWith('image/') ? 'image' : 'video') }, actor);
}

export async function updateCreative(id, patch, actor = 'admin') {
  return mutate(actor, `Pakeistas klipas ${id}`, (s) => {
    const cr = s.creatives.find((x) => x.id === id);
    if (!cr) throw err('Klipas nerastas: ' + id);
    for (const k of ['name', 'durationSec', 'isHouse', 'disabled', 'client']) if (patch[k] !== undefined) cr[k] = k === 'durationSec' ? Number(patch[k]) : patch[k];
    if (patch.reject !== undefined) { cr.portal = cr.portal || {}; cr.portal.rejected = !!patch.reject; cr.portal.decidedAt = new Date().toISOString(); if (patch.rejectNote !== undefined) cr.portal.decisionNote = String(patch.rejectNote).slice(0, 300); }
    if (patch.cancel === true) { cr.portal = cr.portal || {}; cr.portal.cancelled = true; cr.portal.decidedAt = new Date().toISOString(); cr.disabled = true; s.campaigns.forEach((c) => { if (c.creativeId === cr.id && c.status !== 'archived') { c.status = 'archived'; c.cancelled = true; } }); }
    if (patch.disabled === false && cr.portal) { cr.portal.rejected = false; cr.portal.decidedAt = new Date().toISOString(); }
    return cr;
  });
}

export async function deleteCreative(id, actor = 'admin') {
  return mutate(actor, `Ištrintas klipas ${id}`, (s) => {
    const used = s.campaigns.filter((c) => c.creativeId === id && c.status !== 'archived');
    if (used.length) throw err('Klipas naudojamas kampanijose: ' + used.map((c) => c.client).join(', '));
    const i = s.creatives.findIndex((x) => x.id === id);
    if (i < 0) throw err('Klipas nerastas: ' + id);
    return s.creatives.splice(i, 1)[0];
  });
}

// Interrupt the loop and show one clip right away (once), then the loop continues.
export async function playNow({ creativeId, campaignId }, actor = 'admin') {
  return mutate(actor, `Rodyti dabar ${creativeId}`, (s) => {
    const cr = s.creatives.find((x) => x.id === creativeId);
    if (!cr) throw err('Klipas nerastas: ' + creativeId);
    s.playNow = { id: Math.random().toString(36).slice(2, 10), creativeId, campaignId: campaignId || 'rodyti-dabar', at: new Date().toISOString() };
    return { ok: true, playNow: s.playNow, note: 'Ekranas parodys per ~5 s (didelis naujas failas – kol atsisiųs).' };
  });
}

const SETTING_KEYS = ['screenName', 'address', 'width', 'height', 'openHour', 'closeHour', 'slotSec', 'slotsPerLoop', 'agencyCommissionPct', 'peopleFactor'];

export async function updateSettings(patch, actor = 'admin') {
  return mutate(actor, 'Pakeisti nustatymai', (s) => {
    for (const k of SETTING_KEYS) if (patch[k] !== undefined) s.settings[k] = typeof s.settings[k] === 'number' ? Number(patch[k]) : patch[k];
    return s.settings;
  });
}

export async function report({ from, to, campaignId }) {
  const today = S.lt().date;
  to = to || today;
  from = from || S.addDays(to, -6);
  if (!isDate(from) || !isDate(to) || to < from) throw err('Neteisingos datos');
  if (daysBetween(from, to) > 93) throw err('Ataskaitos laikotarpis – iki 93 dienų');
  const state = await readState();
  const dates = [];
  for (let d = from; d <= to; d = S.addDays(d, 1)) dates.push(d);
  const days = await Promise.all(dates.map((d) => dayCounts(d, today)));
  // Only count plays within the screen's operating hours. Outside them the wall is
  // powered off, so any logged play is a dark-screen phantom and must not reach the stats.
  const openH = state.settings.openHour == null ? 6 : Number(state.settings.openHour);
  const closeH = state.settings.closeHour == null ? 24 : Number(state.settings.closeHour);
  const byCampaign = {};
  const byDay = [];
  for (const day of days) {
    let dayPlays = 0;
    for (const h of Object.keys(day.hours || {})) {
      const hr = Number(h);
      if (hr < openH || hr >= closeH) continue;
      for (const cid of Object.keys(day.hours[h])) {
        if (cid === 'house') continue;
        if (campaignId && cid !== campaignId) continue;
        const v = day.hours[h][cid];
        const b = (byCampaign[cid] = byCampaign[cid] || { campaignId: cid, plays: 0, sec: 0, byDate: {}, byHour: {} });
        b.plays += v.plays;
        b.sec += v.sec;
        b.byDate[day.date] = (b.byDate[day.date] || 0) + v.plays;
        b.byHour[h] = (b.byHour[h] || 0) + v.plays;
        dayPlays += v.plays;
      }
    }
    byDay.push({ date: day.date, plays: dayPlays, batches: day.batches || 0 });
  }
  const rows = Object.values(byCampaign).map((b) => {
    const c = state.campaigns.find((x) => x.id === b.campaignId);
    return { ...b, client: c ? c.client : b.campaignId === 'house' ? 'Vidinis turinys' : b.campaignId, name: c ? c.name : '', package: c ? c.package : '' };
  });
  rows.sort((a, b) => b.plays - a.plays);
  return { from, to, campaigns: rows, days: byDay, totalPlays: rows.reduce((a, r) => a + r.plays, 0) };
}

// Weekly airtime picture under the guarantee policy: how much of each 2-min loop paid ads
// take (fillPct = busiest day), which paid campaigns run, and the free content filling the rest.
export function occupancy(state, startDate, weeks = 8) {
  const cols = [];
  for (let w = 0; w < weeks; w++) {
    const start = S.addDays(startDate, w * 7);
    const end = S.addDays(start, 6);
    let peak = 0;
    for (let d = start; d <= end; d = S.addDays(d, 1)) peak = Math.max(peak, S.usedOn(state, d));
    const live = state.campaigns.filter((c) => c.status !== 'archived' && !(c.end < start || end < c.start));
    const paid = live.filter((c) => !c.takeover && !S.isFree(c)).map((c) => {
      const sec = S.campRate(c, state.settings) * S.clipSec(c, state);
      return { id: c.id, client: c.client, name: c.name, status: c.status, package: c.package, start: c.start, end: c.end, playsPerWeek: Math.round(S.campRate(c, state.settings) * S.loopsPerDay(state.settings) * 7), sharePct: Math.round((sec / S.LOOP_SEC) * 100), secPerLoop: Math.round(sec * 10) / 10, priceEur: c.priceEur };
    }).sort((a, b) => (b.priceEur || 0) - (a.priceEur || 0));
    const free = live.filter((c) => !c.takeover && S.isFree(c)).map((c) => ({ id: c.id, client: c.client, name: c.name, status: c.status, start: c.start, end: c.end, clipSec: S.clipSec(c, state) }));
    const takeovers = live.filter((c) => c.takeover).map((c) => ({ id: c.id, client: c.client, start: c.start, end: c.end }));
    const fillPct = Math.min(100, Math.round((peak / S.LOOP_SEC) * 100));
    // free/internal content: each clip takes its 10 s slots in the 2-min cycle (as in the calendar)
    const freeSec = free.reduce((a, f) => a + Math.max(1, Math.round((f.clipSec || 10) / 10)) * 10, 0);
    const freeFillPct = Math.max(0, Math.min(100 - fillPct, Math.round((freeSec / S.LOOP_SEC) * 100)));
    cols.push({ start, end, paid, free, takeovers, fillPct, freeFillPct, freePct: Math.max(0, 100 - fillPct) });
  }
  return cols;
}

export async function status() {
  const state = await readState();
  const now = new Date();
  const t = S.lt(now);
  const hb = await lastHeartbeat().catch(() => null);
  const ageMin = hb ? Math.round((Date.now() - new Date(hb.at).getTime()) / 60000) : null;
  const open = S.isOpen(state.settings, t.hour);
  const loopNo = Math.floor(now.getTime() / 120000);
  const items = S.buildLoop(state, now, loopNo);
  const monday = S.addDays(t.date, 1 - S.weekday(t.date));
  const occ = occupancy(state, monday, 1)[0];
  const live = state.campaigns.filter((c) => c.status === 'active' && c.start <= t.date && c.end >= t.date);
  const soon = state.campaigns.filter((c) => c.status === 'active' && c.end >= t.date && c.end <= S.addDays(t.date, 7));
  const missing = state.campaigns.filter((c) => c.status === 'reserved' && c.end >= t.date);
  const pending = state.creatives.filter((cr) => cr.createdBy === 'portalas' && cr.disabled && !(cr.portal && (cr.portal.rejected || cr.portal.cancelled)));
  return {
    pendingSubmissions: pending.map((cr) => ({ id: cr.id, client: cr.client, email: cr.portal && cr.portal.email, position: cr.portal && cr.portal.position, start: cr.portal && cr.portal.start, end: cr.portal && cr.portal.end, at: cr.portal && cr.portal.at })),
    now: `${t.date} ${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`,
    screenOpenNow: open,
    player: hb ? { online: ageMin != null && ageMin <= 25, lastSeenMinutesAgo: ageMin, lastSeen: hb.at, info: hb.info, nowPlaying: hb.nowPlaying } : { online: false, lastSeen: null },
    currentLoop: items.map((i) => ({ slot: i.slot, campaignId: i.campaignId, creative: i.creative.name, seconds: i.duration })),
    thisWeek: { start: monday, fillPct: occ.fillPct, freeFillPct: occ.freeFillPct || 0, freePlaysWeek: Math.max(0, Math.round((100 - occ.fillPct) / 100 * S.LOOP_SEC / 10 * S.loopsPerDay(state.settings) * 7 / 100) * 100) },
    liveCampaigns: live.map((c) => ({ id: c.id, client: c.client, package: c.package, end: c.end })),
    endingWithin7Days: soon.map((c) => ({ id: c.id, client: c.client, end: c.end })),
    reservedWithoutClip: missing.map((c) => ({ id: c.id, client: c.client, start: c.start })),
    creatives: state.creatives.length,
    stateVersion: state.version
  };
}

export async function preview(at) {
  const state = await readState();
  const when = at ? new Date(at) : new Date();
  if (isNaN(when)) throw err('Neteisingas laikas');
  const t = S.lt(when);
  const loops = [0, 1].map((p) => S.buildLoop(state, when, p).map((i) => ({ slot: i.slot, campaignId: i.campaignId, client: (state.campaigns.find((c) => c.id === i.campaignId) || {}).client || 'Vidinis turinys', creative: i.creative.name, seconds: i.duration })));
  return { at: `${t.date} ${t.hour}:${String(t.minute).padStart(2, '0')}`, open: S.isOpen(state.settings, t.hour), evenLoop: loops[0], oddLoop: loops[1] };
}
