import { readState } from '../../lib/store';
import { SEED, TIERS, computePricing } from '../../lib/market';
import { CSS } from './p1';
import { BODY } from './p2';
import { JS } from './p3';

export const dynamic = 'force-dynamic';

// One product: the full L screen, priced by parodymai tiers from the same dynamic
// engine as the monitor. Prices are VAT-INCLUSIVE (gross) — Stripe is charged
// weekly*weeks, and the VAT invoice splits net = gross / 1.21 (see /api/portal/checkout
// + confirm). The client bill mirrors that so the shown total == the Stripe charge.
export async function GET() {
  let market = SEED, occupancy = null;
  try {
    const s = await readState();
    if (s.market && Array.isArray(s.market.competitors) && s.market.competitors.length) market = s.market;
    if (typeof s.marketOccupancy === 'number') occupancy = s.marketOccupancy;
  } catch (e) {}
  const ours = computePricing(market, occupancy);
  const prices = {};
  for (const t of TIERS) prices[t] = ours.visas[t];
  const cfg = { tiers: TIERS, prices };
  const html = (CSS + BODY + JS).replace('__CFG__', () => JSON.stringify(cfg));
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
