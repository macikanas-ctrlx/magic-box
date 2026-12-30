// /portalas/savivaldybe?k=… — atskira, nemokama savivaldybės informacijos pateikimo nuoroda.
// Rekvizitai iš admin (settings.municipality), be apmokėjimo; viską tvirtina administratorius.
import { readState } from '../../../lib/store';
import { muniCfg } from '../../../lib/political';

export const dynamic = 'force-dynamic';

const HEAD = String.raw`<!doctype html>
<html lang="lt"><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icon.png" type="image/png"><link rel="apple-touch-icon" href="/apple-icon.png"><meta name="viewport" content="width=device-width,initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>Savivaldybės informacija ekrane · Magic Box</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{--bg:#0e0d0c;--card:#151310;--field:#1c1915;--line:#332f29;--txt:#f5f2eb;--mut:#bcb6ab;--acc:#e8592b;--sel:#271914;--ok:#52a878;--bad:#cf5a4c;--warn:#e0974a;--r:16px;--r-sm:10px;--pill:999px;color-scheme:dark}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--bg);color:var(--txt);font:14px/1.45 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
html,body{overflow-x:hidden}
a{color:inherit}
*{scrollbar-width:thin;scrollbar-color:#3a332b transparent}
::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:#2e2923;border-radius:999px;border:2px solid var(--bg)}
.top{height:56px;display:flex;align-items:center;gap:14px;padding:0 20px;border-bottom:1px solid var(--line)}
.brand{font-weight:700;display:flex;align-items:center;gap:9px;text-decoration:none}.brand i{width:12px;height:12px;border-radius:3px;background:var(--acc);display:inline-block}
.top .sp{flex:1}.top .tr{color:var(--mut);font-size:13px}
.wrap{max-width:620px;margin:0 auto;padding:26px 16px 60px}
.ph h1{font-size:22px;margin:0 0 4px;letter-spacing:-.01em;line-height:1.25;font-weight:700}
.ph p{margin:0 0 18px;color:var(--mut);font-size:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;margin-bottom:12px;min-width:0}
h2{font-size:13px;margin:0 0 10px;color:var(--mut);font-weight:600;letter-spacing:.3px;display:flex;align-items:center;gap:8px}
h2 b{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#2a2620;color:var(--txt);font-size:11px;transition:background .3s,color .3s;flex:none}
h2 b.ok{background:var(--ok);color:#0c140f}
.who{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:start}
.who .nm{font-weight:700;font-size:15px;color:var(--txt);word-break:break-word}
.who .rq{color:var(--mut);font-size:13px;margin-top:3px;word-break:break-word}
.chip{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;border:1px solid #2d4a3a;background:#0f1f18;color:var(--ok);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}
.chip i{width:6px;height:6px;border-radius:50%;background:var(--ok);display:inline-block}
@media(max-width:460px){.who{grid-template-columns:1fr}.who .chip{justify-self:start}}
.f{display:grid;gap:10px}.f2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.f2>*{min-width:0}
@media(max-width:360px){.f2{grid-template-columns:1fr}}
.lbl{font-size:12px;color:var(--mut);margin-bottom:3px;display:block}
input[type=text],input[type=email],input[type=tel],input[type=date],input[type=time],input[type=number],textarea{width:100%;min-width:0;background:#1c1915;border:1px solid var(--line);border-radius:8px;color:var(--txt);padding:9px 10px;font:inherit;outline:none;-webkit-appearance:none;appearance:none;min-height:40px}
textarea{resize:vertical;min-height:58px}
input:focus,textarea:focus{border-color:var(--acc);box-shadow:0 0 0 3px rgba(232,89,43,.18)}
input:-webkit-autofill,input:-webkit-autofill:focus{-webkit-text-fill-color:var(--txt);-webkit-box-shadow:0 0 0 40px #1c1915 inset;caret-color:var(--txt)}
input.bad{border-color:var(--bad)!important}
button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.drop{position:relative;border:1.5px dashed #3c352b;border-radius:12px;padding:22px 16px;text-align:center;color:var(--mut);cursor:pointer;background:#1c1915;transition:border-color .15s,background .15s;width:100%;display:block}
.drop:hover{border-color:#5a5249;color:var(--txt)}
.drop.on{border-color:var(--acc);background:#1c1513;color:var(--txt)}
.drop .dz-ic{width:28px;height:28px;color:var(--acc);margin:0 auto 8px;display:block}
.drop .dz-t{color:var(--txt);font-weight:600;font-size:14px}
.drop .dz-s{font-size:12px;margin-top:3px}
.drop.has{display:flex;align-items:center;gap:12px;text-align:left;padding:12px;border-style:solid;border-color:var(--line);background:var(--card)}
.drop.has .fthumb{width:96px;height:32px;border-radius:6px;overflow:hidden;background:#000;flex:none}
.drop.has .fthumb img,.drop.has .fthumb video{width:100%;height:100%;object-fit:cover;display:block}
.drop.has .fmeta{min-width:0;flex:1}
.drop.has .fmeta b{display:block;color:var(--txt);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.drop.has .fmeta span{font-size:12px;color:var(--mut)}
.drop.has .fswap{flex:none;color:var(--acc);font-size:12px;font-weight:600}
.prev{margin-top:10px;aspect-ratio:3/1;border-radius:8px;overflow:hidden;background:#000;border:1px solid var(--line)}
.prev img,.prev video{width:100%;height:100%;object-fit:contain;display:block}
.checks{margin-top:10px;display:grid;gap:6px}
.ck{display:grid;grid-template-columns:22px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:9px;background:#1c1915;border:1px solid var(--line);border-left:3px solid #2a2620;font-size:13px}
.ck .ico{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;background:#2a2620;color:var(--mut)}
.ck .l{color:var(--txt);min-width:0;line-height:1.3}
.ck .v{color:var(--mut);font-variant-numeric:tabular-nums;font-size:12px;white-space:nowrap}
.ck.ok{border-left-color:var(--ok)}.ck.ok .ico{background:#0f261c;color:var(--ok)}
.ck.bad{border-left-color:var(--bad);background:#1a1012}.ck.bad .ico{background:#2a1515;color:var(--bad)}.ck.bad .v{color:var(--bad);font-weight:700}
.ck.warn{border-left-color:var(--warn)}.ck.warn .ico{background:#2a2016;color:var(--warn)}
.seg{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#1c1915;border:1px solid var(--line);border-radius:10px;padding:4px}
.seg button{border:0;border-radius:7px;background:transparent;color:var(--mut);padding:9px 8px;font-weight:600;font-size:13px}
.seg button.on{background:#2a2620;color:var(--txt)}
.hrs{margin-top:10px}
.hrs[hidden]{display:none}
.hint{font-size:12px;color:var(--mut);margin-top:6px}
.chips{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
@media(max-width:460px){.chips{grid-template-columns:repeat(2,1fr)}}
.pc{border:1px solid var(--line);background:#1c1915;color:var(--txt);border-radius:10px;padding:10px 8px;text-align:left;min-width:0;transition:border-color .2s,background .2s}
.pc b{display:block;font-size:16px;font-variant-numeric:tabular-nums}
.pc small{display:block;color:var(--mut);font-size:11px;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pc.on{border-color:var(--acc);background:#1c1513}
.pc:disabled{opacity:.35;cursor:not-allowed}
.own{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;margin-top:10px}
.own span{color:var(--mut);font-size:12px;white-space:nowrap}
.left{margin-top:10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:13px}
.left .k{color:var(--mut)}.left .n{font-weight:600;font-variant-numeric:tabular-nums}
.bar{height:6px;border-radius:999px;background:#2a2620;margin-top:7px;overflow:hidden}
.bar i{display:block;height:100%;background:var(--acc);border-radius:999px;width:0;transition:width .3s}
.agree{display:grid;grid-template-columns:20px 1fr;gap:10px;align-items:start;padding:12px;border:1px solid var(--line);border-radius:10px;background:#1c1915;cursor:pointer;font-size:13px}
.agree input{width:18px;height:18px;margin:1px 0 0;accent-color:var(--acc)}
.agree.need{border-color:var(--bad)}
.btn{width:100%;padding:13px;border:0;border-radius:10px;background:var(--acc);color:#fff;font-weight:700;font-size:15px;margin-top:12px}
.btn:disabled{opacity:.45;cursor:not-allowed}
.msg{margin-top:10px;font-size:13px;color:var(--mut)}
.msg.err{color:var(--bad)}
.prog{margin-top:10px;display:none}
.prog.show{display:block}
.prog .pb{height:6px;border-radius:999px;background:#2a2620;overflow:hidden}
.prog .pb i{display:block;height:100%;width:0;background:var(--acc);transition:width .2s}
.prog .ps{font-size:12px;color:var(--mut);margin-top:6px}
.done{text-align:left}
.done .ic{width:44px;height:44px;border-radius:50%;background:#0f261c;color:var(--ok);display:grid;place-items:center;margin-bottom:12px}
.done h1{font-size:20px;margin:0 0 6px;line-height:1.3}
.done p{color:var(--mut);margin:0 0 14px}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:16px 0}
.st{border:1px solid var(--line);border-radius:10px;padding:10px;background:#1c1915;min-width:0}
.st .n{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;background:#2a2620;color:var(--mut);margin-bottom:6px}
.st.now{border-color:var(--acc)}.st.now .n{background:var(--acc);color:#fff}
.st b{display:block;font-size:13px}.st small{display:block;color:var(--mut);font-size:11px;margin-top:2px;line-height:1.35}
.lnk{display:inline-flex;align-items:center;justify-content:center;width:100%;padding:12px;border-radius:10px;border:1px solid var(--line);background:#1c1915;color:var(--txt);font-weight:600;text-decoration:none}
.lnk:hover{border-color:#3c352b}
.again{margin-top:8px;background:transparent;border:0;color:var(--mut);font-size:13px;text-decoration:underline;width:100%;padding:8px}
.bad-card{max-width:420px;margin:60px auto;text-align:left}
.bad-card h1{font-size:20px;margin:0 0 6px}
.bad-card p{color:var(--mut);margin:0}
[hidden]{display:none!important}
</style></head><body>
<header class="top"><a class="brand" href="/"><i></i>Magic Box</a><span class="sp"></span><span class="tr">Savivaldybei</span></header>
`;

const BAD = HEAD + String.raw`<main class="wrap"><div class="card bad-card"><h1>Nuoroda negalioja</h1><p>Ši nuoroda nebeaktyvi. Paprašykite naujos nuorodos Magic Box komandos: info@3dalytus.lt.</p></div></main></body></html>`;

const PAGE = HEAD + String.raw`<main class="wrap">
<section id="form">
  <div class="ph"><h1>Savivaldybės informacija ekrane</h1><p>Įkelkite nepolitinę informaciją, pasirinkite, kada ją rodyti, ir pateikite. Prieš transliaciją ją peržiūrės administratorius.</p></div>

  <div class="card">
    <div class="who"><div><div class="nm" id="coName"></div><div class="rq" id="coReq"></div></div><span class="chip"><i></i>Nemokamai · tvirtina administratorius</span></div>
  </div>

  <div class="card">
    <h2><b id="s1">1</b>Turinys</h2>
    <div class="f">
      <div><label class="lbl" for="title">Pavadinimas</label><input type="text" id="title" maxlength="100" placeholder="Pvz. Miesto šventė birželio 1 d."></div>
      <div>
        <input type="file" id="file" accept="video/mp4,image/jpeg,image/png" hidden>
        <button type="button" class="drop" id="drop">
          <svg class="dz-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7 9l5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>
          <div class="dz-t">Įkelkite failą</div><div class="dz-s">MP4, JPG arba PNG · 2160 × 720 px · iki 100 MB</div>
        </button>
        <div class="prev" id="prev" hidden></div>
        <div class="checks" id="checks"></div>
      </div>
    </div>
  </div>

  <div class="card">
    <h2><b id="s2">2</b>Kada rodyti</h2>
    <div class="f">
      <div class="f2">
        <div><label class="lbl" for="start">Nuo</label><input type="date" id="start"></div>
        <div><label class="lbl" for="end">Iki</label><input type="date" id="end"></div>
      </div>
      <div class="seg" id="seg"><button type="button" data-m="all" class="on">Visą dieną</button><button type="button" data-m="hours">Pasirinktos valandos</button></div>
      <div class="hrs" id="hrs" hidden>
        <div class="f2">
          <div><label class="lbl" for="hFrom">Nuo</label><input type="time" id="hFrom" value="07:00" step="900"></div>
          <div><label class="lbl" for="hTo">Iki</label><input type="time" id="hTo" value="20:00" step="900"></div>
        </div>
        <div class="hint" id="hrsHint"></div>
      </div>
    </div>
  </div>

  <div class="card">
    <h2><b id="s3">3</b>Kiek kartų per savaitę</h2>
    <div class="chips" id="chips"></div>
    <div class="own"><input type="number" id="ownPpw" min="1" step="1" inputmode="numeric" placeholder="Kitas skaičius"><span>parodymų / sav.</span></div>
    <div class="left"><span class="k" id="leftK">Šią savaitę liko</span><span class="n" id="leftN">—</span></div>
    <div class="bar"><i id="leftBar"></i></div>
    <div class="hint" id="ppwHint"></div>
  </div>

  <div class="card">
    <h2><b id="s4">4</b>Kontaktai</h2>
    <div class="f">
      <div><label class="lbl" for="cName">Kontaktinis asmuo</label><input type="text" id="cName" maxlength="80" autocomplete="name"></div>
      <div class="f2">
        <div><label class="lbl" for="email">El. paštas</label><input type="email" id="email" maxlength="120" autocomplete="email"></div>
        <div><label class="lbl" for="phone">Telefonas</label><input type="tel" id="phone" maxlength="40" autocomplete="tel" placeholder="+370 600 00000"></div>
      </div>
      <div><label class="lbl" for="note">Pastaba administratoriui (nebūtina)</label><textarea id="note" maxlength="500"></textarea></div>
      <label class="agree" id="agreeBox"><input type="checkbox" id="agree"><span>Patvirtinu, kad tai nepolitinė informacija</span></label>
    </div>
    <button type="button" class="btn" id="send" disabled>Pateikti tvirtinti</button>
    <div class="prog" id="prog"><div class="pb"><i id="progBar"></i></div><div class="ps" id="progSt"></div></div>
    <div class="msg" id="msg"></div>
  </div>
</section>

<section id="ok" hidden>
  <div class="card done">
    <div class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
    <h1>Gauta. Peržiūrėsime ir patvirtinsime prieš transliaciją.</h1>
    <p id="okSum"></p>
    <div class="steps">
      <div class="st now"><div class="n">1</div><b>Tikriname</b><small>Peržiūrime turinį ir datas</small></div>
      <div class="st"><div class="n">2</div><b>Patvirtiname</b><small>Gausite laišką</small></div>
      <div class="st"><div class="n">3</div><b>Rodome</b><small>Ekrane pasirinktu laiku</small></div>
    </div>
    <a class="lnk" id="acc" href="/portalas/paskyra">Atidaryti paskyrą</a>
    <button type="button" class="again" id="again">Pateikti dar vieną</button>
  </div>
</section>
</main>
<script type="module">
import { upload } from 'https://esm.sh/@vercel/blob@1.1.1/client';
const CFG = __CFG__;
const $ = (id) => document.getElementById(id);
let INFO = { weeklyLimit: CFG.weeklyLimit || 0, used: [], today: CFG.today, openHour: 6, closeHour: 24, maxDays: 93 };
let FILE = null, META = null, PPW = null, MODE = 'all', BUSY = false;

function addDays(d, n) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function weekday(d) { const w = new Date(d + 'T12:00:00Z').getUTCDay(); return w === 0 ? 7 : w; }
function mondayOf(d) { return addDays(d, 1 - weekday(d)); }
function diff(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
function fmt(n) { return Number(n || 0).toLocaleString('lt-LT'); }
function niceDate(d) { const m = ['sausio', 'vasario', 'kovo', 'balandžio', 'gegužės', 'birželio', 'liepos', 'rugpjūčio', 'rugsėjo', 'spalio', 'lapkričio', 'gruodžio']; const x = new Date(d + 'T12:00:00Z'); return m[x.getUTCMonth()] + ' ' + x.getUTCDate() + ' d.'; }
function hNum(v) { const m = /^(\d{1,2}):(\d{2})$/.exec(v || ''); return m ? Number(m[1]) + Number(m[2]) / 60 : null; }
function pad(n) { return (n < 10 ? '0' : '') + n; }

// company card (pre-filled, read only)
const co = CFG.company || {};
$('coName').textContent = co.name || 'Savivaldybė';
$('coReq').textContent = [co.code ? 'Įm. k. ' + co.code : '', co.address || ''].filter(Boolean).join(' · ') || 'Rekvizitai įvesti administratoriaus';
$('cName').value = (CFG.contact && CFG.contact.name) || '';
$('phone').value = (CFG.contact && CFG.contact.phone) || '';
$('email').value = co.email || '';

// dates
const today = INFO.today;
$('start').min = today; $('start').value = today;
$('end').min = today; $('end').value = addDays(today, 6);
function fixEnd() {
  const s = $('start').value;
  if (s) { $('end').min = s; $('end').max = addDays(s, (INFO.maxDays || 93) - 1); }
  if (s && $('end').value && $('end').value < s) $('end').value = s;
  if (s && $('end').value && diff(s, $('end').value) + 1 > (INFO.maxDays || 93)) $('end').value = addDays(s, (INFO.maxDays || 93) - 1);
}
$('start').addEventListener('change', () => { fixEnd(); refresh(); });
$('end').addEventListener('change', () => { fixEnd(); refresh(); });

// hours
$('seg').querySelectorAll('button').forEach((b) => b.onclick = () => {
  MODE = b.dataset.m;
  $('seg').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  $('hrs').hidden = MODE !== 'hours';
  refresh();
});
$('hFrom').addEventListener('input', refresh); $('hTo').addEventListener('input', refresh);
function hoursVal() {
  if (MODE !== 'hours') return { hours: null };
  const a = hNum($('hFrom').value), b = hNum($('hTo').value);
  if (a == null || b == null) return { error: 'Įrašykite valandas' };
  if (b <= a) return { error: 'Pabaigos laikas turi būti vėlesnis už pradžią' };
  if (a < INFO.openHour || b > INFO.closeHour) return { error: 'Ekranas veikia ' + pad(INFO.openHour) + ':00–' + pad(INFO.closeHour) + ':00' };
  return { hours: [[a, b]] };
}

// weekly limit
function usedFor(monday) { const w = (INFO.used || []).find((x) => x.monday === monday); return w ? w.plays : 0; }
function weeksTouched(s, e) {
  const out = [];
  if (!s || !e || e < s) return out;
  for (let m = mondayOf(s); m <= e; m = addDays(m, 7)) {
    const sun = addDays(m, 6), a = s > m ? s : m, b = e < sun ? e : sun;
    out.push({ monday: m, days: diff(a, b) + 1, used: usedFor(m) });
  }
  return out;
}
function limits() {
  const L = Number(INFO.weeklyLimit) || 0;
  const ws = weeksTouched($('start').value, $('end').value || $('start').value);
  if (!ws.length) { const u = usedFor(mondayOf(today)); return { L, left: Math.max(0, L - u), allowed: Math.max(0, L - u), many: false }; }
  let left = L, allowed = L;
  for (const w of ws) {
    const l = Math.max(0, L - w.used);
    left = Math.min(left, l);
    // plays counted pro rata by days in that week: round(ppw * days / 7) <= l
    allowed = Math.min(allowed, Math.floor(((l + 0.5) * 7) / w.days - 1e-9));
  }
  return { L, left, allowed: Math.max(0, Math.min(L, allowed)), many: ws.length > 1 };
}
function renderChips() {
  const { L, left, allowed, many } = limits();
  const opts = [...new Set([100, 300, 600, L].filter((x) => x > 0 && x <= L))].sort((a, b) => a - b);
  const box = $('chips'); box.innerHTML = '';
  opts.forEach((n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pc' + (PPW === n ? ' on' : '');
    b.disabled = n > allowed;
    b.innerHTML = '<b>' + fmt(n) + '</b><small>' + (n === L ? 'limitas · ' : '') + '≈ ' + fmt(Math.round(n / 7)) + ' per dieną</small>';
    b.onclick = () => { PPW = n; $('ownPpw').value = ''; refresh(); };
    box.appendChild(b);
  });
  if (!opts.length) box.innerHTML = '<div class="hint">Savaitės limitas nenustatytas. Susisiekite su administratoriumi.</div>';
  $('ownPpw').max = String(allowed || 1);
  $('leftK').textContent = many ? 'Pasirinktomis savaitėmis liko' : 'Šią savaitę liko';
  $('leftN').textContent = fmt(left) + ' iš ' + fmt(L);
  $('leftBar').style.width = (L ? Math.round(100 * (L - left) / L) : 100) + '%';
  if (PPW && PPW > allowed) $('ppwHint').textContent = 'Daugiausia galima ' + fmt(allowed) + ' parodymų / sav. pasirinktomis datomis.';
  else if (!allowed) $('ppwHint').textContent = 'Pasirinktomis datomis limitas išnaudotas. Pasirinkite kitas datas.';
  else $('ppwHint').textContent = '';
}
$('ownPpw').addEventListener('input', () => { const v = Math.round(Number($('ownPpw').value)); PPW = v > 0 ? v : null; refresh(); });

// file
$('drop').onclick = () => $('file').click();
['dragenter', 'dragover'].forEach((ev) => $('drop').addEventListener(ev, (e) => { e.preventDefault(); $('drop').classList.add('on'); }));
['dragleave', 'drop'].forEach((ev) => $('drop').addEventListener(ev, (e) => { e.preventDefault(); $('drop').classList.remove('on'); }));
$('drop').addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) pick(f); });
$('file').addEventListener('change', () => { const f = $('file').files[0]; if (f) pick(f); });
function esc(x) { return String(x).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])); }
function readMeta(f) {
  return new Promise((res) => {
    const url = URL.createObjectURL(f);
    if (/^image\//.test(f.type)) { const im = new Image(); im.onload = () => res({ url, kind: 'image', w: im.naturalWidth, h: im.naturalHeight, dur: 10 }); im.onerror = () => res({ url, kind: 'image', w: 0, h: 0, dur: 10 }); im.src = url; }
    else { const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.onloadedmetadata = () => res({ url, kind: 'video', w: v.videoWidth, h: v.videoHeight, dur: v.duration }); v.onerror = () => res({ url, kind: 'video', w: 0, h: 0, dur: 0 }); v.src = url; }
  });
}
async function pick(f) {
  if (!/^(video\/mp4|image\/jpeg|image\/png)$/.test(f.type)) { FILE = null; META = null; $('checks').innerHTML = ck('bad', 'Formatas', f.type || 'nežinomas', 'Tinka MP4, JPG arba PNG'); refresh(); return; }
  FILE = f; META = await readMeta(f);
  const d = $('drop'); d.classList.add('has');
  d.innerHTML = '<span class="fthumb">' + (META.kind === 'image' ? '<img alt="" src="' + META.url + '">' : '<video muted playsinline src="' + META.url + '"></video>') + '</span><span class="fmeta"><b>' + esc(f.name) + '</b><span>' + (META.w ? META.w + ' × ' + META.h + ' px · ' : '') + (META.kind === 'video' ? (Math.round(META.dur * 10) / 10) + ' s · ' : '') + (f.size / 1048576).toFixed(1) + ' MB</span></span><span class="fswap">Keisti</span>';
  const pv = $('prev'); pv.hidden = false;
  pv.innerHTML = META.kind === 'image' ? '<img alt="" src="' + META.url + '">' : '<video muted playsinline autoplay loop src="' + META.url + '"></video>';
  const rows = [];
  const sizeOk = META.w === 2160 && META.h === 720;
  rows.push(ck(sizeOk ? 'ok' : 'warn', 'Raiška', META.w ? META.w + ' × ' + META.h : '—', sizeOk ? '' : 'Rekomenduojama 2160 × 720 px'));
  if (META.kind === 'video') rows.push(ck(META.dur && META.dur <= 20.5 ? 'ok' : 'warn', 'Trukmė', META.dur ? (Math.round(META.dur * 10) / 10) + ' s' : '—', META.dur && META.dur <= 20.5 ? '' : 'Rekomenduojama iki 20 s'));
  else rows.push(ck('ok', 'Rodymo trukmė', '10 s', ''));
  rows.push(ck(f.size <= 100 * 1048576 ? 'ok' : 'bad', 'Dydis', (f.size / 1048576).toFixed(1) + ' MB', f.size <= 100 * 1048576 ? '' : 'Daugiausia 100 MB'));
  $('checks').innerHTML = rows.join('');
  refresh();
}
function ck(cls, l, v, sub) { return '<div class="ck ' + cls + '"><span class="ico">' + (cls === 'ok' ? '✓' : cls === 'bad' ? '!' : '•') + '</span><span class="l">' + esc(l) + (sub ? '<br><span style="color:var(--mut);font-size:12px">' + esc(sub) + '</span>' : '') + '</span><span class="v">' + esc(v) + '</span></div>'; }

// form state
function missing() {
  const out = [];
  if (!$('title').value.trim()) out.push('pavadinimą');
  if (!FILE) out.push('failą');
  else if (FILE.size > 100 * 1048576) out.push('mažesnį failą (iki 100 MB)');
  const s = $('start').value, e = $('end').value || s;
  if (!s || s < today || e < s) out.push('datas');
  const h = hoursVal(); if (h.error) out.push('valandas');
  const { allowed } = limits();
  if (!PPW || PPW > allowed) out.push('parodymų skaičių');
  if (!/^\S+@\S+\.\S+$/.test($('email').value.trim())) out.push('el. paštą');
  if (!$('agree').checked) out.push('patvirtinimą, kad informacija nepolitinė');
  return out;
}
function refresh() {
  renderChips();
  const h = hoursVal();
  $('hrsHint').textContent = MODE === 'hours' ? (h.error || 'Rodysime kasdien ' + $('hFrom').value + '–' + $('hTo').value) : '';
  $('s1').classList.toggle('ok', !!FILE && !!$('title').value.trim());
  $('s2').classList.toggle('ok', !!$('start').value && !h.error);
  $('s3').classList.toggle('ok', !!PPW && PPW <= limits().allowed);
  $('s4').classList.toggle('ok', /^\S+@\S+\.\S+$/.test($('email').value.trim()) && $('agree').checked);
  const m = missing();
  $('send').disabled = BUSY || m.length > 0;
  if (!BUSY) { $('msg').className = 'msg'; $('msg').textContent = m.length ? 'Liko nurodyti: ' + m.join(', ') + '.' : ''; }
}
['title', 'email', 'cName', 'phone'].forEach((id) => $(id).addEventListener('input', refresh));
$('agree').addEventListener('change', () => { $('agreeBox').classList.remove('need'); refresh(); });

function showProg(p, t) { $('prog').classList.add('show'); $('progBar').style.width = p + '%'; $('progSt').textContent = t || ''; }
function hideProg() { $('prog').classList.remove('show'); $('progBar').style.width = '0'; }

$('send').onclick = async () => {
  if (missing().length) { refresh(); return; }
  BUSY = true; const b = $('send'); b.disabled = true; b.textContent = 'Keliama…'; $('msg').textContent = '';
  try {
    const f = FILE;
    const safe = 'portal/savivaldybe_' + ($('title').value.trim() + '_' + f.name).replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 110);
    showProg(6, 'Keliam failą…');
    const r = await upload(safe, f, { access: 'public', handleUploadUrl: '/api/portal/upload', multipart: f.size > 20 * 1048576,
      onUploadProgress: (e) => { const p = Math.max(6, Math.round(e.percentage != null ? e.percentage : (e.loaded / (e.total || 1)) * 100)); showProg(p, 'Keliam failą… ' + p + '%'); } });
    showProg(100, 'Registruojam pateikimą…');
    const h = hoursVal();
    const body = { k: CFG.k, title: $('title').value.trim(), url: r.url, kind: META.kind, durationSec: Math.round(META.dur || 10), width: META.w || null, height: META.h || null, sizeBytes: f.size,
      start: $('start').value, end: $('end').value || $('start').value, playsPerWeek: PPW, hours: h.hours, email: $('email').value.trim(), contactName: $('cName').value.trim(), phone: $('phone').value.trim(), note: $('note').value.trim(), nonPolitical: $('agree').checked === true };
    const res = await fetch('/api/savivaldybe/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || 'Nepavyko pateikti');
    hideProg();
    $('okSum').textContent = body.title + ' · ' + niceDate(body.start) + (body.end !== body.start ? ' – ' + niceDate(body.end) : '') + ' · ' + fmt(body.playsPerWeek) + ' parodymų / sav.' + (h.hours ? ' · ' + $('hFrom').value + '–' + $('hTo').value : ' · visą dieną');
    if (j.account) $('acc').href = j.account;
    $('form').hidden = true; $('ok').hidden = false; window.scrollTo(0, 0);
  } catch (e) {
    hideProg();
    $('msg').className = 'msg err'; $('msg').textContent = (e && e.message) || 'Nepavyko pateikti';
    loadInfo();
  } finally {
    BUSY = false; b.textContent = 'Pateikti tvirtinti'; refresh();
  }
};
$('again').onclick = () => { location.reload(); };

async function loadInfo() {
  try {
    const r = await fetch('/api/savivaldybe/info?k=' + encodeURIComponent(CFG.k), { cache: 'no-store' });
    if (r.ok) { const j = await r.json(); INFO = { ...INFO, ...j }; fixEnd(); refresh(); }
  } catch (e) {}
}
fixEnd(); refresh(); loadInfo();
</script>
</body></html>`;

export async function GET(req) {
  const k = new URL(req.url).searchParams.get('k') || '';
  let cfg = null;
  try { cfg = muniCfg(await readState()); } catch (e) {}
  const ok = !!(cfg && cfg.enabled && cfg.key && k === cfg.key);
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  if (!ok) return new Response(BAD, { status: 403, headers });
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vilnius', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const data = { k, company: cfg.company, contact: cfg.contact, weeklyLimit: Number(cfg.weeklyLimit) || 0, today };
  const safe = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return new Response(PAGE.replace('__CFG__', () => safe), { headers });
}
