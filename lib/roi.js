// Atsiperkamumas: what the screen cost, what it costs to run, what it earns, and when it pays back.
import { readState, mutate } from './store';
import { listInvoices } from './invoice';
import { brightnessState } from './meteo';

export const ROI_DEFAULTS = {
  startDate: '2026-11-01', equipment: 0, install: 0, otherOneOff: 0,
  powerKw: 0, kwhPrice: 0.2,
  internet: 0, rent: 0, maintenance: 0, insurance: 0, other: 0,
};
const NUM = ['equipment', 'install', 'otherOneOff', 'powerKw', 'kwhPrice', 'internet', 'rent', 'maintenance', 'insurance', 'other'];
const r2 = (n) => Math.round(n * 100) / 100;
const ym = (d) => String(d).slice(0, 7);

export async function roiState() {
  const s = await readState();
  const cfg = { ...ROI_DEFAULTS, ...(s.roi || {}) };
  const hours = Math.max(0, (s.settings.closeHour ?? 22) - (s.settings.openHour ?? 6));
  let avgBright = 100;
  try { const b = await brightnessState(); avgBright = 100 - (b.savingPct || 0); } catch (e) {}
  const kwhMonth = cfg.powerKw * hours * 30.4 * (avgBright / 100);
  const electricity = r2(kwhMonth * cfg.kwhPrice);
  const fixed = r2(cfg.internet + cfg.rent + cfg.maintenance + cfg.insurance + cfg.other);
  const costMonth = r2(electricity + fixed);
  const investment = r2(cfg.equipment + cfg.install + cfg.otherOneOff);

  // Revenue per month: issued invoices (net, without VAT) + manual campaigns sold outside the portal.
  const byMonth = {};
  const add = (m, v, k) => { byMonth[m] = byMonth[m] || { invoices: 0, direct: 0 }; byMonth[m][k] += v; };
  let inv = [];
  try { inv = (await listInvoices({})).invoices || []; } catch (e) {}
  for (const i of inv) if (i.type === 'invoice' && i.status !== 'annulled' && i.date) add(ym(i.date), Number(i.net) || 0, 'invoices');
  const portalIds = new Set((s.creatives || []).filter((c) => c.portal).map((c) => c.id));
  for (const c of s.campaigns || []) {
    if (c.cancelled || portalIds.has(c.creativeId) || !(Number(c.priceEur) > 0) || c.package === 'vidine') continue;
    add(ym(c.start), Number(c.priceEur), 'direct');
  }
  // month list from start to now
  const months = [];
  const now = new Date(), endM = now.toISOString().slice(0, 7);
  for (let d = new Date(cfg.startDate.slice(0, 7) + '-01T00:00:00Z'); d.toISOString().slice(0, 7) <= endM; d.setUTCMonth(d.getUTCMonth() + 1)) months.push(d.toISOString().slice(0, 7));
  let cum = -investment;
  const rows = months.map((m) => {
    const rv = byMonth[m] || { invoices: 0, direct: 0 };
    const revenue = r2(rv.invoices + rv.direct);
    const net = r2(revenue - costMonth);
    cum = r2(cum + net);
    return { month: m, revenue, invoices: r2(rv.invoices), direct: r2(rv.direct), cost: costMonth, net, cumulative: cum };
  });
  const totalRevenue = r2(rows.reduce((a, x) => a + x.revenue, 0));
  const last3 = rows.slice(-3);
  const avgRevenue = last3.length ? r2(last3.reduce((a, x) => a + x.revenue, 0) / last3.length) : 0;
  const avgNet = r2(avgRevenue - costMonth);
  const recovered = r2(investment + cum); // money earned back so far (net of running costs)
  const remaining = r2(Math.max(0, investment - recovered));
  let paybackMonths = null, paybackDate = null;
  if (investment > 0 && remaining === 0) paybackMonths = 0;
  else if (investment > 0 && avgNet > 0) {
    paybackMonths = Math.ceil(remaining / avgNet);
    const d = new Date(); d.setUTCMonth(d.getUTCMonth() + paybackMonths); paybackDate = d.toISOString().slice(0, 7);
  }
  return {
    cfg, hours, avgBright: Math.round(avgBright), kwhMonth: Math.round(kwhMonth), electricity, fixed, costMonth, investment,
    rows, totalRevenue, avgRevenue, avgNet, recovered, remaining,
    progressPct: investment > 0 ? Math.max(0, Math.min(100, Math.round((recovered / investment) * 100))) : 0,
    roiYearPct: investment > 0 ? Math.round(((avgNet * 12) / investment) * 100) : null,
    paybackMonths, paybackDate,
  };
}

export async function saveRoi(patch) {
  return mutate('admin', 'Pakeisti atsiperkamumo duomenys', (s) => {
    const c = { ...ROI_DEFAULTS, ...(s.roi || {}) };
    for (const k of NUM) if (patch[k] != null && patch[k] !== '') c[k] = Math.max(0, Number(String(patch[k]).replace(',', '.')) || 0);
    if (/^\d{4}-\d{2}-\d{2}$/.test(patch.startDate || '')) c.startDate = patch.startDate;
    s.roi = c;
    return c;
  });
}
