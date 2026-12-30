// Savivaldybės nemokama informacija ekrane: atskira nuoroda (/portalas/savivaldybe?k=…) su iš anksto
// įvestais rekvizitais, be apmokėjimo. Pateiktas turinys laukia administratoriaus patvirtinimo
// (creative.disabled = true), kampanija sukuriama tik patvirtinus (admin → creatives/:id).
import { json, signEmail } from '../../../../lib/auth';
import { mutate, readState } from '../../../../lib/store';
import { muniCfg } from '../../../../lib/political';
import { S } from '../../../../lib/sched';
import { notify } from '../../../../lib/notify';
import { sendEmail, internalNewOrderEmail } from '../../../../lib/email';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const FILE_RE = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/portal\//;
const isDate = (x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || ''));
function clean(v, n = 120) { return String(v == null ? '' : v).trim().slice(0, n); }
function tok() { return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }
function mondayOf(d) { return S.addDays(d, 1 - S.weekday(d)); }
function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }

function keyOk(cfg, k) {
  return !!(cfg.enabled && cfg.key && typeof k === 'string' && k === cfg.key);
}

// Plays of one booking that fall into the week starting on `monday` (pro rata by days).
function playsInWeek(start, end, ppw, monday) {
  const sun = S.addDays(monday, 6);
  const a = start > monday ? start : monday;
  const b = end < sun ? end : sun;
  if (b < a) return 0;
  return Math.round((Number(ppw) || 0) * (daysBetween(a, b) + 1) / 7);
}

// Everything the municipality already has booked: approved campaigns (not archived) and
// submissions still waiting for approval (not rejected / cancelled).
function muniBookings(s) {
  const out = [];
  const seen = new Set();
  const crById = new Map((s.creatives || []).map((c) => [c.id, c]));
  for (const c of s.campaigns || []) {
    const cr = c.creativeId ? crById.get(c.creativeId) : null;
    const isMuni = (cr && cr.portal && cr.portal.kind === 'municipality')
      || /^Savivaldybės informacija/.test(String(c.notes || ''))
      || /^Savivaldybė ·/.test(String(c.name || ''));
    if (!isMuni) continue;
    if (c.creativeId) seen.add(c.creativeId);
    if (c.status === 'archived') continue;
    out.push({ start: c.start, end: c.end || c.start, ppw: Number(c.playsPerWeek) || 0 });
  }
  for (const cr of s.creatives || []) {
    const p = cr.portal;
    if (!p || p.kind !== 'municipality' || p.rejected || p.cancelled || seen.has(cr.id)) continue;
    if (!isDate(p.start)) continue;
    out.push({ start: p.start, end: p.end || p.start, ppw: Number(p.playsPerWeek) || 0 });
  }
  return out;
}
function usedInWeek(bookings, monday) {
  let n = 0;
  for (const b of bookings) n += playsInWeek(b.start, b.end, b.ppw, monday);
  return n;
}

// hours: null (all day) or [[from,to]] in fractional hours (7.5 = 07:30), inside opening hours.
function parseHours(h, st) {
  if (h == null || h === '' || (Array.isArray(h) && !h.length)) return { hours: null };
  if (!Array.isArray(h)) return { error: 'Netinkamos valandos' };
  const o = st.openHour != null ? st.openHour : 6;
  const c = st.closeHour != null ? st.closeHour : 24;
  const out = [];
  for (const r of h.slice(0, 4)) {
    if (!Array.isArray(r)) return { error: 'Netinkamos valandos' };
    const a = Math.round(Number(r[0]) * 60) / 60, b = Math.round(Number(r[1]) * 60) / 60;
    if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) return { error: 'Pabaigos laikas turi būti vėlesnis už pradžią' };
    if (a < o || b > c) return { error: `Ekranas veikia ${String(o).padStart(2, '0')}:00–${String(c).padStart(2, '0')}:00` };
    out.push([a, b]);
  }
  return { hours: out.length ? out : null };
}

export async function GET(req, { params }) {
  const { path = [] } = await params;
  const q = new URL(req.url).searchParams;
  if (path[0] === 'info') {
    const s = await readState();
    const cfg = muniCfg(s);
    if (!keyOk(cfg, q.get('k'))) return json({ error: 'Nuoroda negalioja' }, 403);
    const today = S.lt().date;
    const bookings = muniBookings(s);
    const used = [];
    const last = S.addDays(today, 100);
    for (let m = mondayOf(today); m <= last; m = S.addDays(m, 7)) used.push({ monday: m, plays: usedInWeek(bookings, m) });
    const st = s.settings || {};
    return json({
      company: cfg.company, contact: cfg.contact, weeklyLimit: Number(cfg.weeklyLimit) || 0, used, today,
      openHour: st.openHour != null ? st.openHour : 6, closeHour: st.closeHour != null ? st.closeHour : 24, maxDays: 93,
    });
  }
  return json({ error: 'not found' }, 404);
}

export async function POST(req, { params }) {
  const { path = [] } = await params;
  if (path[0] !== 'order') return json({ error: 'not found' }, 404);
  let b = {};
  try { b = await req.json(); } catch (e) { return json({ error: 'Blogi duomenys' }, 400); }

  const s0 = await readState(true);
  const cfg = muniCfg(s0);
  if (!keyOk(cfg, b.k)) return json({ error: 'Nuoroda negalioja' }, 403);
  if (b.nonPolitical !== true) return json({ error: 'Patvirtinkite, kad tai nepolitinė informacija' }, 400);

  const url = String(b.url || '');
  if (!FILE_RE.test(url)) return json({ error: 'Failas neįkeltas' }, 400);
  const title = clean(b.title, 100);
  if (!title) return json({ error: 'Įrašykite pavadinimą' }, 400);
  const email = clean(b.email, 120).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Įrašykite el. paštą' }, 400);

  const today = S.lt().date;
  const start = clean(b.start, 10), end = clean(b.end, 10) || start;
  if (!isDate(start) || !isDate(end)) return json({ error: 'Pasirinkite datas' }, 400);
  if (start < today) return json({ error: 'Pradžios data negali būti praeityje' }, 400);
  if (end < start) return json({ error: 'Pabaigos data ankstesnė už pradžią' }, 400);
  if (daysBetween(start, end) + 1 > 93) return json({ error: 'Ilgiausias laikotarpis – 93 dienos' }, 400);

  const st = s0.settings || {};
  const hp = parseHours(b.hours, st);
  if (hp.error) return json({ error: hp.error }, 400);
  const hours = hp.hours;

  const limit = Number(cfg.weeklyLimit) || 0;
  const ppw = Math.round(Number(b.playsPerWeek));
  if (!Number.isFinite(ppw) || ppw < 1) return json({ error: 'Pasirinkite parodymų skaičių' }, 400);
  if (ppw > limit) return json({ error: `Savaitės limitas – ${limit} parodymų` }, 400);

  // weekly municipality limit, for every week the booking touches
  const bookings = muniBookings(s0);
  for (let m = mondayOf(start); m <= end; m = S.addDays(m, 7)) {
    const used = usedInWeek(bookings, m);
    const add = playsInWeek(start, end, ppw, m);
    if (used + add > limit) {
      const left = Math.max(0, limit - used);
      return json({ error: `Savaitę nuo ${m} liko ${left} iš ${limit} parodymų. Sumažinkite parodymų skaičių arba pasirinkite kitas datas.`, week: m, left }, 409);
    }
  }

  // screen capacity (paid ads first; during the election period only the non-political share)
  try {
    const opts = S.freeOptions(s0, 'standartas', start, end, { playsPerWeek: ppw, hours });
    if (!opts.length) return json({ error: 'Pasirinktomis datomis ekranas užimtas. Pasirinkite kitas datas arba mažiau parodymų.' }, 409);
  } catch (e) { /* if the check itself fails, don't block — admin approves anyway */ }

  const client = clean(cfg.company.name) || 'Savivaldybė';
  const contactName = clean(b.contactName, 80);
  const phone = clean(b.phone, 40);
  const note = clean(b.note, 500);
  const kind = b.kind === 'image' || b.kind === 'video' ? b.kind : (/\.(png|jpe?g)(\?|$)/i.test(url) ? 'image' : 'video');
  const track = tok();
  const at = new Date().toISOString();

  let id;
  try {
    const out = await mutate('savivaldybe', `Savivaldybė pateikė informaciją: ${title}`, (s) => {
      // re-check the weekly limit against the fresh state inside the write
      const c2 = muniCfg(s);
      const bk = muniBookings(s);
      for (let m = mondayOf(start); m <= end; m = S.addDays(m, 7)) {
        if (usedInWeek(bk, m) + playsInWeek(start, end, ppw, m) > (Number(c2.weeklyLimit) || 0)) {
          throw Object.assign(new Error('Savaitės parodymų limitas jau išnaudotas. Pasirinkite kitas datas.'), { userError: true, status: 409 });
        }
      }
      const cid = 'crv_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      s.creatives.push({
        id: cid,
        name: `${client} · ${title} (laukia patvirtinimo)`,
        kind,
        url,
        durationSec: Math.max(1, Math.min(120, Number(b.durationSec) || 10)),
        width: Number(b.width) || null,
        height: Number(b.height) || null,
        sizeBytes: Number(b.sizeBytes) || null,
        isHouse: false,
        disabled: true,
        client,
        portal: {
          kind: 'municipality', position: 'visas', tier: ppw, playsPerWeek: ppw, title, hours,
          start, end, email, phone, contactName, note, at, track, rejected: false, nonPolitical: true,
          payment: { method: 'free', status: 'free', totalEur: 0, company: c2.company },
        },
        createdAt: at,
        createdBy: 'portalas',
      });
      return { id: cid };
    });
    id = out.id;
  } catch (e) {
    return json({ error: e.message || 'Nepavyko pateikti' }, e.status || (e.userError ? 400 : 500));
  }

  const origin = new URL(req.url).origin;
  const hoursTxt = hours ? hours.map((r) => fmtH(r[0]) + '–' + fmtH(r[1])).join(', ') : 'visą dieną';
  try {
    await notify(
      `🟢 Savivaldybės informacija laukia patvirtinimo\n${title}\n${start}${end !== start ? '–' + end : ''} · ${ppw} parod./sav. · ${hoursTxt}\nKontaktas: ${contactName || '—'} · ${email}${phone ? ' · ' + phone : ''}`,
      { kind: 'municipality_submission', client, title, start, end, email, id, playsPerWeek: ppw }
    );
  } catch (e) { /* best-effort */ }
  try {
    const team = process.env.TEAM_EMAIL || 'info@3dalytus.lt';
    const im = internalNewOrderEmail({ client: `${client} · ${title}`, position: 'visas', tier: ppw, start, end, email, phone, totalEur: 0, adminUrl: `${origin}/admin` });
    await sendEmail({ to: team, subject: `🟢 Savivaldybės informacija laukia patvirtinimo: ${title} · Magic Box`, html: im.html, text: im.text });
  } catch (e) { /* best-effort */ }

  return json({ ok: true, id, track, account: `/portalas/paskyra?token=${encodeURIComponent(signEmail(email))}` });
}

function fmtH(h) {
  const m = Math.round(h * 60);
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
