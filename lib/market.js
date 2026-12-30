// Magic Box – market data + dynamic pricing engine.
//
// The real DOOH unit is PARODYMAI (plays) per week, sold in tiers 1200 / 1800 / 3600.
// Benchmarks below are verified weekly rate-card prices (€/sav.):
//   2go.lt   – explicit 1200/1800/3600 tier pricing (the only tier-native source)
//   owexx.com – flat weekly "nuo" prices (no tier split) -> kept as reference band
// The daily cron (/api/cron/prices) refreshes `prices` + `updatedAt` on each
// competitor it can re-read; this SEED stays as the fallback so the dashboard and
// the pricing engine always have real numbers even if a scrape fails.

export const TIERS = [1200, 1800, 3600];

// Market tier ratios (from 2go Marijampolė 209/279/549): 1800 is the anchor.
export const RATIO = { 1200: 0.75, 1800: 1, 3600: 1.85 };

export const SEED = {
  updatedAt: '2026-12-06',
  unit: 'savaitė',
  source: 'seed',
  competitors: [
    { id: 'vln-akropolis', name: 'Vilnius · Akropolis', city: 'Vilnius', seg: 'didmiestis', src: '2go', prices: { 1200: 520, 1800: 565, 3600: 1115 } },
    { id: 'vln-pilaites', name: 'Vilnius · Pilaitės pr.', city: 'Vilnius', seg: 'didmiestis', src: '2go', prices: { 1200: 349, 1800: 399, 3600: 789 } },
    { id: 'kns-centras', name: 'Kaunas · Centras', city: 'Kaunas', seg: 'didmiestis', src: '2go', prices: { 1200: 349, 1800: 399, 3600: 789 } },
    { id: 'klp-centras', name: 'Klaipėda · Centras', city: 'Klaipėda', seg: 'didmiestis', src: '2go', prices: { 1200: 329, 1800: 379, 3600: 739 } },
    { id: 'mrj', name: 'Marijampolė', city: 'Marijampolė', seg: 'regionas', src: '2go', prices: { 1200: 209, 1800: 279, 3600: 549 } },
    { id: 'aly-maxima', name: 'Alytus · Maxima', city: 'Alytus', seg: 'regionas', src: 'owexx', weekly: [30, 67], prices: null },
  ],
};

// Our rate card (€/sav.). ONE product now: the full L-screen (2160×720), sold by
// impressions. 1800 = anchor at 540 € — premium regional corner, but below the
// cheapest big-city full-screen (Vilnius Akropolis 565). Tiers via market ratios.
// `single` is kept as an alias of the full screen so older callers stay valid.
export const BASE = {
  single: { 1200: 405, 1800: 540, 3600: 1000 },
  visas: { 1200: 405, 1800: 540, 3600: 1000 },
};

// Dynamic pricing guardrail: the engine may move our price only within ±BAND of BASE.
export const BAND = 0.25;
// Where we aim to sit vs the REGIONAL market median (premium regional corner,
// kept under the big-city ceiling).
export const POS_INDEX = { single: 1.9, visas: 1.9 };
// Occupancy response (phase 2). Neutral until we turn it on: occ=0.5 -> factor 1.0.
export const OCC_SLOPE = 0.3;

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const round5 = (x) => Math.round(x / 5) * 5;

export function posGroup(pos) { return pos === 'visas' ? 'visas' : 'single'; }

// Median regional tier price across competitors that actually publish tiers.
export function regionMedian(competitors, tier) {
  const v = (competitors || []).filter((c) => c.seg === 'regionas' && c.prices && c.prices[tier]).map((c) => c.prices[tier]).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2);
}

// The dynamic price for one package+tier.
//   base              – our anchor (BASE)
//   marketFactor      – regional market target / base, clamped to ±BAND
//   occupancyFactor   – our own fill rate (phase 2), clamped to ±BAND; neutral=1
// Returns { price, base, marketFactor, occFactor, floor, ceil, target, med }.
export function dynamicPrice(pos, tier, { competitors, occupancy } = {}) {
  const g = posGroup(pos);
  const base = BASE[g][tier];
  const floor = round5(base * (1 - BAND));
  const ceil = round5(base * (1 + BAND));

  const comps = competitors || SEED.competitors;
  const regN = comps.filter((c) => c.seg === 'regionas' && c.prices && c.prices[tier]).length;
  const med = regionMedian(comps, tier);
  // Confidence weight: with few regional tier points we trust BASE and barely move;
  // as the monitor gathers more regional data, the market signal gets more weight.
  const w = Math.min(0.5, regN * 0.15);
  let marketFactor = 1, target = base, blended = base;
  if (med) {
    target = med * POS_INDEX[g];        // where we aim vs the regional median
    blended = base * (1 - w) + target * w;
    marketFactor = clamp(blended / base, 1 - BAND, 1 + BAND);
  }

  let occFactor = 1;
  if (occupancy != null) occFactor = clamp(1 + OCC_SLOPE * (occupancy - 0.5), 1 - BAND, 1 + BAND);

  const price = clamp(round5(base * marketFactor * occFactor), floor, ceil);
  return { price, base, marketFactor: +marketFactor.toFixed(3), occFactor: +occFactor.toFixed(3), floor, ceil, target: Math.round(target), med, regN, weight: +w.toFixed(2) };
}

// Full computed rate card for the portal: { single:{1200,1800,3600}, visas:{...}, meta }.
export function computePricing(market, occupancy) {
  const competitors = (market && market.competitors) || SEED.competitors;
  const out = { single: {}, visas: {}, meta: { at: new Date().toISOString(), occupancy: occupancy ?? null } };
  for (const g of ['single', 'visas']) {
    for (const t of TIERS) {
      const d = dynamicPrice(g, t, { competitors, occupancy });
      out[g][t] = d.price;
    }
  }
  return out;
}
