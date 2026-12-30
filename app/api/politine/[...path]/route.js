// Politinė reklama (2027 m. savivaldybių rinkimai): public info + order.
// Equal conditions for every political advertiser: same price per pack, capacity shown per week.
// Every order waits for admin approval (Tvirtinimas) before it airs.
import Stripe from 'stripe';
import { json } from '../../../../lib/auth';
import { mutate, readState } from '../../../../lib/store';
import { notify } from '../../../../lib/notify';
import { sendEmail, internalNewOrderEmail } from '../../../../lib/email';
import { issueForCreative } from '../../../../lib/invoice';
import { polCfg, polWeeks, capacityFor, politicalInfo, polPrice } from '../../../../lib/political';
import { S } from '../../../../lib/sched';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const BLOB_RE = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/portal\//;
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const VAT_RE = /^[A-Z]{2}[0-9A-Z]{8,12}$/;
const ELECTION_DEFAULT = '2027 m. savivaldybių tarybų ir merų rinkimai';
const MONTHS = ['sausio', 'vasario', 'kovo', 'balandžio', 'gegužės', 'birželio', 'liepos', 'rugpjūčio', 'rugsėjo', 'spalio', 'lapkričio', 'gruodžio'];

function clean(v, n = 120) { return String(v == null ? '' : v).trim().slice(0, n); }
function tok() { return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function userErr(m, status = 400) { return Object.assign(new Error(m), { userError: true, status }); }
function eur(n) { return (Math.round(Number(n) * 100) / 100).toFixed(2).replace('.', ',') + ' €'; }
// "sausio 4–10 d." / "sausio 25 – vasario 7 d."
function ltRange(a, b) {
  const [, ma, da] = a.split('-').map(Number), [, mb, db] = b.split('-').map(Number);
  if (a === b) return `${MONTHS[ma - 1]} ${da} d.`;
  return ma === mb ? `${MONTHS[ma - 1]} ${da}–${db} d.` : `${MONTHS[ma - 1]} ${da} – ${MONTHS[mb - 1]} ${db} d.`;
}

// Stripe Checkout in our brand colours; branding_settings needs a newer API version, so fall back if refused.
async function brandedSession(stripe, params) {
  const base = { display_name: 'Magic Box', background_color: '#141210', button_color: '#E8592B', border_style: 'rounded', font_family: 'inter' };
  try { return await stripe.checkout.sessions.create({ ...params, branding_settings: { ...base, icon: { type: 'url', url: 'https://3dalytus.lt/apple-icon.png' } } }, { apiVersion: '2025-09-30.clover' }); }
  catch (e) { console.error('political branded checkout failed, falling back:', e && e.message); }
  return stripe.checkout.sessions.create(params);
}

// Normalise + validate the body. Returns a clean order or throws userErr.
function parseOrder(b, s) {
  const cfg = polCfg(s);
  if (!cfg.enabled) throw userErr('Politinės reklamos užsakymai šiuo metu nepriimami');

  const url = String(b.url || '');
  if (!BLOB_RE.test(url)) throw userErr('Įkelkite reklamos failą');
  const isImg = /\.(png|jpe?g)(\?|$)/i.test(url);
  const dur = Number(b.durationSec);
  if (!isImg && !(dur > 0)) throw userErr('Nepavyko nustatyti vaizdo trukmės. Įkelkite failą iš naujo.');
  if (!isImg && dur > 10.05) throw userErr('Vaizdo įrašas turi būti ne ilgesnis nei 10 s');
  if (b.marking !== true) throw userErr('Patvirtinkite, kad reklamoje matomas užrašas „Politinė reklama“ ir užsakovo pavadinimas');

  const packs = Math.round(Number(b.packs));
  if (!(packs >= 1 && packs <= cfg.maxPacks)) throw userErr(`Pasirinkite nuo 1 iki ${cfg.maxPacks} paketų`);

  // weeks: consecutive entries of polWeeks
  const all = polWeeks(s);
  const want = Array.isArray(b.weeks) ? [...new Set(b.weeks.map((x) => clean(x, 10)))].sort() : [];
  if (!want.length) throw userErr('Pasirinkite bent vieną savaitę');
  const idx = want.map((m) => all.findIndex((w) => w.monday === m));
  if (idx.some((i) => i < 0)) throw userErr('Pasirinkta savaitė nepatenka į transliacijos laikotarpį');
  for (let i = 1; i < idx.length; i++) if (idx[i] !== idx[i - 1] + 1) throw userErr('Pasirinkite iš eilės einančias savaites');
  const weeks = idx.map((i) => all[i]);

  const c = b.customer || {}, p = b.payerSame ? { ...(b.customer || {}), ...(b.payer || {}) } : (b.payer || {});
  const customer = { name: clean(c.name, 160), code: clean(c.code, 20).replace(/\s/g, ''), address: clean(c.address, 200) };
  if (customer.name.length < 2) throw userErr('Įrašykite užsakovo pavadinimą arba vardą ir pavardę');
  const custOrg = b.customerType !== 'person';
  if (custOrg && !customer.code) throw userErr('Įrašykite užsakovo kodą (partijos, komiteto ar įmonės)');
  if (customer.code && !/^\d{7,11}$/.test(customer.code)) throw userErr('Užsakovo kodas turi būti iš 7–11 skaitmenų');
  if (customer.address.length < 6) throw userErr('Įrašykite užsakovo adresą');
  const payer = b.payerSame
    ? { name: customer.name, code: customer.code, vat: clean(p.vat, 20).replace(/\s/g, '').toUpperCase(), address: customer.address, email: clean(p.email, 120).toLowerCase() }
    : { name: clean(p.name, 160), code: clean(p.code, 20).replace(/\s/g, ''), vat: clean(p.vat, 20).replace(/\s/g, '').toUpperCase(), address: clean(p.address, 200), email: clean(p.email, 120).toLowerCase() };
  if (payer.name.length < 2) throw userErr('Įrašykite mokėtojo pavadinimą');
  const payerOrg = b.payerSame ? custOrg : b.payerType !== 'person';
  if (payerOrg && !payer.code) throw userErr('Įrašykite mokėtojo kodą');
  if (payer.code && !/^\d{7,11}$/.test(payer.code)) throw userErr('Mokėtojo kodas turi būti iš 7–11 skaitmenų');
  if (!payerOrg) payer.person = true;
  if (payer.vat && !VAT_RE.test(payer.vat)) throw userErr('PVM mokėtojo kodas turi būti formato LT000000000');
  if (payer.address.length < 6) throw userErr('Įrašykite mokėtojo adresą');
  if (!EMAIL_RE.test(payer.email)) throw userErr('Įrašykite mokėtojo el. paštą – jam išsiųsime sąskaitą');

  const t = b.transparency || {};
  const election = clean(t.election, 160) || ELECTION_DEFAULT;
  const beneficiary = clean(t.beneficiary, 200);
  if (beneficiary.length < 2) throw userErr('Nurodykite, kieno naudai skleidžiama reklama (kandidatas ar sąrašas)');
  const fsrc = t.fundingSource === 'other' ? 'other' : 'campaign';
  const fother = clean(t.fundingOther, 200);
  if (fsrc === 'other' && fother.length < 3) throw userErr('Nurodykite finansavimo šaltinį');
  const funding = fsrc === 'campaign' ? 'Rinkimų kampanijos sąskaita' : `Kita: ${fother}`;
  const contact = { name: clean(t.contactName, 120), phone: clean(t.contactPhone, 40), email: clean(t.contactEmail, 120).toLowerCase() };
  if (contact.name.length < 2) throw userErr('Įrašykite kontaktinį asmenį');
  if (contact.phone.replace(/\D/g, '').length < 7) throw userErr('Įrašykite kontaktinio asmens telefoną');
  if (!EMAIL_RE.test(contact.email)) throw userErr('Įrašykite kontaktinio asmens el. paštą');

  const method = b.method === 'card' ? 'card' : 'invoice';

  // Reserve holder: the order is counted against the reserved share when either email matches.
  const r = cfg.reserve;
  const resEmail = r.enabled && r.email ? String(r.email).trim().toLowerCase() : '';
  const reserved = !!resEmail && (payer.email === resEmail || contact.email === resEmail);
  const email = reserved ? resEmail : payer.email;

  const start = weeks[0].from, end = weeks[weeks.length - 1].to;
  const st = { ...(s.settings || {}), political: cfg };
  let airDays = 0;
  for (let d = start; d <= end; d = S.addDays(d, 1)) if (S.polInWindow(st, d)) airDays++;
  const perWeek = packs * cfg.packPlays;
  const totalPlays = perWeek * weeks.length;
  const playsPerWeek = Math.ceil(totalPlays / Math.max(1, airDays) * 7);
  const price = polPrice(cfg, packs, weeks.length);

  return {
    cfg, url, isImg, dur, packs, weeks, start, end, airDays, perWeek, totalPlays, playsPerWeek, price, method, reserved, email,
    customer, payer, election, beneficiary, funding, contact,
    width: Number(b.width) || null, height: Number(b.height) || null, sizeBytes: Number(b.sizeBytes) || null,
    note: clean(b.note, 500),
    checks: Array.isArray(b.checks) ? b.checks.slice(0, 12).map((x) => ({ ok: !!(x && x.ok), t: clean(x && x.t, 120) })) : [],
  };
}

// Capacity per chosen week (checked again inside the write so two buyers can't oversell the same week).
function checkCapacity(s, o) {
  for (const w of o.weeks) {
    const cap = capacityFor(s, w.monday);
    const free = o.reserved && cap.reserve ? cap.reserve.free : cap.freeOthers;
    if (free < o.perWeek) {
      const left = Math.floor(free / o.cfg.packPlays);
      throw userErr(`Savaitę ${ltRange(w.from, w.to)} liko laisva tik ${left} paket${left === 1 ? 'as' : left > 1 && left < 10 ? 'ai' : 'ų'}. Sumažinkite paketų skaičių arba pasirinkite kitas savaites.`, 409);
    }
  }
}

export async function GET(req, { params }) {
  const { path = [] } = await params;
  const q = new URL(req.url).searchParams;
  if (path[0] === 'info') {
    try {
      const info = await politicalInfo({ email: q.get('email') || '' });
      return json({ ...info, cardEnabled: !!process.env.STRIPE_SECRET_KEY, election: ELECTION_DEFAULT });
    } catch (e) { return json({ error: 'Nepavyko įkelti duomenų' }, 500); }
  }
  return json({ error: 'not found' }, 404);
}

export async function POST(req, { params }) {
  const { path = [] } = await params;
  // Buyer left Stripe Checkout without paying: release the capacity held by that unpaid card order.
  if (path[0] === 'cancel') {
    let t = '';
    try { t = clean((await req.json()).t, 40); } catch (e) {}
    if (!/^[a-z0-9]{8,40}$/.test(t)) return json({ ok: false }, 400);
    try {
      const done = await mutate('klientas', `Politinis užsakymas neapmokėtas (atšaukta Stripe): ${t}`, (s) => {
        const cr = (s.creatives || []).find((c) => c.portal && c.portal.track === t && c.portal.kind === 'political');
        const pay = cr && cr.portal.payment;
        if (!cr || !cr.disabled || !pay || pay.method !== 'card' || pay.status !== 'pending') return false;
        cr.portal.cancelled = true; pay.status = 'canceled';
        return true;
      });
      return json({ ok: true, cancelled: !!done });
    } catch (e) { return json({ ok: false }, 500); }
  }
  if (path[0] !== 'order') return json({ error: 'not found' }, 404);
  let b = {};
  try { b = await req.json(); } catch (e) { return json({ error: 'Blogi duomenys' }, 400); }

  let o;
  try {
    const s0 = await readState(true);
    o = parseOrder(b, s0);
    checkCapacity(s0, o);
  } catch (e) {
    if (e && e.userError) return json({ error: e.message }, e.status || 400);
    console.error('political order validate', e);
    return json({ error: 'Klaida. Bandykite dar kartą.' }, 500);
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (o.method === 'card' && !key) return json({ error: 'Mokėjimas kortele šiuo metu neįjungtas. Pasirinkite apmokėjimą pavedimu.' }, 400);

  const { price, packs, weeks, start, end } = o;
  const datesTxt = ltRange(start, end);
  const weeklyEur = Math.round(price.gross / weeks.length * 100) / 100;
  const track = tok();
  const payment = {
    method: o.method, status: o.method === 'card' ? 'pending' : 'awaiting_invoice',
    netEur: price.net, grossEur: price.gross, totalEur: price.gross, weeklyEur, weeks: weeks.length,
    company: { name: o.payer.name, code: o.payer.code, vat: o.payer.vat, address: o.payer.address, email: o.payer.email, ...(o.payer.person ? { person: true } : {}) },
  };

  let id;
  try {
    const out = await mutate('klientas', `Politinės reklamos užsakymas: ${o.customer.name}`, (s) => {
      checkCapacity(s, o);
      const cid = 'crv_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      const at = new Date().toISOString();
      s.creatives.push({
        id: cid,
        name: `${o.customer.name} · Politinė reklama (laukia patvirtinimo)`,
        kind: o.isImg ? 'image' : 'video',
        url: o.url,
        durationSec: o.isImg ? 10 : Math.min(10, Math.round(o.dur * 100) / 100),
        width: o.width, height: o.height, sizeBytes: o.sizeBytes,
        isHouse: false, disabled: true,
        client: o.customer.name,
        portal: {
          kind: 'political', position: 'visas', tier: o.perWeek,
          packs, packPlays: o.cfg.packPlays, playsPerWeek: o.playsPerWeek, totalPlays: o.totalPlays,
          weeks: weeks.length, weekMondays: weeks.map((w) => w.monday), airDays: o.airDays,
          start, end, email: o.email, phone: o.contact.phone, note: o.note, checks: o.checks,
          at, track, rejected: false, reserved: o.reserved,
          political: {
            customer: o.customer, payer: o.payer, election: o.election, beneficiary: o.beneficiary,
            funding: o.funding, contact: o.contact, marking: true,
          },
          payment,
        },
        createdAt: at, createdBy: 'portalas',
      });
      return { id: cid };
    });
    id = out.id;
  } catch (e) {
    if (e && e.userError) return json({ error: e.message }, e.status || 400);
    console.error('political order save', e);
    return json({ error: 'Nepavyko išsaugoti užsakymo. Bandykite dar kartą.' }, 500);
  }

  const origin = new URL(req.url).origin;
  const summary = `${packs} × ${o.cfg.packPlays} parod./sav. · ${weeks.length} sav. · ${datesTxt}`;
  const team = async (payLabel) => {
    await notify(
      `🗳️ Politinė reklama (${payLabel})\nUžsakovas: ${o.customer.name}\nKieno naudai: ${o.beneficiary}\n${summary}\nSuma: ${eur(price.gross)} su PVM\nMokėtojas: ${o.payer.name} · ${o.payer.email}${o.reserved ? '\nRezervacija: taip' : ''}`,
      { kind: 'political_order', client: o.customer.name, start, end, email: o.email, id, pay: o.method, total: price.gross }
    );
    try {
      const im = internalNewOrderEmail({ client: `${o.customer.name} (politinė reklama)`, position: 'visas', tier: o.perWeek, start, end, email: o.email, phone: o.contact.phone, totalEur: price.gross, adminUrl: `${origin}/admin` });
      await sendEmail({ to: process.env.TEAM_EMAIL || 'info@3dalytus.lt', subject: `🗳️ Politinė reklama: ${o.customer.name} · Magic Box`, html: im.html, text: im.text });
    } catch (e) { /* best-effort */ }
  };

  if (o.method === 'invoice') {
    let invoiceUrl = null, number = null;
    try {
      const rec = await issueForCreative(id, price.net);
      invoiceUrl = rec.url || null; number = rec.number;
    } catch (e) { console.error('political invoice failed:', e && (e.stack || e.message)); }
    try {
      const html = `<p>Sveiki,</p>
<p>gavome jūsų politinės reklamos užsakymą Magic Box LED ekrane: <b>${esc(summary)}</b>.</p>
${number ? `<p>Prisegame išankstinę sąskaitą ${esc(number)} – ${esc(eur(price.gross))} su PVM. Apmokėkite pavedimu iš rinkimų kampanijos sąskaitos, mokėjimo paskirtyje nurodykite sąskaitos numerį.</p>` : '<p>Išankstinę sąskaitą atsiųsime atskiru laišku.</p>'}
<p>Prieš transliaciją reklamą peržiūrėsime ir patvirtinsime. Rodyti pradėsime ${esc(ltRange(start, start))}.</p>
<p>Klausimai – atsakykite į šį laišką.</p><p>Magic Box</p>`;
      const text = `Sveiki,\n\ngavome jūsų politinės reklamos užsakymą: ${summary}.\n${number ? `Išankstinė sąskaita ${number} – ${eur(price.gross)} su PVM: ${invoiceUrl}\n` : ''}Prieš transliaciją reklamą peržiūrėsime ir patvirtinsime.\n\nMagic Box`;
      await sendEmail({ to: o.payer.email, subject: 'Išankstinė sąskaita – politinė reklama Magic Box', html, text, attachments: invoiceUrl ? [{ filename: `${number}.pdf`, path: invoiceUrl }] : undefined });
      if (o.contact.email && o.contact.email !== o.payer.email) {
        await sendEmail({ to: o.contact.email, subject: 'Politinės reklamos užsakymas gautas – Magic Box', html, text });
      }
    } catch (e) { /* best-effort */ }
    await team(number ? `pavedimu, sąskaita ${number}` : 'pavedimu, sąskaita neišrašyta – išrašykite rankiniu būdu');
    return json({ ok: true, track, invoiceUrl, invoiceNumber: number, totalEur: price.gross, netEur: price.net });
  }

  // card
  try {
    const stripe = new Stripe(key);
    const sess = await brandedSession(stripe, {
      mode: 'payment', locale: 'lt', customer_email: o.payer.email || undefined,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'eur', unit_amount: Math.round(price.gross * 100),
          product_data: { name: `Politinė reklama · ${o.perWeek} parodymų/sav.`, description: `Magic Box · ${weeks.length} sav. · ${datesTxt} · užsakovas: ${o.customer.name}`.slice(0, 480) },
        },
      }],
      metadata: { track, orderId: id, political: '1', packs: String(packs), weeks: String(weeks.length) },
      success_url: `${origin}/portalas/politine?t=${track}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/portalas/politine?canceled=1&t=${track}`,
    });
    await team('kortele, laukia apmokėjimo');
    return json({ ok: true, track, checkoutUrl: sess.url, totalEur: price.gross });
  } catch (e) {
    console.error('political checkout', e);
    // drop the unpaid order so it doesn't hold capacity
    try { await mutate('sistema', `Politinis užsakymas atšauktas (mokėjimo klaida): ${id}`, (s) => { const cr = (s.creatives || []).find((c) => c.id === id); if (cr && cr.portal) cr.portal.cancelled = true; }); } catch (e2) {}
    return json({ error: 'Nepavyko sukurti mokėjimo. Bandykite dar kartą arba pasirinkite pavedimą.' }, 400);
  }
}
