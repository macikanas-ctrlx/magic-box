// Client self-serve portal data. Assembles everything one client (by email) can see:
// their orders, each order's status, payment, plays (parodymai) and invoices.
import { readState } from './store';
import { report } from './ops';
import { listInvoices } from './invoice';
import { S } from './sched';

const POS = { visas: 'Visas ekranas', priekinis: 'Priekinė pusė', soninis: 'Šoninė pusė' };

function norm(e) { return String(e || '').trim().toLowerCase(); }

export async function hasOrders(email) {
  const e = norm(email);
  if (!e) return false;
  const s = await readState();
  return (s.creatives || []).some((c) => c.portal && norm(c.portal.email) === e);
}

// Full account view for one email. Returns { email, orders: [...] }.
export async function accountByEmail(email) {
  const e = norm(email);
  const s = await readState();
  const mine = (s.creatives || []).filter((c) => c.portal && norm(c.portal.email) === e);
  if (!mine.length) return { email: e, orders: [] };

  // plays over the last 90 days, mapped creative -> its campaigns -> plays
  let playsByCreative = {}, daysByCreative = {};
  const today = S.lt().date;
  try {
    const starts = mine.map((c) => c.portal && c.portal.start).filter((d) => d && d <= today).sort();
    const to = today, from = starts.length ? (starts[0] < S.addDays(to, -89) ? S.addDays(to, -89) : starts[0]) : null;
    if (!from) throw new Error('no runs yet');
    const rep = await report({ from, to });
    const byCampaign = {};
    for (const row of rep.campaigns) byCampaign[row.campaignId] = row;
    for (const cmp of (s.campaigns || [])) {
      if (!cmp.creativeId || !byCampaign[cmp.id]) continue;
      const row = byCampaign[cmp.id];
      playsByCreative[cmp.creativeId] = (playsByCreative[cmp.creativeId] || 0) + row.plays;
      const d = (daysByCreative[cmp.creativeId] = daysByCreative[cmp.creativeId] || {});
      for (const k of Object.keys(row.byDate || {})) d[k] = (d[k] || 0) + row.byDate[k];
    }
  } catch (err) { /* plays are best-effort */ }
  // one entry per day of the order's run (up to today), so the chart has no gaps
  function daily(c) {
    const p = c.portal || {}, map = daysByCreative[c.id] || {};
    if (!p.start) return [];
    const last = p.end && p.end < today ? p.end : today, out = [];
    for (let d = p.start, i = 0; d <= last && i < 120; d = S.addDays(d, 1), i++) out.push({ d, n: map[d] || 0 });
    return out;
  }

  // invoices for these creatives
  let invByCreative = {};
  try {
    const { invoices } = await listInvoices({});
    for (const i of invoices) {
      if (!i.creativeId) continue;
      (invByCreative[i.creativeId] = invByCreative[i.creativeId] || []).push({ number: i.number, type: i.type, status: i.status, date: i.date, gross: i.gross, url: i.url });
    }
  } catch (err) { /* invoices best-effort */ }

  const orders = mine.map((c) => {
    const p = c.portal || {};
    let status = 'perziurima';
    if (p.cancelled) status = 'atsaukta';
    else if (p.rejected) status = 'atmesta';
    else if (!c.disabled) status = 'patvirtinta';
    const pay = p.payment || null;
    return {
      id: c.id,
      position: p.position || '',
      positionLabel: POS[p.position] || p.position || '',
      tier: p.tier || null,
      start: p.start || '', end: p.end || '',
      status,
      decisionNote: p.decisionNote || '',
      url: c.url || '', kind: c.kind || 'image',
      track: p.track || '',
      submittedAt: p.at || c.createdAt || null,
      payment: pay ? { method: pay.method || 'card', status: pay.status || '', totalEur: pay.totalEur != null ? pay.totalEur : (pay.amount ? Math.round(pay.amount / 100) : null) } : null,
      plays: playsByCreative[c.id] || 0,
      planned: p.tier && pay && pay.weeks ? p.tier * pay.weeks : null,
      daily: daily(c),
      invoices: (invByCreative[c.id] || []).sort((a, b) => (b.date + b.number).localeCompare(a.date + a.number)),
    };
  }).sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')));

  const client = mine[0].client || '';
  return { email: e, client, orders };
}
