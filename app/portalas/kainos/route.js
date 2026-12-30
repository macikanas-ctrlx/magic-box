// Magic Box
import { readState } from '../../../lib/store';
import { SEED, TIERS, BASE, BAND, computePricing, regionMedian, dynamicPrice } from '../../../lib/market';

export const dynamic = 'force-dynamic';

export async function GET() {
  let market = SEED, occupancy = null;
  try {
    const s = await readState();
    if (s.market && Array.isArray(s.market.competitors) && s.market.competitors.length) market = s.market;
    if (typeof s.marketOccupancy === 'number') occupancy = s.marketOccupancy;
  } catch (e) {}

  const ours = computePricing(market, occupancy);
  // per-tier dynamic detail (for the guardrail explainer)
  const detail = {};
  for (const t of TIERS) {
    detail[t] = {
      single: dynamicPrice('single', t, { competitors: market.competitors, occupancy }),
      visas: dynamicPrice('visas', t, { competitors: market.competitors, occupancy }),
      regMed: regionMedian(market.competitors, t),
    };
  }

  const DATA = {
    updatedAt: market.updatedAt || SEED.updatedAt,
    source: market.source || 'seed',
    unit: market.unit || 'savaitė',
    tiers: TIERS,
    competitors: market.competitors,
    ours, base: BASE, band: BAND, detail,
    occupancy,
  };

  const html = HTML.replace('__DATA__', () => JSON.stringify(DATA));
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

const HTML = String.raw`<!doctype html>
<html lang="lt"><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icon.png" type="image/png"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kainų monitorius · Magic Box</title>
<style>
:root{--bg:#0e0d0c;--card:#151310;--field:#1c1915;--line:#332f29;--txt:#f5f2eb;--mut:#bcb6ab;--acc:#e8592b;--sel:#271914;--ok:#52a878;--bad:#cf5a4c;--warn:#e0974a;--reg:#8a7d64;--big:#625b52;--r:16px;--r-sm:10px;--pill:999px}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--bg);color:var(--txt);font:15px/1.5 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
*{scrollbar-width:thin;scrollbar-color:#2a2620 transparent}::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-thumb{background:#363029;border-radius:999px;border:2px solid var(--bg)}
a{color:var(--acc)}
.wrap{max-width:860px;margin:0 auto;padding:34px 20px 60px}
.brand{font-weight:700;display:flex;align-items:center;gap:9px;margin-bottom:6px}.brand i{width:12px;height:12px;border-radius:3px;background:var(--acc);display:inline-block}
h1{font-size:23px;margin:4px 0 4px}
.sub{color:var(--mut);font-size:14px;margin:0 0 18px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:14px}
.tabs{display:flex;gap:8px;margin:0 0 16px;flex-wrap:wrap}
.tab{background:#1c1915;border:1px solid var(--line);color:var(--mut);border-radius:999px;padding:9px 16px;font:inherit;font-weight:600;cursor:pointer}
.tab.on{border-color:var(--acc);color:#fff;background:#1c1513}
.tab small{display:block;font-size:11px;font-weight:400;color:var(--mut)}
.seg-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:2px 0 12px}
.seg-h .t{font-size:15px;font-weight:700}
.seg-h .t i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:7px;vertical-align:1px}
.seg-h .note{font-size:12px;color:var(--mut)}
.bar{display:grid;grid-template-columns:200px 1fr 74px;gap:10px;align-items:center;padding:6px 0;font-size:13px}
.bar .nm{color:var(--txt);display:flex;align-items:center;gap:8px;min-width:0}
.bar .nm .tx{min-width:0;line-height:1.2}
.bar .nm small{display:block;color:var(--mut);font-size:11px;line-height:1.2}
.av{flex:none;width:24px;height:24px;border-radius:6px;display:grid;place-items:center;font-size:10px;font-weight:700;background:#26211b;color:var(--mut);border:1px solid var(--line)}
.av.me{background:var(--acc);color:#fff;border-color:transparent}
.bar .track{height:22px;background:#1c1915;border-radius:6px;overflow:hidden;position:relative}
.bar .fill{height:100%;border-radius:6px}
.bar .pr{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.bar.big .fill{background:#363029}
.bar.reg .fill{background:var(--reg)}
.bar.ours .fill{background:var(--acc)}
.bar.ours .nm{color:var(--acc);font-weight:700}
.bar.ref{opacity:.7}.bar.ref .fill{background:repeating-linear-gradient(90deg,#2a2620 0 7px,transparent 7px 12px)}
.pos{margin-top:4px;padding:12px;border-radius:10px;background:#1c1915;border:1px solid var(--line);font-size:13px;color:var(--mut)}
.pos b{color:var(--txt)}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:6px}
.kpi{background:#1c1915;border:1px solid var(--line);border-radius:10px;padding:11px 12px}
.kpi .k{font-size:11px;color:var(--mut);letter-spacing:.3px}
.kpi .v{font-size:19px;font-weight:700;margin-top:3px}
.kpi .v small{font-size:12px;color:var(--mut);font-weight:400}
.meta{display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--mut);margin-bottom:14px}
.pill{background:#1c1915;border:1px solid var(--line);border-radius:999px;padding:4px 10px}
.pill.live{color:var(--ok);border-color:#2e3a2a}
.pill.off{color:var(--mut)}
.eng{font-size:13px;color:var(--mut)}.eng code{background:#1c1915;border:1px solid var(--line);border-radius:5px;padding:1px 6px;color:var(--txt);font-size:12px}
.eng .f{display:grid;grid-template-columns:1fr auto;gap:8px;padding:6px 0;border-top:1px solid var(--line)}.eng .f:first-of-type{border-top:0}
h2{font-size:12px;letter-spacing:.4px;color:var(--mut);margin:0 0 12px}
.legend{font-size:12px;color:var(--mut);display:flex;gap:16px;flex-wrap:wrap;margin-top:10px}
.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:0}
@media(max-width:560px){.kpis{grid-template-columns:1fr}.bar{grid-template-columns:150px 1fr 60px}}
body.embed .brand,body.embed h1{display:none}
body.embed .wrap{max-width:100%;padding:10px 4px 40px}
body.embed .sub:first-of-type{margin-top:0}
</style></head>
<body><div class="wrap">
<a class="brand" href="/" style="color:inherit;text-decoration:none" title="3dalytus.lt"><i></i>Magic Box</a>
<h1>Kainų monitorius</h1>
<p class="sub">Kaip mes konkuruojame rinkoje — pagal parodymų paketą. Alytus = regionas; didmiesčiai rodomi kaip bendras rinkos kontekstas.</p>
<div class="meta" id="meta"></div>

<div class="tabs" id="tabs"></div>

<div class="card" id="kpiCard"><div class="kpis" id="kpis"></div><div class="pos" id="pos"></div></div>

<div class="card">
  <div class="seg-h"><div class="t"><i style="background:var(--reg)"></i>Regionai</div><div class="note">Mūsų tiesioginė lyga — kaina už paketą, €/sav.</div></div>
  <div id="barsReg"></div>
</div>

<div class="card">
  <div class="seg-h"><div class="t"><i style="background:#363029"></i>Didmiesčiai</div><div class="note">Konteksto riba — viršutinė rinkos kaina, €/sav.</div></div>
  <div id="barsBig"></div>
</div>

<div class="card">
  <h2>Dinaminė kainodara</h2>
  <div class="eng" id="eng"></div>
</div>

<p class="sub" style="margin-top:6px">Šaltiniai: 2go.lt (parodymų tier'ai), owexx.com (savaitinės kainos). Atnaujinama automatiškai kasdien.</p>
</div>
<script>
try{if(location.search.indexOf('embed')>=0)document.body.classList.add('embed');}catch(e){}
var D = __DATA__;
var $ = function(id){return document.getElementById(id);};
var tier = 1800;
function eur(n){return n==null?'—':(Math.round(n)+' €');}
function esc(s){return String(s||'').replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c];});}

function meta(){
  var live = D.source && D.source!=='seed';
  var occOn = D.occupancy!=null;
  $('meta').innerHTML =
    '<span class="pill">Atnaujinta: '+esc(D.updatedAt)+'</span>'+
    '<span class="pill '+(live?'live':'off')+'">'+(live?'● Gyvi rinkos duomenys':'○ Bazinis rinkos rinkinys')+'</span>'+
    '<span class="pill '+(occOn?'live':'off')+'">Užimtumo signalas: '+(occOn?(Math.round(D.occupancy*100)+'%'):'fazė 2 (išjungta)')+'</span>';
}

function tabs(){
  $('tabs').innerHTML = D.tiers.map(function(t){
    var lbl = t===1200?'Startinis':t===1800?'Rekomenduojamas':'Maks. srautas';
    return '<button class="tab'+(t===tier?' on':'')+'" data-t="'+t+'">'+t+' parodymų<small>'+lbl+'</small></button>';
  }).join('');
  Array.prototype.forEach.call($('tabs').children,function(b){ b.onclick=function(){ tier=+b.dataset.t; render(); }; });
}

function barRow(name, sub, price, cls, max){
  var w = max>0 ? Math.max(2, Math.round(price/max*100)) : 0;
  var me = cls.indexOf('ours')>=0;
  var mono = me ? '3D' : (String(name).replace(/^.*·\s*/,'').trim().charAt(0)||'•').toUpperCase();
  var av = '<span class="av'+(me?' me':'')+'">'+esc(mono)+'</span>';
  return '<div class="bar '+cls+'"><div class="nm">'+av+'<span class="tx">'+esc(name)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></div>'+
    '<div class="track"><div class="fill" style="width:'+w+'%"></div></div><div class="pr">'+eur(price)+'</div></div>';
}

function render(){
  meta(); tabs();
  var comp = D.competitors;
  var reg = comp.filter(function(c){return c.seg==='regionas';});
  var big = comp.filter(function(c){return c.seg==='didmiestis';});
  var oV = D.ours.visas[tier];
  var det = D.detail[tier];

  // ---- KPIs ----
  var med = det.regMed;
  var vsMed = med ? Math.round((oV/med-1)*100) : null;
  $('kpis').innerHTML =
    '<div class="kpi"><div class="k">Visas ekranas</div><div class="v">'+eur(oV)+'<small> /sav.</small></div></div>'+
    '<div class="kpi"><div class="k">Regiono mediana</div><div class="v">'+eur(med)+'<small> /sav.</small></div></div>'+
    '<div class="kpi"><div class="k">vs mediana</div><div class="v">'+(vsMed==null?'—':((vsMed>=0?'+'+vsMed:vsMed)+'%'))+'</div></div>';
  var posTxt;
  if(med==null) posTxt='Regiono tier duomenų kol kas nepakanka medianai — rodoma bazinė kaina. Monitorius pildosi automatiškai.';
  else posTxt='Prie <b>'+tier+' parodymų</b> visas ekranas kainuoja <b>'+eur(oV)+'</b> — tai '+(vsMed>=0?'<b>+'+vsMed+'%</b> virš':'<b>'+vsMed+'%</b> po') +' regiono medianos ('+eur(med)+') ir po didmiesčių lubų. Vienas produktas — visas L formos ekranas, apskaita pagal parodymus.';
  $('pos').innerHTML = posTxt;

  // ---- Regionai bars (tiered competitors + ours; Maxima weekly as reference) ----
  var regVals = reg.filter(function(c){return c.prices;}).map(function(c){return c.prices[tier];});
  var maxReg = Math.max.apply(null,[oV].concat(regVals).concat([1]));
  var h = '';
  // ours first
  h += barRow('Magic Box · visas ekranas','mūsų', oV, 'ours', maxReg);
  reg.slice().sort(function(a,b){return (b.prices?b.prices[tier]:0)-(a.prices?a.prices[tier]:0);}).forEach(function(c){
    if(c.prices) h += barRow(c.name, '', c.prices[tier], 'reg', maxReg);
    else if(c.weekly) h += barRow(c.name, c.weekly[0]+'–'+c.weekly[1]+' €/sav', c.weekly[0], 'reg ref', maxReg);
  });
  $('barsReg').innerHTML = h;

  // ---- Didmiesčiai bars (context; ours shown faded) ----
  var bigVals = big.map(function(c){return c.prices[tier];});
  var maxBig = Math.max.apply(null,[oV].concat(bigVals).concat([1]));
  var hb = '';
  big.slice().sort(function(a,b){return b.prices[tier]-a.prices[tier];}).forEach(function(c){
    hb += barRow(c.name, '', c.prices[tier], 'big', maxBig);
  });
  hb += barRow('Magic Box · visas','mūsų, palyginimui', oV, 'ours ref', maxBig);
  $('barsBig').innerHTML = hb;

  // ---- Engine explainer ----
  var dS = det.visas;
  $('eng').innerHTML =
    '<p>Kaina juda su rinka ir mūsų užimtumu, bet lieka saugiose ribose aplink bazinę kainą:</p>'+
    '<div class="f"><span>Bazinė (visas ekranas, '+tier+')</span><b>'+eur(dS.base)+'</b></div>'+
    '<div class="f"><span>Rinkos faktorius (regiono mediana × pozicija)</span><b>×'+dS.marketFactor+'</b></div>'+
    '<div class="f"><span>Užimtumo faktorius</span><b>×'+dS.occFactor+(D.occupancy==null?' (fazė 2)':'')+'</b></div>'+
    '<div class="f"><span>Leistina riba (±'+Math.round(D.band*100)+'%)</span><b>'+eur(dS.floor)+' – '+eur(dS.ceil)+'</b></div>'+
    '<div class="f"><span>Galutinė kaina</span><b style="color:var(--acc)">'+eur(dS.price)+'</b></div>'+
    '<div class="legend"><span><i style="background:var(--acc)"></i>Mūsų kaina</span><span><i style="background:var(--reg)"></i>Regiono konkurentai</span><span><i style="background:#363029"></i>Didmiesčiai</span></div>';
}
render();
</script>
</body></html>`;
