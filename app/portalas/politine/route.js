// Politinės reklamos užsakymo puslapis (2027 m. savivaldybių rinkimai).
// Self-contained HTML in the /portalas design system (same tokens, cards, radio cards, segmented toggles,
// step badges, inputs, buttons and wording as the main portal). Layout: hero with live screen preview,
// 3 steps (Paketas ir savaitės · Failas · Duomenys) and a sticky summary.
// Data: lib/political.js → politicalInfo. Orders: POST /api/politine/order; card returns: GET /api/portal/confirm.
import { politicalInfo } from '../../../lib/political';

export const dynamic = 'force-dynamic';

const H = { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } };

export async function GET() {
  let info = null;
  try { info = await politicalInfo({}); } catch (e) { info = null; }
  if (!info) return new Response(simple('Puslapis laikinai nepasiekiamas', 'Nepavyko įkelti duomenų. Pabandykite po kelių minučių arba parašykite mums <a href="mailto:info@3dalytus.lt">info@3dalytus.lt</a>.'), H);
  if (!info.enabled) return new Response(simple('Politinės reklamos užsakymai šiuo metu nepriimami', 'Jei turite klausimų, parašykite mums <a href="mailto:info@3dalytus.lt">info@3dalytus.lt</a>.'), H);
  const data = { ...info, cardEnabled: !!process.env.STRIPE_SECRET_KEY, election: '2027 m. savivaldybių tarybų ir merų rinkimai' };
  return new Response(HTML.replace('__CFG__', () => JSON.stringify(data).replace(/</g, '\\u003c')), H);
}

function simple(title, body) {
  return HEAD + `<body><div class="top"><a class="brand" href="/"><i></i>Magic Box</a></div>
<div class="closed"><h1>${title}</h1><p>${body}</p><a class="btn ghost" href="/portalas">Užsakyti kitą reklamą</a></div></body></html>`;
}

const HEAD = String.raw`<!doctype html>
<html lang="lt"><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icon.png" type="image/png"><link rel="apple-touch-icon" href="/apple-icon.png">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Politinė reklama LED ekrane Alytuje – rinkimai 2027 | Magic Box</title>
<meta name="description" content="Politinės reklamos užsakymas Magic Box LED ekrane: 300 parodymų per savaitę už 150 €. Vienodos sąlygos visiems užsakovams.">
<link rel="canonical" href="https://3dalytus.lt/portalas/politine">
<style>
/* tokens and base: same as /portalas (app/portalas/p1.js) */
:root{--bg:#0e0d0c;--card:#151310;--field:#1c1915;--line:#332f29;--txt:#f5f2eb;--mut:#bcb6ab;--acc:#e8592b;--sel:#271914;--ok:#52a878;--bad:#cf5a4c;--warn:#e0974a;--r:16px;--r-sm:10px;--pill:999px}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--txt);font:15px/1.5 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
a{color:inherit}
*{scrollbar-width:thin;scrollbar-color:#3a332b transparent}
::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#2e2923;border-radius:999px;border:2px solid var(--bg)}
button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;color:inherit}
button:focus-visible,a:focus-visible,label:focus-within{outline:none}
button:focus-visible,a:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.top{height:60px;display:flex;align-items:center;gap:14px;padding:0 clamp(16px,4vw,28px);border-bottom:1px solid var(--line)}
.brand{font-weight:800;font-size:19px;letter-spacing:-.5px;display:flex;align-items:center;gap:11px;color:inherit;text-decoration:none}.brand i{width:15px;height:15px;border-radius:25%;transform:rotate(10deg);background:var(--acc);display:inline-block}
.top .sub{color:var(--mut);font-size:14px}.top .sp{flex:1}
.top .spec{color:var(--txt);font-weight:700;font-size:14px;background:var(--card);border:1px solid #49443d;padding:9px 18px;border-radius:var(--pill)}.top .spec:hover{color:#e8592b;border-color:#5a5249}
.wrap{width:min(92%,1220px);margin:0 auto;padding:0 0 80px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:22px;min-width:0}
main{display:grid;gap:18px;align-content:start;min-width:0}
#p0,#p1,#p2{display:grid;gap:18px;min-width:0}
/* section heading: portal h2 with step badge */
h2{font-size:17px;margin:0 0 14px;color:var(--txt);font-weight:700;letter-spacing:-.2px;display:flex;align-items:center;gap:8px}
h2 .lk{margin-left:auto}
.hint{color:var(--mut);font-size:13px;margin:-4px 0 12px}
.lk{background:none;border:0;padding:0;color:var(--acc);font-size:13px;font-weight:600;text-decoration:none;letter-spacing:0}.lk:hover{text-decoration:underline}
.lk.mut{color:var(--mut);font-weight:500}
.tag{font-style:normal;font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;line-height:16px;letter-spacing:0;background:rgba(232,89,43,.14);color:var(--acc)}
/* hero */
aside{display:grid;gap:18px;position:sticky;top:16px;align-self:start;min-width:0}
.shotbox{padding:12px}
.pv-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.pv-h h3{margin:0;font-size:15px;font-weight:600}.pv-h .pv-s{font-size:12px;color:var(--mut)}
.intro{display:flex;flex-direction:column;gap:8px}
.intro .imeta{margin:0;color:var(--mut);font-size:13px}
.ey{display:flex;align-items:center;gap:8px;color:var(--acc);font-size:13px;font-weight:600}.ey i{width:18px;height:2px;background:var(--acc);display:block}
.facts{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
.facts span{border:1px solid var(--line);border-radius:999px;padding:5px 11px;font-size:12px;color:var(--mut)}.facts b{color:var(--txt);font-weight:600}
.facts .key{background:var(--sel);border-color:#5a3826;color:var(--txt)}
.shot{position:relative;display:block;width:100%;padding:0;border:0;border-radius:var(--r-sm);overflow:hidden;background:#0b0a09;cursor:zoom-in;min-height:220px;aspect-ratio:1452/760}
.shot canvas{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:50% 72%}
.shot .ex{position:absolute;top:10px;right:10px;display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:rgba(14,13,12,.78);border:1px solid var(--line);color:var(--txt)}
.shot .cap{position:absolute;left:10px;bottom:10px;background:rgba(14,13,12,.82);border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-size:12px;color:var(--txt)}
/* heading — same as /portalas */
.heading{padding:24px 0 16px;display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.heading .eyebrow{display:flex;align-items:center;gap:11px;font-size:13px;font-weight:700;color:#e8592b;letter-spacing:.12em;text-transform:uppercase;margin:0}
.heading .eyebrow i{width:26px;height:2px;background:var(--acc);display:block}
.heading h1{font-size:clamp(30px,4.6vw,46px);letter-spacing:-.03em;line-height:1.05;margin:12px 0 0}
.heading .hbtn{color:#e8592b;font-size:15px;font-weight:600;background:none;border:0;cursor:pointer;white-space:nowrap;padding:4px 0}
.heading .hbtn:hover{color:#ffa07a}
/* mode switch (komercine / politine) — same as /portalas */
.modes{display:flex;gap:5px;border:1px solid var(--line);border-radius:14px;padding:5px;background:var(--card);width:max-content;max-width:100%;margin:16px 0 18px}
.modes a{padding:12px 24px;border-radius:var(--r-sm);font-weight:600;color:#c5bfb6;font-size:15px;text-decoration:none}
.modes [aria-current=page]{background:var(--acc);color:#2a1206}
.modes .year{font-size:11px;letter-spacing:.04em;border-radius:6px;color:#fff;background:#b33d1a;display:inline-block;padding:3px 7px;font-weight:bold;vertical-align:middle;margin-left:6px}
/* steps (tabs) */
.steps{display:flex;gap:6px;margin:16px 0 14px;border-bottom:1px solid var(--line)}
.steps button{display:flex;align-items:center;gap:8px;background:none;border:0;border-bottom:2px solid transparent;padding:12px 10px 11px;margin-bottom:-1px;color:var(--mut);font-weight:600;font-size:14px}
.steps button b,.stepb{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#2a2620;color:var(--txt);font-size:11px;font-weight:700;transition:background .3s,color .3s}
.steps button.on{color:var(--txt);border-bottom-color:var(--acc)}
.steps button.on b{background:var(--acc);color:#fff}
.steps button.ok b{background:var(--ok);color:#0c140f}
.layout{display:grid;grid-template-columns:minmax(0,1.28fr) minmax(0,1fr);gap:20px;align-items:start}
/* radio cards: same as portal .pos */
.pos{display:grid;gap:10px}
.pos.g4{grid-template-columns:repeat(4,minmax(0,1fr))}
.pos label,.pos button{position:relative;display:grid;gap:2px;text-align:left;background:var(--field);border:1px solid var(--line);border-radius:var(--r-sm);padding:16px;cursor:pointer;color:var(--txt);transition:transform .35s cubic-bezier(.2,.75,.25,1),border-color .35s,background .35s,box-shadow .35s}
.pos input{position:absolute;opacity:0;pointer-events:none}
@media(hover:hover) and (pointer:fine){.pos label:not(:disabled):hover,.pos button:not(:disabled):hover{transform:translateY(-3px);border-color:#3a2a20;box-shadow:0 16px 30px -16px rgba(0,0,0,.75),0 6px 14px -10px rgba(0,0,0,.5)}}
.pos label:has(input:checked),.pos button.on{border-color:var(--acc);background:var(--sel)}
.pos label:has(input:focus-visible),.pos button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.pos .n b{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:700;letter-spacing:-.01em}
.pos .n span{display:block;font-size:12px;color:var(--mut)}
.pos .fq{display:block;font-size:12px;color:var(--acc);margin-top:2px}
.pos .pr{font-weight:700;font-size:15px;color:var(--txt);margin-top:8px}.pos .pr small{font-size:12px;font-weight:400;color:var(--mut)}
.pos .on .pr,.pos label:has(input:checked) .pr{color:var(--acc)}
.pos .d{height:16px;display:flex;align-items:flex-end;gap:2px;margin-bottom:6px}.pos .d span{width:4px;border-radius:1px;background:#2a2620}.pos .d span.on{background:var(--acc)}
.rd{position:absolute;top:12px;right:12px;width:16px;height:16px;border-radius:50%;border:1.5px solid #4a4239;transition:border-color .2s,background .2s}
.on>.rd,label:has(input:checked)>.rd,.paytab:has(input:checked) .rd{border-color:var(--acc);background:var(--acc);box-shadow:inset 0 0 0 3px var(--sel)}
.hr{height:1px;background:var(--line);margin:16px 0}
/* weeks */
.weeks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.wk{position:relative;display:grid;gap:2px;text-align:left;background:var(--field);border:1px solid var(--line);border-radius:var(--r-sm);padding:12px 14px;color:var(--txt);transition:border-color .2s,background .2s}
.wk b{font-weight:600;font-size:14px;padding-right:22px}
.wk span{font-size:12px;color:var(--ok)}.wk.low span{color:var(--warn)}
.wk .bx{position:absolute;top:11px;right:11px;width:16px;height:16px;border-radius:5px;border:1.5px solid #4a4239;display:grid;place-items:center;font-size:10px;color:transparent}
.wk.on{border-color:var(--acc);background:var(--sel)}.wk.on .bx{background:var(--acc);border-color:var(--acc);color:#fff}
.wk:disabled{opacity:.45;cursor:not-allowed}.wk:disabled span{color:var(--mut)}
@media(hover:hover){.wk:not(:disabled):not(.on):hover{border-color:#3a2a20}}
.foot{color:var(--mut);font-size:12px;margin:10px 0 0}
.note{margin-top:12px;border:1px solid var(--line);border-left:3px solid var(--warn);background:#1a1712;border-radius:10px;padding:10px 12px;font-size:13px}
.note small{display:block;color:var(--mut);margin-top:3px;font-size:12px}
/* file: same as portal drop + checks */
.drop{position:relative;border:1.5px dashed #3c352b;border-radius:12px;padding:22px 16px;text-align:center;color:var(--mut);cursor:pointer;background:var(--field);transition:border-color .15s,background .15s}
.drop:hover{border-color:#5a5249;color:var(--txt)}.drop.on{border-color:var(--acc);background:var(--sel);color:var(--txt)}
.drop .dz-ic{width:28px;height:28px;color:var(--acc);margin:0 auto 8px;display:block}
.drop .dz-t{color:var(--txt);font-weight:600;font-size:14px}.drop .dz-s{font-size:12px;margin-top:3px}
.drop.has{display:flex;align-items:center;gap:12px;text-align:left;padding:12px;border-style:solid;border-color:var(--line);background:var(--card)}
.drop.has .fthumb{width:96px;height:32px;border-radius:5px;overflow:hidden;background:#000;flex:none}
.drop.has .fthumb img,.drop.has .fthumb video{width:100%;height:100%;object-fit:cover;display:block}
.drop.has .fmeta{min-width:0;flex:1}.drop.has .fmeta b{display:block;color:var(--txt);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.drop.has .fmeta span{font-size:12px;color:var(--mut)}
.drop.has .fswap{flex:none;color:var(--acc);font-size:12px;font-weight:600}
.checks{margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;font-size:13px;color:var(--mut)}.checks:empty{display:none}
.ck{display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}
.ck .ico{font-size:12px;font-weight:700;color:var(--mut)}
.ck.ok .lbl2{color:var(--txt)}
.ck.warn{color:var(--warn)}.ck.warn .ico{color:var(--warn)}
.ck.bad{color:var(--bad);font-weight:600}.ck.bad .ico{color:var(--bad)}
/* checkbox row */
.cb{display:grid;grid-template-columns:20px minmax(0,1fr);gap:10px;align-items:start;margin-top:12px;padding:11px 12px;border:1px solid var(--line);border-radius:10px;cursor:pointer;font-size:13px;background:var(--field)}
.cb input{width:16px;height:16px;margin:1px 0 0;accent-color:var(--acc)}
.cb small{display:block;color:var(--mut);font-size:12px;margin-top:2px}
.cb.bad{border-color:var(--bad)}
/* fields: same as portal */
.f{display:grid;gap:8px}.f2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.f3{display:grid;grid-template-columns:2fr 1fr;gap:8px}.f3e{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.lbl{font-size:12px;color:var(--mut);margin-bottom:3px;display:block}.lbl .opt{font-style:normal;color:var(--mut);font-weight:400;margin-left:4px}
input[type=text],input[type=email],input[type=tel],input[type=number],textarea{width:100%;background:#0e0d0c;border:1px solid #403a35;border-radius:var(--r-sm);color:#fff;padding:10px;min-height:44px;font:inherit;outline:none;min-width:0}
textarea{resize:vertical;min-height:54px}
input:focus,textarea:focus{border-color:var(--acc);box-shadow:0 0 0 3px rgba(232,89,43,.18)}
input::placeholder,textarea::placeholder{color:#6f6961}
input:-webkit-autofill{-webkit-text-fill-color:var(--txt);-webkit-box-shadow:0 0 0 40px var(--field) inset;caret-color:var(--txt)}
.bad input,input.bad{border-color:var(--bad)!important;box-shadow:0 0 0 3px rgba(207,90,76,.18)!important}
.err{color:var(--bad);font-size:12px;margin-top:4px;display:none}.bad>.err,.err.show{display:block}
.sec{font-size:13px;font-weight:600;color:var(--txt);margin:6px 0 0}
.who{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border:1px solid var(--line);border-radius:12px;background:#141210}
.who button{border:0;background:transparent;color:var(--mut);font-weight:600;font-size:14px;padding:9px;border-radius:9px;line-height:1.25}
.who button.on{background:#2a2520;color:var(--txt)}
.sw{display:flex;align-items:center;gap:10px;font-size:13px;cursor:pointer;margin-top:2px;width:max-content;max-width:100%}
.sw input{position:absolute;opacity:0;width:0;height:0}
.sw .tg{width:34px;height:20px;border-radius:999px;background:#3a332b;position:relative;flex:none;transition:background .2s}
.sw .tg::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .2s}
.sw input:checked+.tg{background:var(--acc)}.sw input:checked+.tg::after{left:17px}
.sw input:focus-visible+.tg{outline:2px solid var(--acc);outline-offset:2px}
.subbox{padding:12px;border:1px solid var(--line);border-radius:10px;background:#141210}
/* payment: same as portal .paytab */
.paytabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.paytab{position:relative;display:grid;gap:2px;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:11px;padding:12px 14px;cursor:pointer}
.paytab b{display:flex;align-items:center;gap:8px;font-weight:600;font-size:14px;color:var(--txt)}.paytab span{font-size:12px;color:var(--mut)}
.paytab:has(input:checked){border-color:var(--acc);background:var(--sel)}
.paytab.off{opacity:.45;cursor:not-allowed}
.paytab input{position:absolute;opacity:0;pointer-events:none}.paytab:has(input:focus-visible){outline:2px solid var(--acc);outline-offset:2px}
/* nav row under panels */
.navrow{display:flex;justify-content:space-between;align-items:center;margin-top:4px}
/* summary */
.sum{min-width:0}
.sum .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.sum .hd h3{margin:0;font-size:15px;font-weight:600}
.priceline{display:flex;align-items:baseline;gap:8px}.priceline b{font-size:27px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.priceline span{color:var(--mut);font-size:14px}
.eq{color:var(--acc);font-size:13px;margin-top:2px}
.rows{margin-top:12px;border-top:1px solid var(--line)}
.rows .row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line);font-size:13px}.rows .row:first-child{border-top:0}
.rows .row span{color:var(--mut)}.rows .row b{font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
.tot{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border-top:1px solid var(--line);padding-top:12px}.tot span{font-size:14px}.tot b{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}
.btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:52px;padding:0 20px;border:1px solid var(--acc);border-radius:var(--r-sm);background:var(--acc);color:#2a1206;font-weight:700;font-size:16px;letter-spacing:-.01em;text-decoration:none;margin-top:14px}
.btn:hover{background:#ff6a3a}
.btn:disabled{opacity:.45;cursor:not-allowed}
.btn.ghost{background:#191817;border:1px solid #575451;color:#fff;font-weight:700}.btn.ghost:hover{background:#201e1c}
.small{color:var(--mut);font-size:12px;margin-top:10px;text-align:center}
.prog{margin-top:10px;display:none}.prog.show{display:block}
.prog .bar{height:6px;border-radius:999px;background:#2a2620;overflow:hidden}.prog .bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .25s}
.prog .st{margin-top:6px;font-size:12px;color:var(--mut)}
.msg{margin-top:10px;font-size:13px;color:var(--bad)}.msg:empty{display:none}
.mbar{display:none}
/* dialogs */
dialog{background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:14px;padding:18px;width:min(92%,480px)}
dialog::backdrop{background:rgba(0,0,0,.72)}
dialog h3{margin:0 0 8px;font-size:17px}dialog p{color:var(--mut);font-size:13px;margin:0 0 10px}
dialog .dh{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
dialog .x{background:none;border:0;color:var(--mut);font-size:22px;line-height:1;padding:0 4px}
.stepper{display:grid;grid-template-columns:52px 1fr 52px;gap:8px;align-items:stretch}
.stepper button{height:52px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--field);color:var(--txt);font-size:24px;font-weight:600;line-height:1;cursor:pointer;transition:border-color .15s,background .15s}
.stepper button:hover{border-color:var(--acc);background:var(--sel)}
.stepper button:active{background:#2a1a12}
.stepper input{height:52px;text-align:center;font-size:20px;font-weight:700;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--field);color:var(--txt);-moz-appearance:textfield}
.stepper input::-webkit-outer-spin-button,.stepper input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
#zoom{width:min(95%,1100px);padding:12px}#zoom canvas{width:100%;display:block;border-radius:9px}
/* demo bar */
.demo-bar{background:#2a1a12;border-bottom:1px solid #4a2a1a;font-size:13px;padding:9px 20px;text-align:center}.demo-bar b{color:var(--acc)}.demo-bar a{color:var(--acc);margin-left:6px}
/* success: same as portal ck-tl3 */
.done{max-width:620px;margin:10px auto}
.done .ic{width:52px;height:52px;border-radius:50%;background:#0f261c;color:var(--ok);display:grid;place-items:center;font-size:24px;margin-bottom:12px}
.done h1{font-size:28px;line-height:1.2;letter-spacing:-.015em;margin:0 0 6px}.done p{color:var(--mut);margin:0 0 14px}
.tl3{list-style:none;margin:16px 0;padding:0;display:grid;gap:12px}
.tl3 li{display:grid;grid-template-columns:24px 1fr;gap:12px;align-items:start}
.tl3 li i{font-style:normal;width:24px;height:24px;border-radius:50%;border:2px solid #3c352b;display:grid;place-items:center;font-size:11px;font-weight:700;color:var(--mut);background:var(--card)}
.tl3 li.n i{background:var(--acc);border-color:var(--acc);color:#fff}
.tl3 .t{font-weight:600;font-size:14px}.tl3 .s{color:var(--mut);font-size:13px;margin-top:1px}
.closed{max-width:560px;margin:80px auto;padding:0 20px;text-align:center}.closed h1{font-size:22px;margin:0 0 10px}.closed p{color:var(--mut);margin:0 0 20px}.closed a{color:var(--acc)}.closed .btn{display:inline-flex;width:auto;padding:11px 18px;color:var(--txt)}
/* address autocomplete (Postit.lt) */
.acbox{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:30;background:var(--field);border:1px solid var(--line);border-radius:var(--r-sm);overflow:hidden auto;max-height:260px;box-shadow:0 18px 40px -16px rgba(0,0,0,.8)}
.acit{display:block;width:100%;text-align:left;padding:10px 12px;background:none;border:0;border-bottom:1px solid var(--line);color:var(--txt);font-size:14px;cursor:pointer;min-height:44px}
.acit:last-child{border-bottom:0}
.acit span{display:block;color:var(--mut);font-size:12px;margin-top:1px}
.acit:hover,.acit.on{background:var(--sel);color:var(--txt)}
.acattr{display:block;margin-top:5px;font-size:11px}.acattr a{color:var(--mut)}.acattr a:hover{color:#ffab84}
[hidden]{display:none!important}
@media(max-width:1000px){.pos.g4{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:900px){
 .layout{grid-template-columns:minmax(0,1fr)}
 .sum{position:static}
 aside{position:static;gap:16px}
 main{gap:16px}#p0,#p1,#p2{gap:16px}
 .shot{min-height:0;aspect-ratio:1452/820}
 .mbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:20;gap:14px;align-items:center;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:var(--card);border-top:1px solid var(--line);box-shadow:0 -10px 30px rgba(0,0,0,.35)}
 .mbar .mt2{flex:1;min-width:0}.mbar .mt2 b{display:block;font-size:18px;font-weight:800}.mbar .mt2 span{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .mbar .btn{width:auto;margin:0;padding:12px 18px;flex:none;font-size:14px}
 body.hasbar .wrap{padding-bottom:110px}
 .top .sub{display:none}
}
@media(max-width:640px){
 .wrap{width:92%;padding:0 0 60px}.card{padding:14px}
 .hero .htitle{font-size:22px}
 .heading{flex-direction:column;align-items:flex-start;gap:8px;padding:20px 0 14px}
 .heading h1{font-size:28px}
 .heading .hbtn{align-self:flex-start;padding:0}
 .modes{width:100%;margin:14px 0 16px}
 .modes a{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;text-align:center;min-height:52px;padding:10px 8px}
 .modes .year{margin-left:0}
 .steps{gap:0;justify-content:space-between}.steps button{padding:11px 4px;font-size:13px;gap:6px}
 .weeks{grid-template-columns:repeat(2,minmax(0,1fr))}
 .f2,.f3,.f3e,.paytabs{grid-template-columns:minmax(0,1fr)}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important}.pos label:hover,.pos button:hover{transform:none}}
</style></head>`;

const HTML = HEAD + String.raw`<body class="hasbar">
<div class="top"><a class="brand" href="/"><i></i>Magic Box</a><div class="sp"></div><a class="spec" href="/portalas/paskyra">Mano paskyra</a></div>
<div class="wrap" id="app">
 <div class="heading"><div><p class="eyebrow"><i></i>Magic Box · Naujoji g. 52</p><h1>Reklamos užsakymas</h1></div></div>
 <nav class="modes" aria-label="Reklamos tipas"><a href="/portalas">Komercinė reklama</a><a href="/portalas/politine" aria-current="page">Politinė reklama</a></nav>
 <div class="layout">
  <main>
   <section class="card intro"><div class="ey"><i></i>Savivaldos rinkimai 2027 · politinė reklama</div><p class="imeta">Naujosios ir Žuvinto g. sankryža, Alytus · 69 m² · vienodos sąlygos visiems užsakovams</p><div class="facts" id="facts"></div></section>
   <div id="p0">
    <section class="card" id="s1">
     <h2>Parodymų paketas<button type="button" class="lk" id="customBtn">Kitas kiekis</button></h2>
     <p class="hint" id="packHint"></p>
     <div class="pos g4" id="packs"></div>
     <div class="hr"></div>
     <h2>Savaitės<span class="lk mut" style="margin-left:auto;font-weight:400" id="wSel"></span></h2>
     <div style="display:flex;justify-content:space-between;align-items:center;margin:-4px 0 10px;gap:10px"><span class="hint" style="margin:0">Pažymėkite pirmą ir paskutinę savaitę</span><span style="white-space:nowrap"><button type="button" class="lk" id="wAll">Visos</button> · <button type="button" class="lk mut" id="wClr">Išvalyti</button></span></div>
     <div class="weeks" id="weeks"></div>
     <p class="foot" id="wFoot" hidden></p>
     <div class="err" id="eWeeks"></div>
     <div class="note" id="resNote" hidden></div>
    </section>
   </div>

   <div id="p1">
    <section class="card" id="s3">
     <h2>Failas<button type="button" class="lk" id="previewBtn">Peržiūra ekrane</button></h2>
     <p class="hint">MP4 iki 10 s, JPG arba PNG · rekomenduojama 2160 × 720 px · iki 100 MB · <button type="button" class="lk" id="helpBtn">Reikalavimai failams ↗</button></p>
     <div class="drop" id="drop" tabindex="0" role="button"><svg class="dz-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M12 4l-4 4M12 4l4 4"/><path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg><div class="dz-t">Nutempkite failą čia</div><div class="dz-s">MP4, JPG ar PNG · arba spauskite pasirinkti</div></div>
     <input type="file" id="file" accept="video/mp4,image/jpeg,image/png" hidden>
     <div class="checks" id="checks"></div>
     <div class="err" id="eFile"></div>
     <label class="cb" id="markWrap"><input type="checkbox" id="marking"><span>Reklamoje matomas užrašas „Politinė reklama“ ir užsakovo pavadinimas<small>Privaloma pagal VRK reikalavimus</small></span></label>
     <div class="err" id="eMark"></div>
    </section>
   </div>

   <div id="p2">
    <section class="card" id="s4"><h2>Užsakovas</h2>
     <div class="f">
      <div class="who" id="custType"><button type="button" class="on" data-v="org">Partija, komitetas ar įmonė</button><button type="button" data-v="person">Kandidatas</button></div>
      <div class="f3"><div class="fld"><span class="lbl" id="cNameL">Pavadinimas</span><input type="text" id="cName" autocomplete="organization" placeholder="pvz. Visuomeninis rinkimų komitetas „Pavyzdys“"><div class="err"></div></div>
      <div class="fld"><span class="lbl" id="cCodeL">Kodas</span><input type="text" id="cCode" inputmode="numeric" placeholder="pvz. 300000000"><div class="err"></div></div></div>
      <div class="fld"><span class="lbl">Adresas</span><input type="text" id="cAddr" autocomplete="street-address" placeholder="Gatvė 1, LT-00000 Miestas"><div class="err"></div></div>
      <label class="sw"><input type="checkbox" id="same" checked><span class="tg"></span><span>Sąskaitą apmoka užsakovas</span></label>
      <div class="f subbox" id="payerBox" hidden>
       <div class="sec" style="margin:0">Mokėtojas</div>
       <div class="who" id="payType"><button type="button" class="on" data-v="org">Įmonė</button><button type="button" data-v="person">Fizinis asmuo</button></div>
       <div class="f3"><div class="fld"><span class="lbl" id="pNameL">Pavadinimas</span><input type="text" id="pName"><div class="err"></div></div>
       <div class="fld"><span class="lbl" id="pCodeL">Kodas</span><input type="text" id="pCode" inputmode="numeric"><div class="err"></div></div></div>
       <div class="fld"><span class="lbl">Adresas</span><input type="text" id="pAddr" autocomplete="street-address"><div class="err"></div></div>
      </div>
      <div class="f2"><div class="fld"><span class="lbl">El. paštas sąskaitai</span><input type="email" id="pEmail" autocomplete="email"><div class="err"></div></div>
      <div class="fld"><span class="lbl" id="pVatL">PVM mokėtojo kodas <em class="opt">jei yra</em></span><input type="text" id="pVat" placeholder="LT000000000000"><div class="err"></div></div></div>
     </div>
    </section>
    <section class="card" id="s5"><h2>Skaidrumo informacija</h2>
     <div class="f">
      <div class="f2"><div class="fld"><span class="lbl">Kieno naudai skleidžiama reklama</span><input type="text" id="tBen" placeholder="Kandidatas arba sąrašas"><div class="err"></div></div>
      <div class="fld"><span class="lbl">Rinkimai</span><input type="text" id="tElect"><div class="err"></div></div></div>
      <div class="fld"><span class="lbl">Finansavimo šaltinis</span><div class="who" id="tFund"><button type="button" class="on" data-v="campaign">Rinkimų kampanijos sąskaita</button><button type="button" data-v="other">Kita</button></div><div class="err"></div></div>
      <div class="fld" id="tOtherW" hidden><span class="lbl">Nurodykite šaltinį</span><input type="text" id="tOther"><div class="err"></div></div>
      <div class="f3e"><div class="fld"><span class="lbl">Kontaktinis asmuo</span><input type="text" id="kName" autocomplete="name" placeholder="Vardas, pavardė"><div class="err"></div></div>
      <div class="fld"><span class="lbl">Telefonas</span><input type="tel" id="kPhone" autocomplete="tel" placeholder="+370"><div class="err"></div></div>
      <div class="fld"><span class="lbl">El. paštas</span><input type="email" id="kEmail" autocomplete="email"><div class="err"></div></div></div>
      <button type="button" class="lk" id="noteBtn" style="justify-self:start">+ Pridėti pastabą</button>
      <div class="fld" id="noteW" hidden><span class="lbl">Pastabos <em class="opt">nebūtina</em></span><textarea id="note"></textarea></div>
     </div>
    </section>
    <section class="card" id="s6"><h2>Apmokėjimas</h2>
     <div class="paytabs">
      <label class="paytab"><input type="radio" name="pay" value="invoice" checked><span class="rd"></span><b>Pavedimu<i class="tag">Rekomenduojama</i></b><span>Išankstinę sąskaitą gausite el. paštu iškart</span></label>
      <label class="paytab" id="cardOpt"><input type="radio" name="pay" value="card"><span class="rd"></span><b>Kortele</b><span id="cardSub">Saugus mokėjimas per Stripe</span></label>
     </div>
    </section>
   </div>

  </main>

  <aside>
   <section class="card shotbox">
    <div class="pv-h"><h3>Reklamos peržiūra</h3><span class="pv-s">Pavyzdys · 69 m²</span></div>
    <button class="shot" type="button" id="shot" aria-label="Padidinti ekrano vaizdą"><canvas id="scene" width="1452" height="908"></canvas><span class="ex"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6"/></svg></span><span class="cap" id="shotCap">Jūsų reklama ekrane</span></button>
   </section>
   <section class="card sum" id="sum">
   <div class="hd"><h3>Jūsų užsakymas</h3><i class="tag">Rinkimai 2027</i></div>
   <div class="priceline"><b id="sPlays">—</b><span>parodymų</span></div>
   <div class="eq" id="sEq">Pasirinkite savaites</div>
   <div class="rows">
    <div class="row"><span>Paketas</span><b id="sPack">—</b></div>
    <div class="row"><span>Laikotarpis</span><b id="sDates">—</b></div>
    <div class="row"><span>Kaina be PVM</span><b id="sNet">—</b></div>
    <div class="row"><span>PVM 21 %</span><b id="sVat">—</b></div>
   </div>
   <div class="tot"><span>Mokėti</span><b id="sGross">—</b></div>
   <button class="btn" id="send" type="button">Tęsti</button>
   <div class="prog" id="prog"><div class="bar"><i id="progBar"></i></div><div class="st" id="progSt"></div></div>
   <div class="msg" id="msg"></div>
   <div class="small">Kiekvieną užsakymą peržiūrime prieš transliaciją</div>
   </section>
  </aside>
 </div>
</div>
<div class="mbar" id="mbar"><div class="mt2"><b id="mTot">0,00 €</b><span id="mSub">Pasirinkite savaites</span></div><button class="btn" id="mSend" type="button">Tęsti</button></div>

<dialog id="custom"><form method="dialog" id="qtyForm"><h3>Paketų skaičius</h3><p id="qtyHint"></p><div class="stepper"><button type="button" id="qtyMinus" aria-label="Mažinti">−</button><input type="number" id="qty" min="1" required inputmode="numeric"><button type="button" id="qtyPlus" aria-label="Didinti">+</button></div><button class="btn" type="submit">Taikyti</button></form><button type="button" class="lk mut" style="margin-top:10px" onclick="document.getElementById('custom').close()">Atšaukti</button></dialog>
<dialog id="zoom"><div class="dh"><span style="font-size:13px;color:var(--mut)">Ekrano vizualizacija · 69 m²</span><button class="x" type="button" aria-label="Uždaryti" onclick="document.getElementById('zoom').close()">×</button></div><canvas width="1452" height="908" id="big"></canvas></dialog>
<dialog id="help"><div class="dh"><h3 style="margin:0">Reikalavimai failams</h3><button class="x" type="button" aria-label="Uždaryti" onclick="document.getElementById('help').close()">×</button></div>
 <p>Rekomenduojama raiška – 2160 × 720 px. Kairėje ekrano pusėje rodoma 720 px, dešinėje – 1440 px, todėl tekstą laikykite atokiau nuo kampo.</p>
 <p>JPG, PNG arba MP4 iki 10 sekundžių. Didžiausias failo dydis – 100 MB.</p>
 <p>Politinė reklama privalo turėti užrašą „Politinė reklama“ ir užsakovo pavadinimą.</p>
 <a class="btn ghost" href="/portalas/reikalavimai" target="_blank" rel="noopener">Visi reikalavimai</a></dialog>

<script type="module">
import { upload } from 'https://esm.sh/@vercel/blob@1.1.1/client';
const CFG = __CFG__;
const $ = (id) => document.getElementById(id);
const MONTHS = ['sausio','vasario','kovo','balandžio','gegužės','birželio','liepos','rugpjūčio','rugsėjo','spalio','lapkričio','gruodžio'];
function esc(x) { return String(x == null ? '' : x).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])); }
function eur(n) { return (Math.round(Number(n) * 100) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + ' €'; }
function eur0(n) { const v = Math.round(Number(n) * 100) / 100; return (v % 1 ? v.toFixed(2).replace('.', ',') : num(v)) + ' €'; }
function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
function pl(n, one, few, many) { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : (a >= 2 && a <= 9 && (b < 10 || b >= 20)) ? few : many; }
function md(d) { const p = d.split('-').map(Number); return { m: p[1], d: p[2] }; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function ltRange(a, b) { const x = md(a), y = md(b); if (a === b) return MONTHS[x.m - 1] + ' ' + x.d + ' d.'; return x.m === y.m ? MONTHS[x.m - 1] + ' ' + x.d + '–' + y.d + ' d.' : MONTHS[x.m - 1] + ' ' + x.d + ' – ' + MONTHS[y.m - 1] + ' ' + y.d + ' d.'; }
function ltDay(a) { const x = md(a); return MONTHS[x.m - 1] + ' ' + x.d + ' d.'; }
const vatTxt = CFG.vatIncluded ? 'su PVM' : 'be PVM';

// ---- state ----
const st = { step: 0, packs: 1, a: -1, b: -1, file: null, meta: null, custType: 'org', payType: 'org', fund: 'campaign', reserved: !!CFG.reserved, weeks: CFG.weeks || [], busy: false };

// ---- header ----
$('facts').innerHTML = [
  'Rodoma <b>' + esc(ltRange(CFG.airFrom, CFG.airTo)) + '</b>' + (CFG.round2From && CFG.round2To ? ' ir <b>' + esc(ltRange(CFG.round2From, CFG.round2To)) + '</b>' : ''),
  '<b>' + num(CFG.packPlays) + '</b> parodymų per savaitę už <b>' + eur0(CFG.packPrice) + '</b>',
  'Užsakymus priimame jau dabar',
].map((f, i) => '<span' + (i < 2 ? ' class="key"' : '') + '>' + f + '</span>').join('');
$('packHint').textContent = 'Vienas paketas – ' + num(CFG.packPlays) + ' parodymų per savaitę. Kainos ' + vatTxt + '.';
$('qtyHint').textContent = '1 paketas – ' + num(CFG.packPlays) + ' parodymų per savaitę už ' + eur0(CFG.packPrice) + ' ' + vatTxt + '. Daugiausia ' + CFG.maxPacks + ' paketų.';
$('qty').max = CFG.maxPacks;
$('tElect').value = CFG.election;
if (!CFG.cardEnabled) { $('cardOpt').classList.add('off'); $('cardOpt').querySelector('input').disabled = true; $('cardSub').textContent = 'Šiuo metu neįjungta'; }

// ---- steps ----
const PANELS = ['p0', 'p1', 'p2'];
function go(k) {
  // all sections are stacked and always visible (same flow as commercial)
  st.step = k;
  PANELS.forEach((id) => { $(id).hidden = false; });
  render();
}
function stepOk(k) {
  if (k === 0) return selWeeks().length > 0;
  if (k === 1) return !!st.file && fileValid() && $('marking').checked;
  return true;
}

// ---- packs ----
function packOptions() { const o = [1, 2, 3, 6].filter((n) => n <= CFG.maxPacks); if (!o.includes(st.packs)) o[o.length - 1] = st.packs; return o; }
function renderPacks() {
  $('packs').innerHTML = packOptions().map((n) => {
    const on = n === st.packs;
    const bars = [1, 2, 3, 6].map((t, i) => '<span class="' + (n >= t ? 'on' : '') + '" style="height:' + (5 + i * 3.5) + 'px"></span>').join('');
    return '<button type="button" class="' + (on ? 'on' : '') + '" data-n="' + n + '" aria-pressed="' + on + '"><span class="rd"></span><span class="d" aria-hidden="true">' + bars + '</span>' +
      '<span class="n"><b>' + num(n * CFG.packPlays) + '</b><span>parodymų per savaitę</span><span class="fq">' + n + ' ' + pl(n, 'paketas', 'paketai', 'paketų') + '</span></span>' +
      '<span class="pr">' + eur0(n * CFG.packPrice) + ' <small>/ sav.</small></span></button>';
  }).join('');
}
$('packs').onclick = (e) => { const b = e.target.closest('button'); if (b) setPacks(+b.dataset.n); };
function setPacks(n) { st.packs = Math.max(1, Math.min(CFG.maxPacks, n || 1)); if (st.a >= 0) for (let k = st.a; k <= st.b; k++) if (!weekOk(k)) { st.a = st.b = -1; showErr('eWeeks', 'Pasirinktomis savaitėmis nepakanka vietos ' + st.packs + ' ' + pl(st.packs, 'paketui', 'paketams', 'paketų') + ' – pasirinkite savaites iš naujo.'); break; } render(); }
$('customBtn').onclick = () => { $('qty').value = st.packs; $('custom').showModal(); };
$('qtyForm').onsubmit = () => setPacks(+$('qty').value);
function qtyStep(d) { const v = Math.max(1, Math.min(CFG.maxPacks, (+$('qty').value || 1) + d)); $('qty').value = v; }
$('qtyMinus').onclick = () => qtyStep(-1);
$('qtyPlus').onclick = () => qtyStep(1);

// ---- weeks ----
function weekOk(i) { const w = st.weeks[i]; return w && w.freePacks >= st.packs; }
function renderWeeks() {
  $('weeks').innerHTML = st.weeks.map((w, i) => {
    const on = st.a >= 0 && i >= st.a && i <= st.b;
    const ok = w.freePacks >= st.packs;
    const low = ok && w.freePacks < st.packs * 2 + 2;
    const free = !ok ? (w.freePacks > 0 ? 'liko tik ' + w.freePacks + ' pak.' : 'užimta') : 'liko ' + w.freePacks + ' pak.';
    return '<button type="button" class="wk' + (on ? ' on' : '') + (low ? ' low' : '') + '" data-i="' + i + '"' + (ok || on ? '' : ' disabled') + ' aria-pressed="' + on + '"><span class="bx">✓</span>' +
      '<b>' + esc(cap(ltRange(w.from, w.to))) + (w.days < 7 ? ' *' : '') + '</b><span>' + free + '</span></button>';
  }).join('') || '<div class="hint">Šiuo metu nėra savaičių, kurias galima užsakyti.</div>';
  const part = st.weeks.find((w) => w.days < 7);
  $('wFoot').hidden = !part;
  if (part) $('wFoot').textContent = '* ' + cap(ltRange(part.from, part.to)) + ' – nepilna savaitė, parodymai paskirstomi per ' + part.days + ' ' + pl(part.days, 'dieną', 'dienas', 'dienų') + '.';
}
$('weeks').onclick = (e) => {
  const el = e.target.closest('.wk'); if (!el || el.disabled) return;
  const i = +el.dataset.i; let a = st.a, b = st.b;
  if (a < 0) { a = b = i; }
  else if (a === b && i === a) { a = b = -1; }
  else if (i === a) { a++; }
  else if (i === b) { b--; }
  else if (i > a && i < b) { b = i; }
  else { a = Math.min(a, i); b = Math.max(b, i); }
  if (a >= 0) for (let k = a; k <= b; k++) if (!weekOk(k)) { showErr('eWeeks', cap(ltRange(st.weeks[k].from, st.weeks[k].to)) + ' nepakanka vietos ' + st.packs + ' ' + pl(st.packs, 'paketui', 'paketams', 'paketų') + '. Pasirinkite kitas savaites arba mažiau paketų.'); return; }
  st.a = a; st.b = b; showErr('eWeeks', ''); render();
};
$('wAll').onclick = () => {
  let best = [-1, -1], cur = -1;
  for (let i = 0; i <= st.weeks.length; i++) {
    if (i < st.weeks.length && weekOk(i)) { if (cur < 0) cur = i; if (i - cur > best[1] - best[0]) best = [cur, i]; }
    else cur = -1;
  }
  st.a = best[0]; st.b = best[1]; showErr('eWeeks', ''); render();
};
$('wClr').onclick = () => { st.a = st.b = -1; render(); };
function selWeeks() { return st.a < 0 ? [] : st.weeks.slice(st.a, st.b + 1); }
function renderResNote() {
  const n = $('resNote');
  if (CFG.reserveOn && !st.reserved && (CFG.peaks || []).length) {
    n.innerHTML = 'Piko valandomis (' + esc(CFG.peaks.map((p) => p.from + '–' + p.to).join(', ')) + ') politinės reklamos eteris rezervuotas pagal susitarimą, todėl jūsų reklama bus rodoma kitomis valandomis.<small>Užsakytas parodymų skaičius nesikeičia.</small>';
    n.hidden = false;
  } else n.hidden = true;
}
let lastEmail = null;
async function refreshInfo() {
  const em = ($('kEmail').value.trim() || $('pEmail').value.trim()).toLowerCase();
  if (em === lastEmail) return; lastEmail = em;
  try {
    const r = await fetch('/api/politine/info?email=' + encodeURIComponent(em));
    const j = await r.json(); if (!r.ok || !j.weeks) return;
    const keep = selWeeks().map((w) => w.monday);
    st.weeks = j.weeks; st.reserved = !!j.reserved;
    const ia = st.weeks.findIndex((w) => w.monday === keep[0]), ib = st.weeks.findIndex((w) => w.monday === keep[keep.length - 1]);
    if (keep.length && ia >= 0 && ib >= 0) { st.a = ia; st.b = ib; } else { st.a = st.b = -1; }
    render();
  } catch (e) {}
}
$('kEmail').addEventListener('blur', refreshInfo); $('pEmail').addEventListener('blur', refreshInfo);

// ---- file ----
const drop = $('drop'), fileIn = $('file');
drop.onclick = () => fileIn.click();
drop.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.click(); } };
drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('on'); };
drop.ondragleave = () => drop.classList.remove('on');
drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('on'); if (e.dataTransfer.files[0]) pickFile(e.dataTransfer.files[0]); };
fileIn.onchange = () => { if (fileIn.files[0]) pickFile(fileIn.files[0]); fileIn.value = ''; };
let media = null;
function pickFile(f, quiet) {
  showErr('eFile', '');
  const isVid = f.type === 'video/mp4' || /\.mp4$/i.test(f.name);
  const isImg = /^image\/(jpeg|png)$/.test(f.type) || /\.(jpe?g|png)$/i.test(f.name);
  const url = URL.createObjectURL(f);
  const done = (w, h, dur, el) => { st.file = f; st.meta = { kind: isVid ? 'video' : 'image', w, h, dur, url }; media = el || null; renderFile(); render(); paint(); if (!quiet && el) openZoom(); };
  if (!isVid && !isImg) { st.file = f; st.meta = { kind: 'bad', url }; media = null; renderFile(); render(); paint(); return; }
  if (isImg) { const im = new Image(); im.onload = () => done(im.naturalWidth, im.naturalHeight, 0, im); im.onerror = () => done(0, 0, 0, null); im.src = url; }
  else { const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.loop = true; v.playsInline = true; v.onloadeddata = () => { done(v.videoWidth, v.videoHeight, v.duration, v); v.play().then(loop).catch(() => {}); }; v.onerror = () => done(0, 0, NaN, null); v.src = url; }
}
function fileChecks() {
  const m = st.meta, f = st.file; if (!m) return [];
  const out = [];
  if (m.kind === 'bad') { out.push({ c: 'bad', t: 'Formatas', v: 'tik MP4, JPG, PNG' }); return out; }
  out.push({ c: 'ok', t: 'Formatas', v: m.kind === 'video' ? 'MP4' : (/png/i.test(f.type || f.name) ? 'PNG' : 'JPG') });
  if (m.kind === 'video') {
    if (!(m.dur > 0)) out.push({ c: 'bad', t: 'Trukmė', v: 'nepavyko nustatyti' });
    else out.push({ c: m.dur <= 10.05 ? 'ok' : 'bad', t: 'Trukmė iki 10 s', v: (Math.round(m.dur * 10) / 10).toString().replace('.', ',') + ' s' });
  }
  if (m.w && m.h) out.push({ c: m.w === 2160 && m.h === 720 ? 'ok' : 'warn', t: m.w === 2160 && m.h === 720 ? 'Raiška' : 'Rekomenduojama 2160 × 720', v: m.w + ' × ' + m.h });
  const mb = f.size / 1048576;
  const sz = mb < 1 ? Math.max(1, Math.round(f.size / 1024)) + ' KB' : (Math.round(mb * 10) / 10).toString().replace('.', ',') + ' MB';
  out.push({ c: mb <= 100 ? 'ok' : 'bad', t: 'Failo dydis iki 100 MB', v: sz });
  return out;
}
function fileValid() { const c = fileChecks(); return c.length > 0 && !c.some((x) => x.c === 'bad'); }
function renderFile() {
  const m = st.meta, f = st.file;
  if (!m) return;
  const th = m.kind === 'video' ? '<video src="' + m.url + '" muted autoplay loop playsinline></video>' : m.kind === 'image' ? '<img src="' + m.url + '" alt="">' : '';
  drop.className = 'drop has';
  drop.innerHTML = '<div class="fthumb">' + th + '</div><div class="fmeta"><b>' + esc(f.name) + '</b><span>' + (m.kind === 'video' ? 'Vaizdo įrašas' : m.kind === 'image' ? 'Paveikslėlis' : 'Netinkamas failas') + '</span></div><span class="fswap">Keisti</span>';
  const icon = { ok: '✓', warn: '!', bad: '×' };
  const cks = fileChecks();
  const okv = cks.filter((c) => c.c === 'ok').map((c) => esc(c.v) + (/×/.test(c.v) ? ' px' : '')).join(' · ');
  $('checks').innerHTML = (okv ? '<span class="ck ok"><span class="ico">✓</span><span class="lbl2">' + okv + '</span></span>' : '') +
    cks.filter((c) => c.c !== 'ok').map((c) => '<span class="ck ' + c.c + '"><span class="ico">' + icon[c.c] + '</span><span>' + esc(c.t) + ': ' + esc(c.v) + '</span></span>').join('');
  $('shotCap').textContent = m.kind === 'bad' ? 'Jūsų reklama ekrane' : 'Jūsų failas ekrane';
}

// ---- screen preview: our hero mockup (same engine as lib/heromap.js, the order e-mails) ----
// Evening photo + Blender-baked per-pixel UV map of the L-shaped screen (side 0-792 px of the
// 2160x720 template, front 792-2160), bezel layer, light spill on the wall and a soft glow.
const scene = $('scene'), ctx = scene.getContext('2d');
const AD_W = 864, AD_H = 288, FOLD = 792;
const art = document.createElement('canvas'); art.width = 2160; art.height = 720; const pen = art.getContext('2d');
const small = document.createElement('canvas'); small.width = AD_W; small.height = AD_H; const sctx = small.getContext('2d', { willReadFrequently: true });
const glowC = document.createElement('canvas'), gctx = glowC.getContext('2d');
let M = null;
function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
async function loadMockup() {
  const [buf, base, bez, spill] = await Promise.all([fetch('/email/hero_uvmap.bin').then((r) => r.arrayBuffer()), loadImg('/email/hero_base.jpg'), loadImg('/email/hero_bezel.png'), loadImg('/email/hero_spill.png')]);
  const [x0, y0, w, h] = new Int32Array(buf, 0, 4), n = w * h;
  const W = base.naturalWidth, H = base.naturalHeight;
  scene.width = W; scene.height = H; glowC.width = W; glowC.height = H; $('big').width = W; $('big').height = H;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const cc = c.getContext('2d');
  cc.drawImage(base, 0, 0); cc.drawImage(bez, 0, 0);
  const sc = document.createElement('canvas'); sc.width = W; sc.height = H; const scc = sc.getContext('2d'); scc.drawImage(spill, 0, 0);
  const sd = scc.getImageData(0, 0, W, H).data, sp = new Uint8Array(W * H);
  for (let i = 0; i < sp.length; i++) sp[i] = sd[i * 4];
  M = { x0, y0, w, h, u: new Float32Array(buf, 16, n), v: new Float32Array(buf, 16 + n * 4, n), a: new Float32Array(buf, 16 + n * 8, n), base: cc.getImageData(0, 0, W, H), sp, W, H };
  paint();
}
// default creative: "Savivaldos rinkimai 2027" on the 2160x720 template (nothing crosses the corner fold)
function defaultArt() {
  const F = 'Inter, system-ui, -apple-system, Segoe UI, sans-serif';
  pen.fillStyle = '#151310'; pen.fillRect(0, 0, 2160, 720);
  // side face: orange block with the year
  pen.fillStyle = '#e8592b'; pen.fillRect(0, 0, FOLD, 720);
  pen.fillStyle = '#ffffff'; pen.textBaseline = 'alphabetic';
  pen.font = '600 46px ' + F; pen.fillText('Savivaldos', 84, 170); pen.fillText('rinkimai', 84, 228);
  pen.font = '800 250px ' + F; pen.fillText('2027', 70, 560);
  // front face: message, offset to the right for an asymmetric layout
  pen.fillStyle = '#dad6ce'; pen.font = '700 118px ' + F;
  pen.fillText('Jūsų žinutė', 900, 330); pen.fillText('69 m² ekrane', 900, 462);
  pen.fillStyle = '#e8592b'; pen.fillRect(904, 520, 120, 10);
  pen.fillStyle = '#908a81'; pen.font = '500 40px ' + F; pen.fillText('Magic Box LED ekranas', 1060, 538);
  // mandatory political-ad marking, bottom right
  pen.fillStyle = '#6f6961'; pen.font = '500 30px ' + F; const t = 'Politinė reklama · Užsakovas: jūsų pavadinimas';
  pen.fillText(t, 2160 - 70 - pen.measureText(t).width, 660);
}
let raf = 0;
function paint() {
  if (!M) return;
  if (media) pen.drawImage(media, 0, 0, 2160, 720); else defaultArt();
  sctx.imageSmoothingQuality = 'high'; sctx.drawImage(art, 0, 0, AD_W, AD_H);
  const ad = sctx.getImageData(0, 0, AD_W, AD_H).data;
  const out = new ImageData(new Uint8ClampedArray(M.base.data), M.W, M.H), od = out.data;
  const layer = gctx.createImageData(M.W, M.H), ld = layer.data;
  for (let j = 0; j < M.h; j++) for (let i = 0; i < M.w; i++) {
    const k = j * M.w + i, al = M.a[k]; if (al <= 0.0001) continue;
    const fx = Math.min(Math.max(M.u[k] * AD_W - 0.5, 0), AD_W - 1.001), fy = Math.min(Math.max((1 - M.v[k]) * AD_H - 0.5, 0), AD_H - 1.001);
    const ix = fx | 0, iy = fy | 0, dx = fx - ix, dy = fy - iy;
    const p00 = (iy * AD_W + ix) * 4, p10 = p00 + 4, p01 = p00 + AD_W * 4, p11 = p01 + 4;
    const o = ((M.y0 + j) * M.W + M.x0 + i) * 4;
    for (let c = 0; c < 3; c++) {
      const sv = (ad[p00 + c] * (1 - dx) + ad[p10 + c] * dx) * (1 - dy) + (ad[p01 + c] * (1 - dx) + ad[p11 + c] * dx) * dy;
      od[o + c] = od[o + c] * (1 - al) + sv * al; ld[o + c] = sv * al;
    }
    ld[o + 3] = 255;
  }
  // light spill on the wall in the ad's own colour
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < ad.length; i += 4 * 7) { r += ad[i]; g += ad[i + 1]; b += ad[i + 2]; n++; }
  const avg = [r / n, g / n, b / n];
  for (let p = 0; p < M.sp.length; p++) { const m = M.sp[p]; if (!m) continue; const k = (m / 255) * 0.85, o = p * 4; for (let c = 0; c < 3; c++) od[o + c] = 255 - (255 - od[o + c]) * (255 - avg[c] * k) / 255; }
  ctx.putImageData(out, 0, 0);
  // emissive glow
  gctx.putImageData(layer, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.5; ctx.filter = 'blur(18px)'; ctx.drawImage(glowC, 0, 0); ctx.restore();
  if ($('zoom').open) $('big').getContext('2d').drawImage(scene, 0, 0);
}
function loop() { cancelAnimationFrame(raf); if (media && media.tagName === 'VIDEO' && !media.paused) { paint(); raf = requestAnimationFrame(loop); } }
loadMockup().catch(() => {});
function openZoom() { $('zoom').showModal(); paint(); }
$('shot').onclick = openZoom; $('previewBtn').onclick = openZoom;
$('helpBtn').onclick = () => $('help').showModal();

// ---- forms ----
function seg(id, key, after) {
  $(id).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; st[key] = b.dataset.v; [...$(id).children].forEach((x) => x.classList.toggle('on', x === b)); after && after(); };
}
function syncTypes() {
  const org = st.custType === 'org';
  $('cNameL').textContent = org ? 'Pavadinimas' : 'Vardas, pavardė';
  $('cName').placeholder = org ? 'pvz. Visuomeninis rinkimų komitetas „Pavyzdys“' : 'pvz. Vardenis Pavardenis';
  $('cName').autocomplete = org ? 'organization' : 'name';
  $('cCodeL').innerHTML = org ? 'Kodas' : 'Asmens kodas <em class="opt">nebūtina</em>';
  $('pNameL').textContent = st.payType === 'org' ? 'Pavadinimas' : 'Vardas, pavardė';
  $('pCodeL').innerHTML = st.payType === 'org' ? 'Įmonės kodas' : 'Asmens kodas <em class="opt">nebūtina</em>';
}
seg('custType', 'custType', syncTypes); seg('payType', 'payType', syncTypes);
seg('tFund', 'fund', () => { $('tOtherW').hidden = st.fund !== 'other'; if (st.fund === 'other') $('tOther').focus(); });
$('same').onchange = () => { $('payerBox').hidden = $('same').checked; };
$('noteBtn').onclick = () => { $('noteW').hidden = false; $('noteBtn').hidden = true; $('note').focus(); };
document.querySelectorAll('input[name=pay]').forEach((r) => r.addEventListener('change', render));
$('marking').onchange = () => { $('markWrap').classList.remove('bad'); showErr('eMark', ''); render(); };
document.querySelectorAll('.fld input').forEach((el) => el.addEventListener('input', () => { const w = el.closest('.fld'); if (w) w.classList.remove('bad'); }));

function showErr(id, t) { const e = $(id); e.textContent = t; e.classList.toggle('show', !!t); }
function fieldErr(id, t) { const w = $(id).closest('.fld'); w.classList.add('bad'); w.querySelector('.err').textContent = t; return $(id); }
const EMAIL = /^\S+@\S+\.\S+$/;
const v = (id) => $(id).value.trim();

// returns [first bad element, its step] or null
function validate(onlyStep) {
  const want = (k) => onlyStep == null || onlyStep === k;
  document.querySelectorAll('.fld.bad').forEach((w) => w.classList.remove('bad'));
  let first = null, fstep = 0; const mark = (el, k) => { if (!first) { first = el; fstep = k; } };
  if (want(0)) {
    showErr('eWeeks', '');
    const ws = selWeeks();
    if (!ws.length) { showErr('eWeeks', 'Pasirinkite bent vieną savaitę'); mark($('weeks'), 0); }
    else if (ws.some((w) => w.freePacks < st.packs)) { showErr('eWeeks', 'Kai kuriomis pasirinktomis savaitėmis nepakanka vietos ' + st.packs + ' ' + pl(st.packs, 'paketui', 'paketams', 'paketų') + '.'); mark($('weeks'), 0); }
  }
  if (want(1)) {
    showErr('eFile', ''); showErr('eMark', ''); $('markWrap').classList.remove('bad');
    if (!st.file) { showErr('eFile', 'Įkelkite reklamos failą'); mark($('drop'), 1); }
    else if (!fileValid()) { showErr('eFile', 'Failas netinka – pataisykite pažymėtus punktus ir įkelkite iš naujo'); mark($('drop'), 1); }
    if (!$('marking').checked) { $('markWrap').classList.add('bad'); showErr('eMark', 'Pažymėkite – žymėjimas privalomas'); mark($('markWrap'), 1); }
  }
  if (want(2)) {
    const org = st.custType === 'org';
    if (v('cName').length < 2) mark(fieldErr('cName', org ? 'Įrašykite pavadinimą' : 'Įrašykite vardą ir pavardę'), 2);
    const cc = v('cCode').replace(/\s/g, '');
    if (org && !cc) mark(fieldErr('cCode', 'Įrašykite kodą'), 2);
    else if (cc && !/^\d{7,11}$/.test(cc)) mark(fieldErr('cCode', 'Kodas – 7–11 skaitmenų'), 2);
    if (v('cAddr').length < 6) mark(fieldErr('cAddr', 'Įrašykite adresą'), 2);
    if (!$('same').checked) {
      if (v('pName').length < 2) mark(fieldErr('pName', 'Įrašykite mokėtoją'), 2);
      const pc = v('pCode').replace(/\s/g, '');
      if (st.payType === 'org' && !pc) mark(fieldErr('pCode', 'Įrašykite kodą'), 2);
      else if (pc && !/^\d{7,11}$/.test(pc)) mark(fieldErr('pCode', 'Kodas – 7–11 skaitmenų'), 2);
      if (v('pAddr').length < 6) mark(fieldErr('pAddr', 'Įrašykite adresą'), 2);
    }
    if (!EMAIL.test(v('pEmail'))) mark(fieldErr('pEmail', 'Įrašykite el. paštą – čia išsiųsime sąskaitą'), 2);
    const vat = v('pVat').replace(/\s/g, '').toUpperCase();
    if (vat && !/^[A-Z]{2}[0-9A-Z]{8,12}$/.test(vat)) mark(fieldErr('pVat', 'Formatas LT000000000'), 2);
    if (v('tBen').length < 2) mark(fieldErr('tBen', 'Nurodykite kandidatą arba sąrašą'), 2);
    if (st.fund === 'other' && v('tOther').length < 3) mark(fieldErr('tOther', 'Nurodykite finansavimo šaltinį'), 2);
    if (v('kName').length < 2) mark(fieldErr('kName', 'Įrašykite kontaktinį asmenį'), 2);
    if (v('kPhone').replace(/\D/g, '').length < 7) mark(fieldErr('kPhone', 'Įrašykite telefoną'), 2);
    if (!EMAIL.test(v('kEmail'))) mark(fieldErr('kEmail', 'Įrašykite el. paštą'), 2);
  }
  return first ? [first, fstep] : null;
}
function showBad(bad) {
  bad[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (bad[0].tagName === 'INPUT') setTimeout(() => bad[0].focus({ preventScroll: true }), 350);
}

// ---- price + summary ----
function price() {
  const n = selWeeks().length;
  const list = Math.round(st.packs * CFG.packPrice * n * 100) / 100;
  const net = CFG.vatIncluded ? Math.round(list / 1.21 * 100) / 100 : list;
  const gross = CFG.vatIncluded ? list : Math.round(list * 1.21 * 100) / 100;
  return { n, net, gross, vat: Math.round((gross - net) * 100) / 100 };
}
function method() { const r = document.querySelector('input[name=pay]:checked'); return r ? r.value : 'invoice'; }
function ctaText() {
  if (!selWeeks().length) return ['Pasirinkite savaites', 'Pasirinkti savaites'];
  return method() === 'card' ? ['Pereiti prie apmokėjimo', 'Apmokėti'] : ['Užsakyti ir gauti sąskaitą', 'Užsakyti'];
}
function render() {
  renderPacks(); renderWeeks(); renderResNote();
  const ws = selWeeks(), p = price(), perWeek = st.packs * CFG.packPlays;
  $('wSel').textContent = ws.length ? ws.length + ' ' + pl(ws.length, 'savaitė', 'savaitės', 'savaičių') + ' · ' + ltRange(ws[0].from, ws[ws.length - 1].to) : '';
  $('sPlays').textContent = ws.length ? num(perWeek * ws.length) : '—';
  $('sEq').textContent = ws.length ? num(perWeek) + ' per savaitę × ' + ws.length + ' sav.' : 'Pasirinkite savaites';
  $('sPack').textContent = st.packs + ' ' + pl(st.packs, 'paketas', 'paketai', 'paketų') + ' · ' + eur0(st.packs * CFG.packPrice) + ' / sav.';
  $('sDates').textContent = ws.length ? cap(ltRange(ws[0].from, ws[ws.length - 1].to)) : '—';
  $('sNet').textContent = ws.length ? eur(p.net) : '—'; $('sVat').textContent = ws.length ? eur(p.vat) : '—'; $('sGross').textContent = ws.length ? eur(p.gross) : '—';
  $('mTot').textContent = ws.length ? eur(p.gross) : eur0(st.packs * CFG.packPrice) + ' / sav.';
  $('mSub').textContent = ws.length ? num(perWeek * ws.length) + ' parodymų · ' + ws.length + ' sav. · su PVM' : 'Pasirinkite savaites';
  if (!st.busy) { const t = ctaText(); $('send').textContent = t[0]; $('mSend').textContent = t[1]; }
}
document.addEventListener('input', () => { if (!st.busy) render(); });

// ---- next / submit ----
function proceed() {
  if (st.busy) return;
  submit();
}
$('send').onclick = proceed; $('mSend').onclick = proceed;
function prog(pct, t) { $('prog').classList.add('show'); $('progBar').style.width = pct + '%'; $('progSt').textContent = t || ''; }
function busy(on, t) { st.busy = on; $('send').disabled = on; $('mSend').disabled = on; if (on) { $('send').textContent = t; $('mSend').textContent = t; } else render(); }
async function submit() {
  $('msg').textContent = '';
  const bad = validate();
  if (bad) { showBad(bad); return; }
  busy(true, 'Keliama…');
  try {
    const f = st.file;
    const safe = 'portal/politine_' + (v('cName') + '_' + f.name).replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 110);
    prog(5, 'Keliame failą…');
    const up = await upload(safe, f, { access: 'public', handleUploadUrl: '/api/portal/upload', multipart: f.size > 20 * 1048576,
      onUploadProgress: (e) => { const pct = Math.max(5, Math.round(e.percentage != null ? e.percentage : (e.loaded / (e.total || 1)) * 100)); prog(pct, 'Keliame failą… ' + pct + '%'); } });
    prog(100, method() === 'card' ? 'Ruošiame mokėjimą…' : 'Registruojame užsakymą ir išrašome sąskaitą…');
    busy(true, 'Siunčiama…');
    const same = $('same').checked;
    const body = {
      url: up.url, durationSec: st.meta.kind === 'video' ? st.meta.dur : 10, width: st.meta.w || null, height: st.meta.h || null, sizeBytes: f.size,
      packs: st.packs, weeks: selWeeks().map((w) => w.monday), marking: $('marking').checked,
      customerType: st.custType, customer: { name: v('cName'), code: v('cCode'), address: v('cAddr') },
      payerSame: same, payerType: same ? st.custType : st.payType,
      payer: same ? { email: v('pEmail'), vat: v('pVat') } : { name: v('pName'), code: v('pCode'), address: v('pAddr'), email: v('pEmail'), vat: v('pVat') },
      transparency: { election: v('tElect'), beneficiary: v('tBen'), fundingSource: st.fund, fundingOther: v('tOther'), contactName: v('kName'), contactPhone: v('kPhone'), contactEmail: v('kEmail') },
      method: method(), note: v('note'), checks: fileChecks().map((c) => ({ ok: c.c !== 'bad', t: c.t + ': ' + c.v })),
    };
    const r = await fetch('/api/politine/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'Nepavyko pateikti užsakymo');
    if (j.checkoutUrl) { location.href = j.checkoutUrl; return; }
    success({ invoice: true, invoiceUrl: j.invoiceUrl, number: j.invoiceNumber, start: selWeeks()[0].from, email: v('pEmail') });
  } catch (e) {
    $('prog').classList.remove('show');
    $('msg').textContent = (e && e.message) || 'Klaida. Bandykite dar kartą.';
    if (/savait/i.test($('msg').textContent)) { lastEmail = null; refreshInfo(); }
    busy(false);
  }
}

// ---- success ----
function success(o) {
  document.body.classList.remove('hasbar'); $('mbar').hidden = true;
  const start = o.start || CFG.airFrom;
  const inv = o.invoice
    ? (o.invoiceUrl ? '<p>Išankstinę sąskaitą' + (o.number ? ' ' + esc(o.number) : '') + ' išsiuntėme į <b style="color:var(--txt)">' + esc(o.email) + '</b>. Apmokėkite pavedimu, mokėjimo paskirtyje nurodykite sąskaitos numerį.</p><a class="btn" href="' + esc(o.invoiceUrl) + '" target="_blank" rel="noopener">Atsisiųsti sąskaitą (PDF)</a>'
      : '<p>Užsakymą gavome. Išankstinę sąskaitą atsiųsime el. paštu ' + esc(o.email) + ' artimiausiu metu.</p>')
    : '<p>' + (o.paid ? 'Mokėjimas gautas. PVM sąskaitą faktūrą išsiuntėme el. paštu.' : 'Mokėjimas dar neįskaitytas. Jei pinigai nuskaityti, laišką gausite netrukus.') + '</p>';
  $('app').innerHTML = '<div class="card done"><div class="ic">✓</div><h1>' + (o.invoice ? 'Užsakymas gautas' : (o.paid ? 'Apmokėta – ačiū!' : 'Užsakymas gautas')) + '</h1>' + inv +
    '<ol class="tl3"><li class="n"><i>1</i><div><div class="t">Tikriname</div><div class="s">Peržiūrime reklamą, žymėjimą ir skaidrumo informaciją.</div></div></li>' +
    '<li><i>2</i><div><div class="t">Patvirtiname</div><div class="s">Gausite laišką. Jei reikės pataisymų – parašysime.</div></div></li>' +
    '<li><i>3</i><div><div class="t">Rodome nuo ' + esc(ltDay(start)) + '</div><div class="s">Reklama transliuojama pasirinktomis savaitėmis.</div></div></li></ol>' +
    '<a class="btn ghost" href="/">Grįžti į pradžią</a></div>';
  window.scrollTo(0, 0);
}

// ---- pavyzdys: ?pavyzdys=1 fills every field with example data (the order can be submitted) ----
async function demo() {
  const bar = document.createElement('div');
  bar.className = 'demo-bar';
  bar.innerHTML = '<b>Bandomasis užsakymas</b> · laukai užpildyti pavyzdiniais duomenimis, užsakymą galima pateikti. <a href="/portalas/politine">Tuščia forma</a>';
  document.querySelector('.top').after(bar);
  const set = (id, val) => { const el = $(id); if (el) el.value = val; };
  st.packs = 2;
  if (st.weeks.length) { st.a = 0; st.b = Math.min(3, st.weeks.length - 1); }
  try { media = null; defaultArt(); const blob = await new Promise((ok) => art.toBlob(ok, 'image/png')); pickFile(new File([blob], 'savivaldos_rinkimai_2027.png', { type: 'image/png' }), true); } catch (e) {}
  $('marking').checked = true;
  set('cName', 'Visuomeninis rinkimų komitetas „Pavyzdinis Alytus“'); set('cCode', '306123456'); set('cAddr', 'Rotušės a. 1, LT-62504 Alytus');
  $('same').checked = false; $('payerBox').hidden = false;
  set('pName', 'UAB „Pavyzdžio rinkodara“'); set('pCode', '305987654'); set('pVat', 'LT100012345678'); set('pAddr', 'Pulko g. 10, LT-63118 Alytus'); set('pEmail', 'andrius@candyshop.lt');
  set('tBen', 'Vardenis Pavardenis, kandidatas į Alytaus miesto merus'); set('kName', 'Jonas Jonaitis'); set('kPhone', '+370 600 00000'); set('kEmail', 'andrius@candyshop.lt');
  set('note', 'BANDOMASIS UŽSAKYMAS – netransliuoti.'); $('noteW').hidden = false; $('noteBtn').hidden = true;
  render();
}

// ---- returns from Stripe / start ----
const qs = new URLSearchParams(location.search);
if (qs.get('session_id')) {
  $('app').innerHTML = '<div class="card done"><h1>Tikriname mokėjimą…</h1><p>Palaukite kelias sekundes.</p></div>';
  document.body.classList.remove('hasbar'); $('mbar').hidden = true;
  fetch('/api/portal/confirm?session_id=' + encodeURIComponent(qs.get('session_id')))
    .then((r) => r.json()).then((j) => success({ invoice: false, paid: !!(j && j.paid) }))
    .catch(() => success({ invoice: false, paid: false }));
} else {
  if (qs.get('canceled')) {
    $('msg').textContent = 'Mokėjimas atšauktas – užsakymas neapmokėtas. Galite bandyti dar kartą arba pasirinkti pavedimą.';
    if (qs.get('t')) fetch('/api/politine/cancel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: qs.get('t') }) }).then(() => { lastEmail = null; refreshInfo(); }).catch(() => {});
    history.replaceState(null, '', location.pathname);
  }
  syncTypes(); render();
  if (qs.has('pavyzdys')) demo();
}

// ---- address autocomplete (Postit.lt, server-proxied; graceful if no key / over limit) ----
function attachAddr(id) {
  var inp = $(id); if (!inp) return;
  var wrap = inp.parentNode; wrap.style.position = 'relative';
  var box = document.createElement('div'); box.className = 'acbox'; box.hidden = true; wrap.appendChild(box);
  var attr = document.createElement('small'); attr.className = 'acattr'; attr.hidden = true;
  attr.innerHTML = '<a href="https://postit.lt/" target="_blank" rel="noopener" title="Adresų ir pašto kodų paieška">Adresai: Postit.lt</a>'; wrap.appendChild(attr);
  var t, items = [], idx = -1, lastQ = '';
  function close() { box.hidden = true; idx = -1; }
  function draw() { if (!items.length) { close(); return; } box.innerHTML = items.map(function (d, i) { return '<button type="button" class="acit' + (i === idx ? ' on' : '') + '" data-i="' + i + '">' + esc(d.address || '') + (d.city ? '<span>' + esc(d.city) + (d.post_code ? ' \u00b7 LT-' + esc(d.post_code) : '') + '</span>' : '') + '</button>'; }).join(''); box.hidden = false; }
  function pick(d) { if (!d) return; inp.value = (d.address || '') + (d.city ? ', ' + d.city : '') + (d.post_code ? ', LT-' + d.post_code : ''); close(); inp.dispatchEvent(new Event('input', { bubbles: true })); }
  inp.addEventListener('input', function () {
    var v = inp.value.trim(); clearTimeout(t);
    if (v.length < 3) { items = []; close(); return; }
    t = setTimeout(function () {
      if (v === lastQ) return; lastQ = v;
      fetch('/api/portal/address?q=' + encodeURIComponent(v)).then(function (x) { return x.json(); }).then(function (r) {
        if (!r || !r.ok || !r.data || !r.data.length) { items = []; close(); return; }
        attr.hidden = false; items = r.data; idx = -1; draw();
      }).catch(function () { items = []; close(); });
    }, 350);
  });
  box.addEventListener('mousedown', function (e) { var b = e.target.closest('.acit'); if (b) { e.preventDefault(); pick(items[+b.dataset.i]); } });
  inp.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(items.length - 1, idx + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); draw(); }
    else if (e.key === 'Enter') { if (idx >= 0) { e.preventDefault(); pick(items[idx]); } }
    else if (e.key === 'Escape') { close(); }
  });
  inp.addEventListener('blur', function () { setTimeout(close, 150); });
}
attachAddr('cAddr'); attachAddr('pAddr');
</script>
</body></html>`;
