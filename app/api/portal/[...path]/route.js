import { handleUpload } from '@vercel/blob/client';
import Stripe from 'stripe';
import { json, signEmail, verifyEmail } from '../../../../lib/auth';
import { mutate, readState } from '../../../../lib/store';
import { availability } from '../../../../lib/ops';
import { notify } from '../../../../lib/notify';
import { sendEmail, orderConfirmationEmail, internalNewOrderEmail, magicLinkEmail, noAccountEmail } from '../../../../lib/email';
import { issueForCreative, markPaid } from '../../../../lib/invoice';
import { accountByEmail, hasOrders } from '../../../../lib/portal';
import { appleReady, appleAuthUrl, appleEmail } from '../../../../lib/applesignin';
import { heroForOrder, renderHero, renderIdle } from '../../../../lib/heromap';
import { heroGifForOrder, videoFrame } from '../../../../lib/herogif';
import { SEED, TIERS, computePricing } from '../../../../lib/market';


// Stripe Checkout in our brand colours (dark page, orange button). branding_settings needs a newer
// Stripe API version, so it is tried per request and dropped if Stripe refuses it.
async function brandedSession(stripe, params) {
  const icon = { type: 'url', url: 'https://3dalytus.lt/apple-icon.png' };
  const base = { display_name: 'Magic Box', background_color: '#141210', button_color: '#E8592B', border_style: 'rounded', font_family: 'inter' };
  const branding = { ...base, icon };
  try { return await stripe.checkout.sessions.create({ ...params, branding_settings: branding }, { apiVersion: '2025-09-30.clover' }); }
  catch (e) { console.error('branded checkout (icon) failed:', e && e.message); }
  try { return await stripe.checkout.sessions.create({ ...params, branding_settings: base }, { apiVersion: '2025-09-30.clover' }); }
  catch (e) { console.error('branded checkout failed, falling back:', e && e.message); return stripe.checkout.sessions.create(params); }
}

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SIZES = { visas: [2160, 720], priekinis: [1440, 720], soninis: [720, 720] };
// Portal position -> scheduling package, so availability reuses the real loop logic.
const PKG = { visas: '3d', priekinis: 'standartas', soninis: 'standartas' };
// Plays tier → schedule package: one 10 s slot every loop ≈ 3 780 plays/week; every second loop ≈ 1 890.
const pkgForTier = (tier) => (Number(tier) >= 3600 ? 'standartas' : 'puse');

function clean(v, n = 120) { return String(v || '').trim().slice(0, n); }
function tok() { return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }

// --- server-side pricing: never trust the client's number ---
async function weeklyPrice(tier) {
  const s = await readState();
  let market = SEED, occupancy = null;
  if (s.market && Array.isArray(s.market.competitors) && s.market.competitors.length) market = s.market;
  if (typeof s.marketOccupancy === 'number') occupancy = s.marketOccupancy;
  const p = computePricing(market, occupancy);
  return (p.visas && p.visas[tier]) || null;
}
function weeksBetween(start, end) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return 1;
  const a = new Date(start + 'T00:00:00Z');
  const b = /^\d{4}-\d{2}-\d{2}$/.test(end) ? new Date(end + 'T00:00:00Z') : a;
  const days = Math.round((b - a) / 86400000) + 1;
  return Math.max(1, Math.ceil(days / 7));
}

// Build the order record and push it into state. Returns { id, track }.
async function createOrder(b, payment) {
  const url = String(b.url || '');
  const start = clean(b.start, 10), end = clean(b.end, 10) || start;
  const tier = TIERS.includes(Number(b.tier)) ? Number(b.tier) : null;
  const track = tok();
  const out = await mutate('klientas', `Klientas pateikė failą: ${clean(b.client)}`, (s) => {
    const id = 'crv_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
    const cr = {
      id,
      name: `${clean(b.client, 60)} · ${b.position} (laukia patvirtinimo)`,
      kind: /\.(png|jpe?g)(\?|$)/i.test(url) ? 'image' : 'video',
      url,
      durationSec: Number(b.durationSec) || 10,
      width: Number(b.width) || null,
      height: Number(b.height) || null,
      sizeBytes: Number(b.sizeBytes) || null,
      isHouse: false,
      disabled: true,
      client: clean(b.client),
      portal: {
        position: b.position,
        tier,
        email: clean(b.email),
        phone: clean(b.phone, 40),
        start, end,
        note: clean(b.note, 500),
        checks: Array.isArray(b.checks) ? b.checks.slice(0, 12).map((c) => ({ ok: !!c.ok, t: clean(c.t, 120) })) : [],
        at: new Date().toISOString(),
        track,
        rejected: false,
        payment
      },
      createdAt: new Date().toISOString(),
      createdBy: 'portalas'
    };
    s.creatives.push(cr);
    return { id };
  });
  return { id: out.id, track };
}

// Shared validation for submit + checkout.
async function validateOrder(b) {
  const url = String(b.url || '');
  if (!/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/portal\//.test(url)) return 'Failas neįkeltas';
  if (!SIZES[b.position]) return 'Pasirinkite poziciją';
  if (!clean(b.client) || !/^\S+@\S+\.\S+$/.test(clean(b.email))) return 'Įrašykite pirkėją ir el. paštą';
  const co = b.company || {};
  if (b.buyerType !== 'person' && !/^\d{7,9}$/.test(clean(co.code, 20).replace(/\s/g, ''))) return 'Įrašykite įmonės kodą (7–9 skaitmenys)';
  if (b.buyerType !== 'person' && clean(co.vat, 20) && !/^[A-Z]{2}[0-9A-Z]{8,12}$/.test(clean(co.vat, 20).replace(/\s/g, '').toUpperCase())) return 'PVM mokėtojo kodas turi būti formato LT000000000';
  if (b.buyerType !== 'person' && clean(co.address, 200).length < 6) return 'Įrašykite įmonės adresą';
  const start = clean(b.start, 10), end = clean(b.end, 10) || start;
  if (/^\d{4}-\d{2}-\d{2}$/.test(start) && end >= start) {
    try {
      const a = await availability({ package: 'standartas', playsPerWeek: Number(b.tier) || 1800, start, end });
      if (a.freeCount === 0) return 'Pasirinktos datos užimtos. Parašykite kitas datas arba susisiekite su mumis.';
    } catch (e) { /* if the check itself fails, don't block */ }
  }
  return null;
}

// Warm in-memory cache for Postit.lt address lookups — dedupes repeat queries to protect the free 100/day quota.
const addrCache = new Map();
// Warm in-memory cache for Kontoros.lt company lookups — dedupes repeats to protect the keyless 250/5min · 3000/day IP limit.
const coCache = new Map();

export async function GET(req, { params }) {
  const { path = [] } = await params;
  const q = new URL(req.url).searchParams;

  // Self-test of the confirmation email pipeline (timed). Key-gated, fixed recipient only.
  if (path[0] === 'selftest') {
    if (!process.env.SELFTEST_KEY || q.get('key') !== process.env.SELFTEST_KEY) return json({ error: 'not found' }, 404);
    if (q.get('mkpromo')) {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const code = String(q.get('mkpromo')).toUpperCase();
      const ex = await stripe.promotionCodes.list({ code, limit: 1 });
      if (ex.data.length) return json({ ok: true, code, existing: true, active: ex.data[0].active });
      const coupon = await stripe.coupons.create({ percent_off: 99.8, duration: 'once', name: 'Testas 99,8 %', max_redemptions: 10 });
      const pc = await stripe.promotionCodes.create({ coupon: coupon.id, code, max_redemptions: 10 });
      return json({ ok: true, code: pc.code, coupon: coupon.id });
    }
    if (q.get('pdf')) {
      try { const { htmlToPdf } = await import('../../../../lib/invoice'); const t0 = Date.now(); const b = await htmlToPdf('<h1>Test</h1>'); return json({ ok: true, bytes: b.length, ms: Date.now() - t0 }); }
      catch (e) { return json({ ok: false, err: String(e && e.stack || e).slice(0, 800) }); }
    }
    if (q.get('sf')) {
      // re-issue + email the VAT invoice for a paid portal order (by track)
      const track = q.get('sf'); const s0 = await readState(true);
      const cr = (s0.creatives || []).find((c) => c.portal && c.portal.track === track);
      if (!cr) return json({ ok: false, err: 'order not found' });
      const pay = cr.portal.payment || {};
      const net = pay.amount ? Math.round((pay.amount / 100 / 1.21) * 100) / 100 : undefined;
      try {
        const rec = await issueForCreative(cr.id, net); await markPaid(rec.number);
        const r = await sendEmail({ to: cr.portal.email, subject: `PVM sąskaita faktūra ${rec.number} – Magic Box`, html: `<p>Sveiki,</p><p>prisegame PVM sąskaitą faktūrą ${rec.number} už užsakymą Magic Box ekrane.</p><p>Magic Box</p>`, text: `PVM sąskaita faktūra ${rec.number}`, attachments: [{ filename: `${rec.number}.pdf`, path: rec.url }] });
        return json({ ok: true, number: rec.number, url: rec.url, mail: r });
      } catch (e) { return json({ ok: false, err: String(e && e.stack || e).slice(0, 800) }); }
    }
    if (q.get('orders')) {
      const s0 = await readState(true);
      return json((s0.creatives || []).filter((c) => c.portal).slice(-8).map((c) => ({ track: c.portal.track, email: c.portal.email, client: c.client, status: (c.portal.payment || {}).status, amount: (c.portal.payment || {}).amount, at: c.createdAt || c.portal.createdAt })));
    }
    if (q.get('status')) {
      const r = await fetch(`https://api.resend.com/emails/${encodeURIComponent(q.get('status'))}`, { headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}` } });
      return json(await r.json().catch(() => ({ http: r.status })));
    }
    const origin = new URL(req.url).origin, t0 = Date.now(), t = {};
    const adUrl = q.get('ad') || `${origin}/email/sample-ad.jpg`;
    const hero = (await heroGifForOrder({ adUrl, kind: 'image', track: 'selftest', origin })) || `${origin}/email/confirm-hero.gif`;
    t.gif_ms = Date.now() - t0;
    if (q.get('debug')) { try { const { renderHeroGif } = await import('../../../../lib/herogif'); const b = Buffer.from(await fetch(adUrl).then((r) => r.arrayBuffer())); await renderHeroGif(b, origin); t.render = 'ok'; } catch (e) { t.err = String(e && e.stack || e).slice(0, 600); } }
    const m = orderConfirmationEmail({ client: q.get('name') || 'Andrius', position: 'visas', tier: 1800, start: '2027-01-05', end: '2027-01-11', payment: { totalEur: 540 }, statusUrl: `${origin}/portalas`, paid: true, heroUrl: hero });
    const t1 = Date.now();
    t.mail = await sendEmail({ to: q.get('to') === 'gmail' ? 'macikanas@gmail.com' : 'andrius@candyshop.lt', subject: `Bandymas ${new Date().toLocaleTimeString('lt-LT', { timeZone: 'Europe/Vilnius', hour: '2-digit', minute: '2-digit' })} – ${m.subject}`, html: m.html, text: m.text });
    t.from = process.env.RESEND_FROM || 'default';
    t.send_ms = Date.now() - t1; t.total_ms = Date.now() - t0;
    return json({ ok: true, sentAt: new Date().toISOString(), hero, ...t });
  }

  // Sign in with Google: send the client to Google, come back with a verified email, log them in.
  if (path[0] === 'account' && path[1] === 'google') {
    const origin = new URL(req.url).origin;
    const back = (qs) => Response.redirect(`${origin}/portalas/paskyra${qs}`, 302);
    const cid = process.env.GOOGLE_CLIENT_ID, csec = process.env.GOOGLE_CLIENT_SECRET;
    if (!cid || !csec) return back('?err=google');
    const redirect = `${origin}/api/portal/account/google/callback`;
    if (path[2] !== 'callback') {
      const state = signEmail('g:' + Math.random().toString(36).slice(2), 1 / 96); // ~15 min
      const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      u.search = new URLSearchParams({ client_id: cid, redirect_uri: redirect, response_type: 'code', scope: 'openid email', state, prompt: 'select_account' }).toString();
      return Response.redirect(u.toString(), 302);
    }
    try {
      const st = verifyEmail(q.get('state') || '');
      if (!st || !st.startsWith('g:') || !q.get('code')) return back('?err=google');
      const tok = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code: q.get('code'), client_id: cid, client_secret: csec, redirect_uri: redirect, grant_type: 'authorization_code' }),
      }).then((r) => r.json());
      const info = tok.id_token ? JSON.parse(Buffer.from(tok.id_token.split('.')[1], 'base64url').toString()) : null;
      if (!info || !info.email || info.email_verified === false || info.aud !== cid) return back('?err=google');
      const email = String(info.email).toLowerCase();
      if (!(await hasOrders(email))) return back('?err=noorders');
      return back(`?token=${encodeURIComponent(signEmail(email))}`);
    } catch (e) { return back('?err=google'); }
  }

  // Sign in with Apple: start (GET). Apple posts the answer back to the POST handler below.
  if (path[0] === 'account' && path[1] === 'apple') {
    const origin = new URL(req.url).origin;
    if (!appleReady()) return Response.redirect(`${origin}/portalas/paskyra?err=apple`, 302);
    const state = signEmail('a:' + Math.random().toString(36).slice(2), 1 / 96);
    return Response.redirect(appleAuthUrl(`${origin}/api/portal/account/apple/callback`, state), 302);
  }

  if (path[0] === 'availability') {
    const pos = q.get('position') || 'visas';
    const start = q.get('start');
    const end = q.get('end') || start;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start || '')) return json({ error: 'Pasirinkite datas' }, 400);
    if (end < start) return json({ error: 'Pabaigos data ankstesnė už pradžią' }, 400);
    try {
      const a = await availability({ package: 'standartas', playsPerWeek: Number(q.get('tier')) || 1800, start, end });
      return json({ free: a.freeCount > 0, freeCount: a.freeCount, start, end, position: pos });
    } catch (e) {
      return json({ error: e.message || 'Klaida' }, 400);
    }
  }

  // Address suggestions via Postit.lt (server-side; key stays in env, never reaches the browser).
  // Degrades gracefully: no key / daily limit / error -> empty list, the field stays a normal text input.
  if (path[0] === 'address') {
    const key = process.env.POSTIT_API_KEY;
    const term = (q.get('q') || '').trim().slice(0, 120);
    const city = (q.get('city') || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!key) return json({ ok: false, reason: 'no_key', data: [] });
    if (term.length < 3) return json({ ok: true, data: [] });
    const cacheKey = term + '|' + city;
    const pterm = city ? term + ' ' + city : term;
    const hit = addrCache.get(cacheKey);
    if (hit && Date.now() - hit.t < 864e5) return json({ ok: true, cached: true, data: hit.data });
    try {
      const r = await fetch('https://api.postit.lt/v1.1/?limit=25&term=' + encodeURIComponent(pterm) + '&key=' + encodeURIComponent(key), { signal: AbortSignal.timeout(6000) });
      const j = await r.json().catch(() => null);
      if (!j || j.success !== true) {
        const c = j && j.message_code;
        return json({ ok: false, reason: c === 1002 ? 'limit' : (c === 1003 || c === 1004 ? 'no_key' : 'error'), data: [] });
      }
      let data = (j.data || []).map((d) => ({ address: d.address, street: d.street, number: d.number, city: d.city, post_code: d.post_code, municipality: d.municipality }));
      if (city) {
        const norm = (s) => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
        const inCity = data.filter((d) => { const dc = norm(d.city); return dc && (dc === city || dc.startsWith(city) || city.startsWith(dc) || dc.includes(city)); });
        if (inCity.length) data = inCity;
      }
      const seen = new Set();
      data = data.filter((d) => { const k = (d.street || '') + '|' + (d.city || '') + '|' + (d.post_code || ''); if (seen.has(k)) return false; seen.add(k); return true; });
      data = data.slice(0, 8);
      if (addrCache.size > 500) addrCache.clear();
      addrCache.set(cacheKey, { t: Date.now(), data });
      return json({ ok: true, data });
    } catch (e) {
      return json({ ok: false, reason: 'error', data: [] });
    }
  }

  // Company search via Kontoros.lt (server-side proxy; no key needed). Fills name / code / VAT on pick.
  // Degrades gracefully: over limit (429) / error -> empty list, the fields stay manual text inputs.
  if (path[0] === 'company') {
    const term = (q.get('q') || '').trim().slice(0, 120);
    if (term.length < 2) return json({ ok: true, data: [] });
    const hit = coCache.get(term);
    if (hit && Date.now() - hit.t < 6e5) return json({ ok: true, cached: true, data: hit.data });
    try {
      const r = await fetch('https://www.kontoros.lt/api/v1/companies/search?limit=8&active=1&q=' + encodeURIComponent(term), { signal: AbortSignal.timeout(6000), headers: { accept: 'application/json' } });
      if (r.status === 429) return json({ ok: false, reason: 'limit', data: [] });
      const j = await r.json().catch(() => null);
      if (!j || !Array.isArray(j.data)) return json({ ok: false, reason: 'error', data: [] });
      const data = j.data.map((d) => ({ name: d.display_name || d.name || '', code: String(d.code || ''), vat_code: d.vat_code || '' }));
      if (coCache.size > 500) coCache.clear();
      coCache.set(term, { t: Date.now(), data });
      return json({ ok: true, data });
    } catch (e) {
      return json({ ok: false, reason: 'error', data: [] });
    }
  }

  // After Stripe Checkout the buyer returns here; mark the order paid.
  if (path[0] === 'confirm') {
    const sid = q.get('session_id');
    if (!sid) return json({ error: 'Trūksta sesijos' }, 400);
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) return json({ error: 'Mokėjimas kortele neįjungtas' }, 400);
    try {
      const stripe = new Stripe(key);
      const sess = await stripe.checkout.sessions.retrieve(sid);
      const track = sess.metadata && sess.metadata.track;
      const paid = sess.payment_status === 'paid';
      let heroOut = null, accountOut = null;
      if (paid && track) {
        const info = await mutate('mokejimas', `Apmokėta kortele: ${track}`, (s) => {
          const cr = (s.creatives || []).find((c) => c.portal && c.portal.track === track);
          if (cr && cr.portal) {
            cr.portal.payment = { ...(cr.portal.payment || {}), method: 'card', status: 'paid', paidAt: new Date().toISOString(), amount: sess.amount_total, currency: sess.currency, listEur: (cr.portal.payment || {}).totalEur, totalEur: sess.amount_total != null ? sess.amount_total / 100 : (cr.portal.payment || {}).totalEur };
            if (!cr.portal.paidMailed) { cr.portal.paidMailed = true; return { mail: true, id: cr.id, adUrl: cr.url, kind: cr.kind, email: cr.portal.email, client: cr.client, position: cr.portal.position, tier: cr.portal.tier, start: cr.portal.start, end: cr.portal.end, payment: cr.portal.payment, amount: sess.amount_total }; }
          }
          return { mail: false, email: cr && cr.portal ? cr.portal.email : null };
        });
        if (info && info.email) accountOut = `/portalas/paskyra?token=${encodeURIComponent(signEmail(String(info.email).trim().toLowerCase()))}`;
        if (info && info.mail && info.email) {
          const origin = new URL(req.url).origin;
          // Auto-issue the VAT invoice (best-effort). Card amount is gross; net = gross / 1.21.
          let attachments, invoice;
          try {
            const net = info.amount ? Math.round((info.amount / 100 / 1.21) * 100) / 100 : undefined;
            const rec = await issueForCreative(info.id, net);
            await markPaid(rec.number);
            if (rec.url) { attachments = [{ filename: `${rec.number}.pdf`, path: rec.url }]; invoice = { number: rec.number, url: rec.url }; }
          } catch (e) { console.error('invoice issue failed:', e && (e.stack || e.message)); /* must not break payment */ }
          // Per-order hero: looping GIF (cars driving) with the client's own ad on the screen;
          // falls back to the still mapped photo, then to the default GIF.
          const ho = { adUrl: info.adUrl, kind: info.kind, track, origin };
          const hero = (await heroGifForOrder(ho)) || (await heroForOrder(ho)) || `${origin}/email/confirm-hero.gif`;
          heroOut = hero;
          const m = orderConfirmationEmail({ client: info.client, position: info.position, tier: info.tier, start: info.start, end: info.end, payment: info.payment, statusUrl: `${origin}/portalas/paskyra?token=${encodeURIComponent(signEmail(String(info.email).trim().toLowerCase()))}`, paid: true, heroUrl: hero, invoice });
          await sendEmail({ to: info.email, subject: m.subject, html: m.html, text: m.text, attachments });
        }
      }
      return json({ ok: true, paid, track: track || null, hero: heroOut, account: paid ? accountOut : null });
    } catch (e) {
      return json({ error: e.message || 'Klaida' }, 400);
    }
  }

  // Resume payment for an unpaid order (link from the "Laukiame apmokėjimo" email): fresh Stripe session, same amount.
  if (path[0] === 'pay') {
    const t = q.get('t'); const origin = new URL(req.url).origin;
    const s0 = await readState();
    const cr = (s0.creatives || []).find((c) => c.portal && c.portal.track === t);
    const pay = cr && cr.portal && cr.portal.payment;
    if (!cr || !pay) return Response.redirect(`${origin}/portalas`, 303);
    if (pay.status === 'paid' || !process.env.STRIPE_SECRET_KEY) return Response.redirect(`${origin}/portalas/busena?t=${encodeURIComponent(t)}`, 303);
    const p = cr.portal;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const sess = await brandedSession(stripe, {
      mode: 'payment', locale: 'lt', customer_email: p.email || undefined,
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: pay.fixedCents || Math.round(pay.totalEur * 100), product_data: { name: `Visas ekranas · ${p.tier} parodymų/sav.`, description: `Magic Box · ${pay.weeks} sav.${p.start ? ' · ' + p.start + (p.end && p.end !== p.start ? '–' + p.end : '') : ''}` } } }],
      metadata: { track: t, orderId: cr.id, tier: String(p.tier), weeks: String(pay.weeks) },
      success_url: `${origin}/portalas?t=${t}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/portalas/busena?t=${t}`
    });
    return Response.redirect(sess.url, 303);
  }

  // Discount code check for the payment summary. Fixed-price codes first, then Stripe promotion codes.
  if (path[0] === 'promo') {
    const c = String(q.get('c') || '').trim().toUpperCase().slice(0, 40);
    if (!c) return json({ ok: false });
    const FIXED = Object.fromEntries(String(process.env.PROMO_FIXED || 'OHOHO3D:100').split(',').map((x) => x.split(':')).filter((x) => x[0] && Number(x[1]) > 0).map(([k, v]) => [k.trim().toUpperCase(), Number(v)]));
    if (FIXED[c]) return json({ ok: true, code: c, fixedEur: FIXED[c] / 100 });
    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const pl = await stripe.promotionCodes.list({ code: c, active: true, limit: 1, expand: ['data.coupon'] });
      const pc = pl.data[0];
      if (pc && pc.coupon && pc.coupon.percent_off) return json({ ok: true, code: c, percent: pc.coupon.percent_off });
    } catch (e) {}
    return json({ ok: false });
  }

  // Order preview: an uploaded ad mapped onto the building photo (our blob storage only).
  if (path[0] === 'preview') {
    const u = q.get('u') || '';
    if (q.get('off') === '1' || !u) {
      try { const jpg = await renderIdle(new URL(req.url).origin); return new Response(jpg, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } }); }
      catch (e) { return json({ error: 'Nepavyko' }, 400); }
    }
    let host = ''; try { host = new URL(u).hostname; } catch (e) {}
    if (!/\.public\.blob\.vercel-storage\.com$/.test(host)) return json({ error: 'Netinkama nuoroda' }, 400);
    try {
      let ad = Buffer.from(await fetch(u).then((r) => r.arrayBuffer()));
      if (ad.slice(4, 8).toString() === 'ftyp' || /\.(mp4|mov|webm)(\?|$)/i.test(u)) ad = await videoFrame(ad);
      const jpg = await renderHero(ad, new URL(req.url).origin);
      return new Response(jpg, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
    } catch (e) { return json({ error: 'Nepavyko' }, 400); }
  }

  // Client account: their ad mapped onto the screen photo, rendered on demand (images only).
  if (path[0] === 'account' && path[1] === 'hero') {
    const email = verifyEmail(q.get('token'));
    if (!email) return json({ error: 'Nuoroda negalioja' }, 401);
    const s = await readState();
    const cr = (s.creatives || []).find((c) => c.id === q.get('id') && c.portal && String(c.portal.email || '').trim().toLowerCase() === email);
    if (!cr || !cr.url || cr.kind === 'video') return json({ error: 'Nerasta' }, 404);
    try {
      const ad = Buffer.from(await fetch(cr.url).then((r) => r.arrayBuffer()));
      const jpg = await renderHero(ad, new URL(req.url).origin);
      return new Response(jpg, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=3600' } });
    } catch (e) { return json({ error: 'Nepavyko' }, 400); }
  }

  // Client self-serve account: token from the magic link grants read access to that email's orders.
  if (path[0] === 'account') {
    const email = verifyEmail(q.get('token'));
    if (!email) return json({ error: 'Nuoroda negalioja arba pasibaigė. Prisijunkite iš naujo.' }, 401);
    try { return json(await accountByEmail(email)); }
    catch (e) { return json({ error: e.message || 'Klaida' }, 400); }
  }

  if (path[0] === 'status') {
    const t = q.get('t');
    if (!t) return json({ error: 'Trūksta kodo' }, 400);
    const s = await readState();
    const cr = (s.creatives || []).find((c) => c.portal && c.portal.track === t);
    if (!cr) return json({ error: 'Nerasta' }, 404);
    const p = cr.portal || {};
    let status = 'perziurima';
    if (p.rejected) status = 'atmesta';
    else if (!cr.disabled) status = 'patvirtinta';
    return json({
      status,
      client: cr.client || '',
      position: p.position || '', tier: p.tier || null,
      start: p.start || '', end: p.end || '',
      url: cr.url || '', kind: cr.kind || 'image',
      note: p.decisionNote || '',
      payment: p.payment || null,
      submittedAt: p.at || cr.createdAt || null,
      decidedAt: p.decidedAt || null
    });
  }

  return json({ error: 'not found' }, 404);
}

export async function POST(req, { params }) {
  const { path = [] } = await params;
  if (path[0] === 'account' && path[1] === 'apple' && path[2] === 'callback') {
    const origin = new URL(req.url).origin;
    const back = (qs) => Response.redirect(`${origin}/portalas/paskyra${qs}`, 303);
    try {
      const f = await req.formData();
      const st = verifyEmail(String(f.get('state') || ''));
      if (!appleReady() || !st || !st.startsWith('a:') || !f.get('code')) return back('?err=apple');
      const email = await appleEmail(String(f.get('code')), `${origin}/api/portal/account/apple/callback`);
      if (!email) return back('?err=apple');
      if (!(await hasOrders(email))) return back('?err=noorders');
      return back(`?token=${encodeURIComponent(signEmail(email))}`);
    } catch (e) { return back('?err=apple'); }
  }
  if (path[0] === 'upload') {
    const body = await req.json();
    try {
      const result = await handleUpload({
        body,
        request: req,
        onBeforeGenerateToken: async (pathname) => {
          if (!pathname.startsWith('portal/')) throw new Error('Netinkamas kelias');
          return {
            allowedContentTypes: ['video/mp4', 'image/jpeg', 'image/png'],
            maximumSizeInBytes: 100 * 1024 * 1024,
            addRandomSuffix: true
          };
        },
        onUploadCompleted: async () => {}
      });
      return json(result);
    } catch (e) {
      return json({ error: e.message }, 400);
    }
  }

  // Card path: create the order (pending), open a Stripe Checkout session.
  // (The invoice/bank path was removed — payment is card only.)
  if (path[0] === 'checkout') {
    let b = {};
    try { b = await req.json(); } catch (e) { return json({ error: 'Blogi duomenys' }, 400); }
    const err = await validateOrder(b);
    if (err) return json({ error: err }, err.includes('užimtos') ? 409 : 400);

    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) return json({ error: 'Mokėjimas kortele dar neįjungtas. Pasirinkite apmokėjimą pagal sąskaitą.' }, 400);

    const tier = TIERS.includes(Number(b.tier)) ? Number(b.tier) : null;
    if (!tier) return json({ error: 'Pasirinkite paketą' }, 400);
    const wp = await weeklyPrice(tier);
    if (!wp) return json({ error: 'Nepavyko apskaičiuoti kainos' }, 400);
    const start = clean(b.start, 10), end = clean(b.end, 10) || start;
    const weeks = weeksBetween(start, end);
    const netEur = Math.round(wp * weeks * 100) / 100;            // prices are be PVM (net)
    const totalEur = Math.round(netEur * 1.21 * 100) / 100;       // charged amount is gross (incl. 21% VAT)

    const co = b.company || {};
    const company = b.buyerType === 'person' ? { name: clean(co.name || b.client), email: clean(co.email || b.email), person: true } : { name: clean(co.name || b.client), code: clean(co.code, 20).replace(/\s/g, ''), vat: clean(co.vat, 20).replace(/\s/g, '').toUpperCase(), address: clean(co.address, 200), email: clean(co.email || b.email) };
    // Fixed-price codes we hand to clients (e.g. OHOHO3D → 1 € total). Env PROMO_FIXED="CODE:cents,CODE2:cents".
    const FIXED = Object.fromEntries(String(process.env.PROMO_FIXED || 'OHOHO3D:100').split(',').map((x) => x.split(':')).filter((x) => x[0] && Number(x[1]) > 0).map(([k, v]) => [k.trim().toUpperCase(), Number(v)]));
    const promoCode = b.promo ? String(b.promo).trim().toUpperCase().slice(0, 40) : '';
    const fixedCents = FIXED[promoCode] || null;
    const payment = { method: 'card', status: 'pending', weeklyEur: wp, weeks, netEur, totalEur, company, ...(fixedCents ? { promoCode, fixedCents } : {}) };
    const { id, track } = await createOrder(b, payment);

    const origin = new URL(req.url).origin;
    try {
      const stripe = new Stripe(key);
      let promo = null;
      if (b.promo && !fixedCents) {
        const want = String(b.promo).trim().slice(0, 40);
        for (const c of [want, want.toUpperCase()]) {
          try { const pl = await stripe.promotionCodes.list({ code: c, active: true, limit: 1 }); if (pl.data.length) { promo = pl.data[0].id; break; } } catch (e) {}
        }
      }
      const sess = await brandedSession(stripe, {
        mode: 'payment',
        locale: 'lt',
        customer_email: clean(b.email) || undefined,
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: fixedCents || Math.round(totalEur * 100),
            product_data: {
              name: `Visas ekranas · ${tier} parodymų/sav.`,
              description: `Magic Box · ${weeks} sav.${start ? ' · ' + start + (end && end !== start ? '–' + end : '') : ''}${fixedCents ? ' · kodas ' + promoCode : ''}`
            }
          }
        }],
        ...(fixedCents ? {} : promo ? { discounts: [{ promotion_code: promo }] } : { allow_promotion_codes: true }),
        metadata: { track, orderId: id, tier: String(tier), weeks: String(weeks), ...(fixedCents ? { promo: promoCode } : {}) },
        success_url: `${origin}/portalas?t=${track}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/portalas?canceled=1`
      });
      await notify(
        `🟠 Naujas užsakymas (kortelė, laukia apmokėjimo)\nĮmonė: ${clean(b.client)}\nPozicija: ${b.position} · ${tier} parod. · ${weeks} sav.\nSuma: ${totalEur} € su PVM (be PVM ${netEur} €)\nEl. paštas: ${clean(b.email)}`,
        { kind: 'portal_submission', client: clean(b.client), position: b.position, start, end, email: clean(b.email), id, pay: 'card', total: totalEur }
      );
      // Internal new-order notice by email (best-effort) to the team.
      try {
        const team = process.env.TEAM_EMAIL || 'info@3dalytus.lt';
        const im = internalNewOrderEmail({ client: clean(b.client), position: b.position, tier, start, end, email: clean(b.email), phone: clean(b.phone, 40), totalEur, adminUrl: `${origin}/admin` });
        await sendEmail({ to: team, subject: im.subject, html: im.html, text: im.text });
      } catch (e) { /* internal notice failure must not break checkout */ }
      return json({ ok: true, id, checkoutUrl: sess.url, totalEur, weeks, weeklyEur: wp });
    } catch (e) {
      return json({ error: e.message || 'Nepavyko sukurti mokėjimo' }, 400);
    }
  }

  // Client account login: always the same neutral answer, so nobody can probe which emails ordered.
  if (path[0] === 'account' && path[1] === 'login') {
    let b = {};
    try { b = await req.json(); } catch (e) { return json({ error: 'Blogi duomenys' }, 400); }
    const email = clean(b.email).toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Įrašykite el. paštą' }, 400);
    try {
      if (await hasOrders(email)) {
        const acc = await accountByEmail(email);
        const origin = new URL(req.url).origin;
        const m = magicLinkEmail({ client: acc.client, loginUrl: `${origin}/portalas/paskyra?token=${signEmail(email)}` });
        await sendEmail({ to: email, subject: m.subject, html: m.html, text: m.text });
      } else {
        // Same neutral screen either way; the email itself tells them there is no account yet.
        const origin = new URL(req.url).origin;
        const m = noAccountEmail({ orderUrl: `${origin}/portalas` });
        await sendEmail({ to: email, subject: m.subject, html: m.html, text: m.text });
      }
    } catch (e) { /* stay neutral */ }
    return json({ ok: true, message: 'Patikrinkite paštą – laiškas jau keliauja į jūsų pašto dėžutę.' });
  }

  // Client replaces the file of one of their orders. It goes back to review before it plays.
  if (path[0] === 'account' && path[1] === 'change-file') {
    let b = {};
    try { b = await req.json(); } catch (e) { return json({ error: 'Blogi duomenys' }, 400); }
    const email = verifyEmail(b.token);
    if (!email) return json({ error: 'Nuoroda negalioja arba pasibaigė. Prisijunkite iš naujo.' }, 401);
    const url = String(b.url || '');
    if (!/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/portal\//.test(url)) return json({ error: 'Failas neįkeltas' }, 400);
    const res = await mutate('klientas', `Klientas pakeitė failą: ${clean(b.id, 40)}`, (s) => {
      const cr = (s.creatives || []).find((c) => c.id === b.id && c.portal && String(c.portal.email || '').trim().toLowerCase() === email);
      if (!cr) return { error: 'Užsakymas nerastas' };
      const [w, h] = SIZES[cr.portal.position] || SIZES.visas;
      if (Number(b.width) && Number(b.height) && (Number(b.width) !== w || Number(b.height) !== h)) return { error: `Reikia ${w} × ${h} px` };
      cr.portal.history = [...(cr.portal.history || []), { url: cr.url, kind: cr.kind, at: new Date().toISOString() }].slice(-10);
      cr.url = url;
      cr.kind = /\.(png|jpe?g)(\?|$)/i.test(url) ? 'image' : 'video';
      cr.width = Number(b.width) || cr.width; cr.height = Number(b.height) || cr.height;
      cr.sizeBytes = Number(b.sizeBytes) || null;
      cr.durationSec = Number(b.durationSec) || cr.durationSec || 10;
      cr.disabled = true;
      cr.name = `${cr.client || 'Klientas'} · ${cr.portal.position} (naujas failas, laukia patvirtinimo)`;
      cr.portal.rejected = false;
      cr.portal.decisionNote = '';
      cr.portal.fileChangedAt = new Date().toISOString();
      return { ok: true, client: cr.client, position: cr.portal.position, start: cr.portal.start, end: cr.portal.end, id: cr.id };
    });
    if (res.error) return json({ error: res.error }, 400);
    const origin = new URL(req.url).origin;
    try {
      await notify(`🔁 Klientas pakeitė failą\nĮmonė: ${res.client}\nEl. paštas: ${email}\nReikia patvirtinti: ${origin}/admin`, { kind: 'portal_file_change', id: res.id, email });
    } catch (e) {}
    try {
      const team = process.env.TEAM_EMAIL || 'info@3dalytus.lt';
      await sendEmail({ to: team, subject: `Naujas failas patvirtinimui – ${res.client}`,
        html: `<p>${res.client} (${email}) įkėlė naują failą.</p><p><a href="${url}">Peržiūrėti failą</a> · <a href="${origin}/admin">Patvirtinti admin</a></p>`,
        text: `${res.client} (${email}) įkėlė naują failą: ${url}\nPatvirtinti: ${origin}/admin` });
    } catch (e) {}
    return json({ ok: true });
  }

  return json({ error: 'not found' }, 404);
}
