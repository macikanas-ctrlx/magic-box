import { mutate } from '../../../../lib/store';
import { SEED, TIERS, computePricing } from '../../../../lib/market';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Daily job: (1) best-effort refresh of competitor rate-card prices, keeping the
// verified SEED where a source can't be parsed; (2) recompute our dynamic prices
// from the current market + our occupancy. Prices "go with the market" but never
// leave the guardrail band (enforced in lib/market.js).

async function grab(url) {
  try {
    const r = await fetch(url, {
      cache: 'no-store', redirect: 'follow', signal: AbortSignal.timeout(12000),
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        'accept': 'text/html,application/xhtml+xml', 'accept-language': 'lt,en;q=0.8'
      }
    });
    return { ok: r.ok, text: await r.text() };
  } catch (e) { return { ok: false, text: '', error: String(e.message || e) }; }
}

function plain(html) { return String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' '); }

// owexx lists the Alytus "Maxima" screen with two weekly € figures (nuo / ref).
function parseOwexxMaxima(html) {
  const txt = plain(html);
  const i = txt.search(/Maxima[^.]{0,40}Alyt|Alyt[^.]{0,40}Maxima/i);
  const scope = i >= 0 ? txt.slice(i, i + 160) : '';
  const nums = (scope.match(/(\d{1,3})\s*(?:€|EUR|eur)/gi) || []).map((x) => Number(x.replace(/\D/g, ''))).filter((n) => n >= 5 && n <= 300);
  if (nums.length >= 2) return [nums[0], nums[1]].sort((a, b) => a - b);
  return null;
}

// 2go lists explicit tier prices "<low> / <high> (1200)" etc. per screen. We only
// adopt a value when a clean triple parses for a known seed competitor.
function parse2goTiers(html, cityLabel) {
  const txt = plain(html);
  const i = txt.search(new RegExp(cityLabel, 'i'));
  if (i < 0) return null;
  const scope = txt.slice(i, i + 420);
  const out = {};
  for (const t of TIERS) {
    const re = new RegExp('(\\d{2,4})\\s*/\\s*\\d{2,4}\\s*\\(?' + t + '\\)?', 'i');
    const m = scope.match(re);
    if (m) { const n = Number(m[1]); if (n >= 40 && n <= 4000) out[t] = n; }
  }
  return (out[1200] && out[1800] && out[3600]) ? out : null;
}

export async function GET(req) {
  const key = process.env.CRON_KEY;
  const url = new URL(req.url);
  const authed = req.headers.get('x-vercel-cron') || !key || url.searchParams.get('key') === key;
  if (!authed) return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers: { 'content-type': 'application/json' } });

  const competitors = structuredClone(SEED.competitors);
  const diag = [];
  let refreshed = false;

  // owexx — Alytus Maxima weekly band
  const ox = await grab('https://www.owexx.com/reklama-ekranuose/kainos');
  if (ox.ok) {
    const w = parseOwexxMaxima(ox.text);
    if (w) { const c = competitors.find((x) => x.id === 'aly-maxima'); if (c) { c.weekly = w; refreshed = true; } diag.push({ src: 'owexx', ok: true, maxima: w }); }
    else diag.push({ src: 'owexx', ok: true, maxima: null });
  } else diag.push({ src: 'owexx', ok: false, error: ox.error });

  // 2go — tier prices for a few named screens (best-effort)
  const tg = await grab('https://www.2go.lt/');
  if (tg.ok) {
    const map = [['mrj', 'Marijampolė'], ['vln-akropolis', 'Akropolis'], ['vln-pilaites', 'Pilaitės']];
    let hits = 0;
    for (const [id, label] of map) {
      const tiers = parse2goTiers(tg.text, label);
      if (tiers) { const c = competitors.find((x) => x.id === id); if (c) { c.prices = tiers; hits++; refreshed = true; } }
    }
    diag.push({ src: '2go', ok: true, hits });
  } else diag.push({ src: '2go', ok: false, error: tg.error });

  // Occupancy signal — phase 2 (stays neutral until turned on).
  const occupancy = null;

  const market = {
    updatedAt: new Date().toISOString().slice(0, 10),
    source: refreshed ? 'live' : 'seed',
    unit: 'savaitė',
    competitors,
    diag,
  };

  const tiers = computePricing(market, occupancy);
  // Backward-compatible pricing: flat portal injection uses the 1800 tier; the
  // parodymų UI reads .tiers.
  const pricing = {
    single: tiers.single[1800], visas: tiers.visas[1800],
    tiers: { single: tiers.single, visas: tiers.visas },
    at: tiers.meta.at,
  };

  try {
    await mutate('agent', refreshed ? 'rinkos kainos atnaujintos + kainodara perskaičiuota' : 'kainodara perskaičiuota (rinka be pokyčių)', (s) => {
      s.market = market;
      s.pricing = pricing;
      s.marketOccupancy = occupancy;
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e.message || e), market }), { status: 500, headers: { 'content-type': 'application/json' } });
  }

  return new Response(JSON.stringify({ ok: true, source: market.source, pricing, diag }, null, 2), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
