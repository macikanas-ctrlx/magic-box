// Invoice generation for Magic Box (UAB Gangas).
// - Builds a styled HTML invoice (same visual language as the confirmation email)
// - Renders it to PDF (headless Chromium on Vercel via @sparticuz/chromium; local Chrome in dev)
// - Allocates gap-free sequential numbers from the Blob state (series ALY-YYYY-NNN)
// - Supports credit notes (kreditinė PVM sąskaita faktūra, series ALY-K-YYYY-NNN)
// Seller requisites are config, overridable via env. IBAN is printed on every invoice (not a secret).
import { put } from '@vercel/blob';
import { mutate, readState } from './store';
import * as db from './db';

export const VAT_RATE = 0.21;

export const SELLER = {
  name: process.env.GANGAS_NAME || 'UAB „Gangas"',
  code: process.env.GANGAS_CODE || '301869599',
  vat: process.env.GANGAS_VAT || 'LT100006481916',
  address: process.env.GANGAS_ADDRESS || 'Gardino g. 6A, LT-62154 Alytus',
  bank: process.env.GANGAS_BANK || 'Swedbank, AB',
  iban: process.env.GANGAS_IBAN || 'LT76 7300 0101 3444 9903',
};

const POS = { visas: 'Visas ekranas', priekinis: 'Priekinė pusė', soninis: 'Šoninė pusė' };

// ---- money / formatting ----
export function eur(n) {
  const v = (Math.round(Number(n) * 100) / 100).toFixed(2).replace('.', ',');
  return v + ' €';
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function today() { return new Date().toISOString().slice(0, 10); }

// ---- number allocation (gap-free, per year, persisted in Blob state) ----
// state.invoiceSeq = { "2026": 7 }, state.creditSeq = { "2026": 2 }
export async function allocateNumber(kind /* 'invoice' | 'credit' */) {
  const prefix = kind === 'credit' ? 'ALY-K' : 'ALY';
  if (db.dbEnabled()) { await db.ensureSchema(); return db.nextNumber(prefix); }
  const year = new Date().getFullYear();
  const field = kind === 'credit' ? 'creditSeq' : 'invoiceSeq';
  const n = await mutate('sistema', `Sąskaitos numeris (${kind})`, (s) => {
    s[field] = s[field] || {};
    s[field][year] = (s[field][year] || 0) + 1;
    return s[field][year];
  });
  return `${prefix}-${year}-${String(n).padStart(3, '0')}`;
}

// ---- line items from an order (campaign) ----
export function linesFromOrder(order, settings) {
  const pos = POS[order.position] || POS[order.pos] || order.position || 'Visas ekranas';
  const dates = order.start ? (order.start + (order.end && order.end !== order.start ? '–' + order.end : '')) : '';
  const tier = order.tier || order.package || '';
  const net = Number(order.priceEur != null ? order.priceEur : (order.payment && order.payment.totalEur) || 0);
  const bits = [pos, tier && ('' + tier), dates].filter(Boolean).join(' · ');
  if (order.kind === 'political') {
    const pol = order.political || {};
    const cust = (pol.customer && pol.customer.name) || order.client || '';
    const packs = Number(order.packs) || 1, packPlays = Number(order.packPlays) || 300;
    const wk = Number(order.weeks) || (order.payment && Number(order.payment.weeks)) || 1;
    const sub = [`${packs} × ${packPlays} parodymų/sav.`, `${wk} sav.`, dates, cust && `užsakovas: ${cust}`].filter(Boolean).join(' · ');
    return [{ title: 'Politinė reklama Magic Box LED ekrane', sub, qty: 1, price: net, sum: net }];
  }
  return [{
    title: 'Reklamos transliacija Magic Box LED ekrane',
    sub: bits,
    qty: 1,
    price: net,
    sum: net,
  }];
}

// ---- totals ----
export function totals(lines, { credit = false } = {}) {
  let net = lines.reduce((a, l) => a + Number(l.sum), 0);
  if (credit) net = -Math.abs(net);
  const vat = Math.round(net * VAT_RATE * 100) / 100;
  const gross = Math.round((net + vat) * 100) / 100;
  return { net, vat, gross };
}

// ---- HTML template (shared by invoice + credit note) ----
export function invoiceHtml(d) {
  // d: { number, date, credit, origNumber, seller, buyer, lines, net, vat, gross, dueDays }
  const credit = !!d.credit;
  const title = credit ? 'Kreditinė PVM sąskaita faktūra' : 'PVM sąskaita faktūra';
  const rows = d.lines.map((l) => `
        <tr>
          <td class="desc">${esc(l.title)}${l.sub ? `<small>${esc(l.sub)}</small>` : ''}</td>
          <td class="r">${l.qty}</td>
          <td class="r">${eur(credit ? -Math.abs(l.price) : l.price)}</td>
          <td class="r">${eur(credit ? -Math.abs(l.sum) : l.sum)}</td>
        </tr>`).join('');
  const b = d.buyer || {};
  const s = d.seller || SELLER;
  const payBlock = credit
    ? `<div class="pay"><b>Kreditinė sąskaita</b> dokumentui ${esc(d.origNumber || '')}.<br>Suma grąžinama / įskaitoma pagal susitarimą.</div>`
    : d.paidCard ? `<div class="pay"><b>Apmokėta</b> banko kortele ${esc(d.paidCard)}. Papildomai mokėti nereikia.</div>`
    : `<div class="pay">
      <b>Apmokėjimas:</b> pagal šią sąskaitą, per ${d.dueDays || 7} d.<br>
      <b>Gavėjas:</b> ${esc(s.name)} · <b>${esc(s.bank)}</b> ${esc(s.iban)}<br>
      <b>Mokėjimo paskirtis:</b> Sąskaita ${esc(d.number)}
    </div>`;
  return `<!DOCTYPE html><html lang="lt"><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}
  html,body{margin:0;padding:0;background:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827}
  .page{width:210mm;min-height:297mm;margin:0 auto;position:relative}
  .bar{height:6px;background:#F97316}
  .pad{padding:20mm 18mm}
  .top{display:flex;justify-content:space-between;align-items:flex-start}
  .brand{font-size:17px;font-weight:800;letter-spacing:.3px}
  .brand .dot{display:inline-block;width:9px;height:9px;background:#F97316;border-radius:2px;margin:0 2px 1px 3px;vertical-align:middle}
  .doctype{text-align:right}
  .doctype h1{margin:0;font-size:15px;font-weight:700;letter-spacing:.4px;text-transform:uppercase}
  .doctype .no{margin-top:6px;font-size:22px;font-weight:800;color:#F97316}
  .doctype .date{margin-top:4px;font-size:13px;color:#6B7280}
  .parties{display:flex;gap:28px;margin-top:28px}
  .party{flex:1}
  .party .lbl{font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:#9CA3AF;margin-bottom:7px}
  .party .nm{font-size:15px;font-weight:700;margin-bottom:3px}
  .party .ln{font-size:13px;color:#374151;line-height:1.55}
  table.items{width:100%;border-collapse:collapse;margin-top:30px;font-size:13px}
  table.items th{text-align:left;font-size:11px;letter-spacing:.5px;text-transform:uppercase;color:#9CA3AF;font-weight:600;padding:0 0 9px;border-bottom:2px solid #F3F4F6}
  table.items th.r,table.items td.r{text-align:right}
  table.items td{padding:13px 0;border-bottom:1px solid #F3F4F6;color:#374151;vertical-align:top}
  table.items td.desc{color:#111827;font-weight:600}
  table.items td.desc small{display:block;color:#6B7280;font-weight:400;font-size:12px;margin-top:3px}
  .totals{margin-top:18px;display:flex;justify-content:flex-end}
  .totals table{font-size:13px;min-width:260px}
  .totals td{padding:6px 0;color:#6B7280}
  .totals td.r{text-align:right;color:#111827;font-weight:600}
  .totals tr.grand td{padding-top:12px;border-top:2px solid #F3F4F6;font-size:17px;color:#111827;font-weight:800}
  .totals tr.grand td.r{color:#F97316}
  .pay{margin-top:30px;background:#FFF7ED;border:1px solid #FFE4CC;border-radius:12px;padding:16px 20px;font-size:13px;color:#374151;line-height:1.6}
  .pay b{color:#111827}
  .foot{margin-top:26px;padding-top:16px;border-top:1px solid #F3F4F6;font-size:11px;color:#9CA3AF;line-height:1.6}
  @page{margin:0}
</style></head><body><div class="page">
  <div class="bar"></div>
  <div class="pad">
    <div class="top">
      <div class="brand">3D<span class="dot"></span>Alytus</div>
      <div class="doctype"><h1>${title}</h1><div class="no">${esc(d.number)}</div><div class="date">Išrašymo data: ${esc(d.date)}</div></div>
    </div>
    <div class="parties">
      <div class="party"><div class="lbl">Pardavėjas</div><div class="nm">${esc(s.name)}</div>
        <div class="ln">Įmonės kodas: ${esc(s.code)}<br>PVM kodas: ${esc(s.vat)}<br>${esc(s.address)}<br>${esc(s.bank)} · ${esc(s.iban)}</div></div>
      <div class="party"><div class="lbl">Pirkėjas</div><div class="nm">${esc(b.name || '—')}</div>
        <div class="ln">${b.code ? 'Įmonės kodas: ' + esc(b.code) + '<br>' : ''}${b.vat ? 'PVM kodas: ' + esc(b.vat) + '<br>' : ''}${b.address ? esc(b.address) + '<br>' : ''}${b.email ? esc(b.email) : ''}</div></div>
    </div>
    <table class="items"><thead><tr><th>Paslauga</th><th class="r">Kiekis</th><th class="r">Kaina</th><th class="r">Suma</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="totals"><table>
      <tr><td>Suma be PVM</td><td class="r">${eur(d.net)}</td></tr>
      <tr><td>PVM 21%</td><td class="r">${eur(d.vat)}</td></tr>
      <tr class="grand"><td>${credit ? 'Viso kreditas' : 'Viso apmokėti'}</td><td class="r">${eur(d.gross)}</td></tr>
    </table></div>
    ${payBlock}
    <div class="foot">Sąskaitą išrašė: Magic Box (automatinė sistema) · info@3dalytus.lt · 3dalytus.lt<br>Sąskaita sugeneruota elektroniniu būdu ir galioja be parašo.</div>
  </div>
</div></body></html>`;
}

// ---- HTML -> PDF ----
// On Vercel: @sparticuz/chromium + puppeteer-core. In dev: local Chrome (CHROME_PATH or default).
export async function htmlToPdf(html) {
  const puppeteer = await import('puppeteer-core');
  let launchOpts;
  if (process.env.CHROME_PATH) {
    // dev / local Chrome
    launchOpts = { executablePath: process.env.CHROME_PATH, headless: true, args: ['--no-sandbox', '--disable-gpu'] };
  } else {
    // serverless (Vercel): bundled Chromium
    const chromium = (await import('@sparticuz/chromium')).default;
    launchOpts = { args: chromium.args, executablePath: await chromium.executablePath(), headless: true };
  }
  const browser = await puppeteer.launch(launchOpts);
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    return await page.pdf({ format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  } finally {
    await browser.close();
  }
}

// ---- upload to Blob ----
async function uploadPdf(number, bytes) {
  const name = `invoices/${number}.pdf`;
  const r = await put(name, Buffer.from(bytes), { access: 'public', contentType: 'application/pdf', addRandomSuffix: false });
  return r.url;
}

// ---- persistence: push a record into Postgres (if enabled) or state.invoices (Blob) ----
async function recordInvoice(rec) {
  if (db.dbEnabled()) {
    await db.insertInvoice(rec);
    // still link the invoice number onto the order creative (orders remain in Blob for now)
    if (rec.creativeId) {
      await mutate('sistema', `Sąskaita ${rec.number}`, (s) => {
        const cr = (s.creatives || []).find((c) => c.id === rec.creativeId);
        if (cr && cr.portal) { cr.portal.invoices = cr.portal.invoices || []; cr.portal.invoices.push(rec.number); }
        return rec;
      });
    }
    return;
  }
  await mutate('sistema', `Sąskaita ${rec.number}`, (s) => {
    s.invoices = s.invoices || [];
    s.invoices.push(rec);
    if (rec.creativeId) {
      const cr = (s.creatives || []).find((c) => c.id === rec.creativeId);
      if (cr && cr.portal) { cr.portal.invoices = cr.portal.invoices || []; cr.portal.invoices.push(rec.number); }
    }
    return rec;
  });
}

function buyerOf(order) {
  // the invoice goes to the payer (payment.company); political orders fall back to political.payer
  return (order.payment && order.payment.company) || (order.political && order.political.payer) || { name: order.client, email: order.email || order.contact };
}

// ---- high-level: issue an invoice for an order ----
export async function issueInvoice(order, settings) {
  const number = await allocateNumber('invoice');
  const lines = linesFromOrder(order, settings);
  const t = totals(lines);
  const buyer = buyerOf(order);
  const pay = order.payment || {};
  const paidCard = pay.method === 'card' && pay.status === 'paid' ? String(pay.paidAt || '').slice(0, 10) || today() : null;
  const data = { number, date: today(), credit: false, seller: SELLER, buyer, lines, ...t, dueDays: 7, paidCard };
  const url = await uploadPdf(number, await htmlToPdf(invoiceHtml(data)));
  const rec = {
    number, type: 'invoice', date: data.date, net: t.net, vat: t.vat, gross: t.gross,
    buyer: buyer.name, buyerCode: buyer.code || '', url, status: 'issued', paidAt: null,
    creativeId: order.id || null, track: order.track || null, createdAt: new Date().toISOString(),
  };
  await recordInvoice(rec);
  return rec;
}

// ---- high-level: credit note against an existing invoice (annuls it) ----
export async function issueCreditNote(orig, order, settings) {
  const number = await allocateNumber('credit');
  const lines = linesFromOrder(order, settings);
  const t = totals(lines, { credit: true });
  const buyer = buyerOf(order);
  const data = { number, date: today(), credit: true, origNumber: orig.number, seller: SELLER, buyer, lines, ...t };
  const url = await uploadPdf(number, await htmlToPdf(invoiceHtml(data)));
  const rec = {
    number, type: 'credit', date: data.date, net: t.net, vat: t.vat, gross: t.gross,
    buyer: buyer.name, buyerCode: buyer.code || '', url, status: 'credit', origNumber: orig.number,
    creativeId: orig.creativeId || null, track: orig.track || null, createdAt: new Date().toISOString(),
  };
  await recordInvoice(rec);
  // mark the original annulled
  if (db.dbEnabled()) {
    await db.setInvoiceStatus(orig.number, 'annulled', { creditNumber: number });
  } else {
    await mutate('sistema', `Anuliuota ${orig.number}`, (s) => {
      const o = (s.invoices || []).find((i) => i.number === orig.number);
      if (o) { o.status = 'annulled'; o.creditNumber = number; }
      return o;
    });
  }
  return rec;
}

// ---- admin ops ----
// Build an order-like object from a stored creative (portal order).
function orderFromCreative(cr, priceEur) {
  const p = cr.portal || {};
  return {
    id: cr.id, track: p.track, client: cr.client, email: p.email,
    position: p.position, tier: p.tier, start: p.start, end: p.end,
    priceEur: priceEur != null ? priceEur : (p.priceEur != null ? p.priceEur : (p.payment && (p.kind === 'political' && p.payment.netEur != null ? p.payment.netEur : p.payment.totalEur)) || 0),
    payment: p.payment || null,
    kind: p.kind || null, political: p.political || null,
    packs: p.packs, packPlays: p.packPlays, weeks: Array.isArray(p.weeks) ? p.weeks.length : p.weeks,
  };
}

// Issue an invoice for a portal order by creative id (admin sets the agreed price).
export async function issueForCreative(creativeId, priceEur) {
  const s = await readState(true);
  const cr = (s.creatives || []).find((c) => c.id === creativeId);
  if (!cr) throw Object.assign(new Error('Užsakymas nerastas'), { userError: true });
  return issueInvoice(orderFromCreative(cr, priceEur), s.settings);
}

// Credit (annul) an existing invoice by number.
export async function creditByNumber(number) {
  const s = await readState(true);
  let orig;
  if (db.dbEnabled()) {
    const rows = await db.queryInvoices();
    const r = rows.find((x) => x.number === number);
    if (r) orig = { number: r.number, status: r.status, creativeId: r.order_id, track: r.track, buyer: r.buyer, net: Number(r.net) };
  } else {
    orig = (s.invoices || []).find((i) => i.number === number);
  }
  if (!orig) throw Object.assign(new Error('Sąskaita nerasta'), { userError: true });
  if (orig.status === 'annulled') throw Object.assign(new Error('Sąskaita jau anuliuota'), { userError: true });
  const cr = (s.creatives || []).find((c) => c.id === orig.creativeId);
  const order = cr ? orderFromCreative(cr) : { client: orig.buyer, priceEur: orig.net };
  return issueCreditNote(orig, order, s.settings);
}

// Mark an invoice paid.
export async function markPaid(number) {
  if (db.dbEnabled()) { await db.setInvoiceStatus(number, 'paid'); return { number, status: 'paid' }; }
  return mutate('admin', `Apmokėta ${number}`, (s) => {
    const i = (s.invoices || []).find((x) => x.number === number);
    if (!i) throw Object.assign(new Error('Sąskaita nerasta'), { userError: true });
    i.status = 'paid'; i.paidAt = new Date().toISOString();
    return i;
  });
}

// List + filter + group + totals for the admin invoices view.
export async function listInvoices(f = {}) {
  let inv;
  if (db.dbEnabled()) {
    const rows = await db.queryInvoices();
    inv = rows.map((r) => ({
      number: r.number, type: r.type, status: r.status, date: (r.date instanceof Date ? r.date.toISOString().slice(0, 10) : String(r.date).slice(0, 10)),
      buyer: r.buyer, buyerCode: r.buyer_code, net: Number(r.net), vat: Number(r.vat), gross: Number(r.gross),
      url: r.url, creativeId: r.order_id, track: r.track, origNumber: r.orig_number, creditNumber: r.credit_number,
      paidAt: r.paid_at, createdAt: r.created_at,
    }));
  } else {
    const s = await readState();
    inv = (s.invoices || []).slice();
  }
  const q = (f.q || '').toLowerCase().trim();
  if (q) inv = inv.filter((i) => (i.buyer || '').toLowerCase().includes(q) || (i.buyerCode || '').includes(q) || (i.number || '').toLowerCase().includes(q));
  if (f.status) inv = inv.filter((i) => i.status === f.status);
  if (f.type) inv = inv.filter((i) => i.type === f.type);
  if (f.from) inv = inv.filter((i) => i.date >= f.from);
  if (f.to) inv = inv.filter((i) => i.date <= f.to);
  inv.sort((a, b) => (b.date + b.number).localeCompare(a.date + a.number));
  const issued = inv.filter((i) => i.type === 'invoice' && i.status !== 'annulled');
  const totalsOut = {
    count: inv.length,
    issued: round2(issued.reduce((a, i) => a + i.gross, 0)),
    paid: round2(issued.filter((i) => i.status === 'paid').reduce((a, i) => a + i.gross, 0)),
    awaiting: round2(issued.filter((i) => i.status !== 'paid').reduce((a, i) => a + i.gross, 0)),
  };
  // optional grouping by client
  let groups = null;
  if (f.groupBy === 'client') {
    const m = {};
    for (const i of inv) { (m[i.buyer] = m[i.buyer] || []).push(i); }
    groups = Object.entries(m).map(([client, items]) => ({
      client,
      count: items.length,
      gross: round2(items.filter((x) => x.type === 'invoice' && x.status !== 'annulled').reduce((a, x) => a + x.gross, 0)),
      items,
    })).sort((a, b) => b.gross - a.gross);
  }
  return { invoices: inv, totals: totalsOut, groups };
}

function round2(n) { return Math.round(n * 100) / 100; }
