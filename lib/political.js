// Politinė reklama (2027 savivaldos rinkimai) + savivaldybės nemokama informacija.
// Settings live in state.settings.political and state.settings.municipality, so the scheduler
// (which only sees state) applies them too.
import { readState, mutate } from './store';
import { S } from './sched';

export const POL_DEFAULTS = {
  enabled: true,
  airFrom: '2027-01-04', airTo: '2027-03-06',      // airing period, both days inclusive
  round2From: '', round2To: '',                    // second round, set separately
  packPlays: 300, packPrice: 150, vatIncluded: false, maxPacks: 20,
  sharePct: 50,                                    // share of all airtime for political ads
  peaks: [{ from: '07:15', to: '08:15' }, { from: '11:30', to: '13:30' }, { from: '16:15', to: '17:15' }],
  reserve: { enabled: false, name: 'Saulius', email: '', peakPct: 100, offPct: 75 },
};

export const MUNI_DEFAULTS = {
  enabled: true, key: '', weeklyLimit: 1000,
  company: { name: 'Alytaus miesto savivaldybės administracija', code: '', address: '', email: '' },
  contact: { name: '', phone: '' },
};

const num = (v, d, lo = 0, hi = 1e9) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const isDate = (x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || ''));
const isHm = (x) => /^\d{1,2}:\d{2}$/.test(String(x || ''));
const str = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);

export function polCfg(s) {
  const p = (s.settings && s.settings.political) || {};
  return { ...POL_DEFAULTS, ...p, reserve: { ...POL_DEFAULTS.reserve, ...(p.reserve || {}) }, peaks: Array.isArray(p.peaks) ? p.peaks : POL_DEFAULTS.peaks };
}
export function muniCfg(s) {
  const m = (s.settings && s.settings.municipality) || {};
  return { ...MUNI_DEFAULTS, ...m, company: { ...MUNI_DEFAULTS.company, ...(m.company || {}) }, contact: { ...MUNI_DEFAULTS.contact, ...(m.contact || {}) } };
}

// Make sure the scheduler always sees full political settings (defaults included).
function withPol(s) {
  const st = { ...(s.settings || {}), political: polCfg(s) };
  return { ...s, settings: st };
}

export async function savePolitical(patch, actor = 'admin') {
  return mutate(actor, 'Pakeisti politinės reklamos nustatymai', (s) => {
    const cur = polCfg(s);
    const n = { ...cur };
    for (const k of ['airFrom', 'airTo', 'round2From', 'round2To']) if (patch[k] !== undefined) n[k] = patch[k] === '' ? '' : (isDate(patch[k]) ? patch[k] : cur[k]);
    if (patch.enabled !== undefined) n.enabled = !!patch.enabled;
    if (patch.vatIncluded !== undefined) n.vatIncluded = !!patch.vatIncluded;
    if (patch.packPlays !== undefined) n.packPlays = Math.round(num(patch.packPlays, cur.packPlays, 1, 100000));
    if (patch.packPrice !== undefined) n.packPrice = num(patch.packPrice, cur.packPrice, 0, 100000);
    if (patch.maxPacks !== undefined) n.maxPacks = Math.round(num(patch.maxPacks, cur.maxPacks, 1, 500));
    if (patch.sharePct !== undefined) n.sharePct = num(patch.sharePct, cur.sharePct, 0, 100);
    if (Array.isArray(patch.peaks)) n.peaks = patch.peaks.filter((p) => p && isHm(p.from) && isHm(p.to) && S.hm(p.to) > S.hm(p.from)).slice(0, 8).map((p) => ({ from: p.from, to: p.to }));
    if (patch.reserve) {
      const r = patch.reserve;
      n.reserve = {
        ...cur.reserve,
        ...(r.enabled !== undefined ? { enabled: !!r.enabled } : {}),
        ...(r.name !== undefined ? { name: str(r.name, 80) } : {}),
        ...(r.email !== undefined ? { email: str(r.email, 120).toLowerCase() } : {}),
        ...(r.peakPct !== undefined ? { peakPct: num(r.peakPct, cur.reserve.peakPct, 0, 100) } : {}),
        ...(r.offPct !== undefined ? { offPct: num(r.offPct, cur.reserve.offPct, 0, 100) } : {}),
      };
    }
    if (n.airTo < n.airFrom) throw Object.assign(new Error('Pabaigos data ankstesnė už pradžią'), { userError: true });
    s.settings.political = n;
    return n;
  });
}

export async function saveMunicipality(patch, actor = 'admin') {
  return mutate(actor, 'Pakeisti savivaldybės nustatymai', (s) => {
    const cur = muniCfg(s);
    const n = { ...cur };
    if (patch.enabled !== undefined) n.enabled = !!patch.enabled;
    if (patch.weeklyLimit !== undefined) n.weeklyLimit = Math.round(num(patch.weeklyLimit, cur.weeklyLimit, 0, 50000));
    if (patch.company) n.company = { ...cur.company, ...Object.fromEntries(Object.entries(patch.company).map(([k, v]) => [k, str(v)])) };
    if (patch.contact) n.contact = { ...cur.contact, ...Object.fromEntries(Object.entries(patch.contact).map(([k, v]) => [k, str(v)])) };
    if (patch.newKey || !n.key) n.key = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
    s.settings.municipality = n;
    return n;
  });
}

// ---- capacity ----
// Weekly political plays (10 s slots) on a 7-day week, split into peak / off-peak, and how much of it
// is reserved / sold / free for other political advertisers.
export function capacityFor(state, weekStart) {
  const s = withPol(state);
  const st = s.settings;
  const cfg = st.political;
  const slotSec = st.slotSec || 10;
  const perHour = 3600 / slotSec;
  const share = S.polShare(st);
  const peakH = S.hoursLen(S.polPeaks(st), st);
  const allH = S.hoursLen(null, st);
  const offH = Math.max(0, allH - peakH);
  const weekEnd = S.addDays(weekStart, 6);
  let days = 0;
  for (let d = weekStart; d <= weekEnd; d = S.addDays(d, 1)) if (S.polInWindow(st, d)) days++;
  const peak = Math.floor(peakH * perHour * share * days);
  const off = Math.floor(offH * perHour * share * days);
  const r = cfg.reserve;
  const resOn = !!(r.enabled && r.email);
  const reservedPeak = resOn ? Math.floor(peak * r.peakPct / 100) : 0;
  const reservedOff = resOn ? Math.floor(off * r.offPct / 100) : 0;
  const othersCap = peak + off - reservedPeak - reservedOff;

  // sold = approved political campaigns + political orders still waiting (so nobody oversells)
  let soldReserved = 0, soldOthers = 0;
  const isRes = (email) => resOn && email && String(email).trim().toLowerCase() === String(r.email).trim().toLowerCase();
  const playsIn = (start, end, ppw) => {
    let n = 0;
    for (let d = weekStart; d <= weekEnd; d = S.addDays(d, 1)) if (d >= start && d <= end && S.polInWindow(st, d)) n++;
    return Math.round((ppw || 0) * n / 7);
  };
  const counted = new Set();
  for (const c of s.campaigns || []) {
    if (!c.political || c.status === 'archived') continue;
    if (c.creativeId) counted.add(c.creativeId);
    const p = playsIn(c.start, c.end, Number(c.playsPerWeek) || 0);
    if (isRes(c.contact)) soldReserved += p; else soldOthers += p;
  }
  for (const cr of s.creatives || []) {
    const p = cr.portal;
    if (!p || p.kind !== 'political' || p.rejected || p.cancelled || counted.has(cr.id)) continue;
    // an unpaid card checkout holds its place for 1 hour only
    const pay = p.payment || {};
    if (pay.method === 'card' && pay.status !== 'paid' && Date.now() - Date.parse(p.at || 0) > 3600e3) continue;
    const q = playsIn(p.start, p.end, Number(p.playsPerWeek) || 0);
    if (isRes(p.email)) soldReserved += q; else soldOthers += q;
  }
  const freeOthers = Math.max(0, othersCap - soldOthers);
  return {
    weekStart, weekEnd, days, share: Math.round(share * 100), peakHours: peakH, offHours: offH,
    total: peak + off, peak, off, reserve: resOn ? { name: r.name, email: r.email, peak: reservedPeak, off: reservedOff, sold: soldReserved, free: Math.max(0, reservedPeak + reservedOff - soldReserved) } : null,
    othersCap, soldOthers, freeOthers, freePacks: Math.floor(freeOthers / (cfg.packPlays || 300)),
  };
}

export function mondayOf(date) { return S.addDays(date, 1 - S.weekday(date)); }

// Weeks (Mon-Sun) that touch the airing period(s).
export function polWeeks(state) {
  const s = withPol(state);
  const w = S.polWindows(s.settings);
  if (!w.length) return [];
  const first = mondayOf(w[0][0]);
  const last = w[w.length - 1][1];
  const out = [];
  for (let m = first; m <= last; m = S.addDays(m, 7)) {
    const cap = capacityFor(s, m);
    if (!cap.days) continue;
    let a = m, b = S.addDays(m, 6);
    while (!S.polInWindow(s.settings, a)) a = S.addDays(a, 1);
    while (!S.polInWindow(s.settings, b)) b = S.addDays(b, -1);
    out.push({ monday: m, from: a, to: b, days: cap.days, freePacks: cap.freePacks, freeOthers: cap.freeOthers, othersCap: cap.othersCap, reserve: cap.reserve });
  }
  return out;
}

// Public info for the political order page.
export async function politicalInfo({ email } = {}) {
  const s = await readState();
  const cfg = polCfg(s);
  const weeks = polWeeks(s);
  const reserved = !!(cfg.reserve.enabled && cfg.reserve.email && email && cfg.reserve.email === String(email).trim().toLowerCase());
  return {
    enabled: cfg.enabled, airFrom: cfg.airFrom, airTo: cfg.airTo, round2From: cfg.round2From, round2To: cfg.round2To,
    packPlays: cfg.packPlays, packPrice: cfg.packPrice, vatIncluded: cfg.vatIncluded, maxPacks: cfg.maxPacks,
    sharePct: cfg.sharePct, peaks: cfg.peaks, reserveOn: !!(cfg.reserve.enabled && cfg.reserve.email), reserved,
    weeks: weeks.map((w) => ({ monday: w.monday, from: w.from, to: w.to, days: w.days, freePacks: reserved && w.reserve ? Math.floor(w.reserve.free / cfg.packPlays) : w.freePacks })),
  };
}

// Price for an order: packs × price × weeks. Returns { net, gross, weeks }.
export function polPrice(cfg, packs, weeks) {
  const list = Math.round(packs * cfg.packPrice * weeks * 100) / 100;
  const net = cfg.vatIncluded ? Math.round(list / 1.21 * 100) / 100 : list;
  const gross = cfg.vatIncluded ? list : Math.round(list * 1.21 * 100) / 100;
  return { list, net, gross };
}

// Admin overview: settings, capacity per week, political orders, municipality.
export async function politicalAdmin() {
  const s = await readState();
  const cfg = polCfg(s);
  const muni = muniCfg(s);
  const weeks = polWeeks(s).map((w) => ({ ...w, ...capacityFor(s, w.monday) }));
  const orders = (s.creatives || []).filter((c) => c.portal && c.portal.kind === 'political').map((c) => {
    const camp = (s.campaigns || []).find((x) => x.creativeId === c.id && x.status !== 'archived');
    const p = c.portal;
    return { id: c.id, client: c.client, email: p.email, packs: p.packs, playsPerWeek: p.playsPerWeek, start: p.start, end: p.end, pay: (p.payment || {}).status, method: (p.payment || {}).method, gross: (p.payment || {}).grossEur, rejected: !!p.rejected, cancelled: !!p.cancelled, approved: !c.disabled, campaignId: camp ? camp.id : null, reserved: !!(cfg.reserve.enabled && cfg.reserve.email && cfg.reserve.email === String(p.email || '').toLowerCase()), transparency: p.political || null, at: p.at };
  });
  const munOrders = (s.creatives || []).filter((c) => c.portal && c.portal.kind === 'municipality').map((c) => ({ id: c.id, name: c.name, start: c.portal.start, end: c.portal.end, playsPerWeek: c.portal.playsPerWeek, approved: !c.disabled, rejected: !!c.portal.rejected, at: c.portal.at }));
  return { cfg, muni, weeks, orders, munOrders, offPeak: S.polOffPeak({ ...s.settings, political: cfg }) };
}
