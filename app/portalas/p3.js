export const JS = String.raw`<script type="module">
import { upload } from 'https://esm.sh/@vercel/blob@1.1.1/client';

var CFG = __CFG__;
var $ = function (id) { return document.getElementById(id); };
var num = function (n) { return new Intl.NumberFormat('lt-LT').format(n); };
var cash = function (n) { return new Intl.NumberFormat('lt-LT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + ' \u20ac'; };
var esc = function (x) { return String(x).replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }); };

var tiers = (CFG.pkg && CFG.pkg.tiers) || CFG.tiers || [1200, 1800, 3600];
var prices = (CFG.pkg && CFG.pkg.prices) || CFG.prices || {};
var durations = [1, 2, 4, 8];
var tier = tiers.indexOf(1800) >= 0 ? 1800 : tiers[0];
var duration = 1;
// Carry the selection from the landing calculator via URL query (tier + weeks).
// Non-sensitive; validated against allowed options; price is always computed from config, never the URL.
try {
  var qp0 = new URLSearchParams(location.search);
  var qTier = Number(qp0.get('tier'));
  if (tiers.indexOf(qTier) >= 0) tier = qTier;
  var qWeeks = Number(qp0.get('weeks'));
  if (durations.indexOf(qWeeks) >= 0) duration = qWeeks;
} catch (e) {}
var start = null;              // Date (local midnight)
var current = null;            // local Image/HTMLVideoElement for flat preview + dims
var url = null;                // local objectURL
var uploaded = null;           // { url, w, h, dur, size } once on blob
var uploading = false;
var fmeta = null;              // { name, kind, w, h, dur, size } local file meta
var WHO = 'company';
var availFree = true, availSeq = 0;
var PROMO = null, PROMO_OK = null;
try { PROMO = new URLSearchParams(location.search).get('kodas'); if (PROMO) { PROMO = PROMO.toUpperCase(); sessionStorage.setItem('a3d_promo', PROMO); } else { PROMO = sessionStorage.getItem('a3d_promo'); } } catch (e) {}

// ---------- dates ----------
var today = new Date(); today.setHours(0, 0, 0, 0);
var month = new Date(today.getFullYear(), today.getMonth(), 1);
function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
function endDate() { return start ? add(start, duration * 7 - 1) : null; }
function isoOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dateFmt(d) { return d.toLocaleDateString('lt-LT', { month: 'short', day: 'numeric' }); }
function niceIso(iso) { var p = iso.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
function periodName() { return start ? (dateFmt(start) + ' \u2013 ' + dateFmt(endDate())) : 'Nepasirinkta'; }
function startIso() { return start ? isoOf(start) : ''; }
function endIso() { return start ? isoOf(endDate()) : ''; }

// ---------- packages + duration ----------
function weekly(t) { return prices[t] != null ? prices[t] : null; }
var pp = tiers.map(function (t) {
  var b = document.createElement('button'); b.className = 'card'; b.type = 'button';
  b.onclick = function () { tier = t; sync(); };
  $('pp').appendChild(b); return b;
});
var dd = durations.map(function (d) {
  var b = document.createElement('button'); b.type = 'button'; b.textContent = d + ' sav.';
  b.onclick = function () { duration = d; sync(); };
  $('dur').appendChild(b); return b;
});

// ---------- calendar ----------
function calendar() {
  var y = month.getFullYear(), m = month.getMonth();
  $('month').textContent = y + ' m. ' + month.toLocaleDateString('lt-LT', { month: 'long' });
  $('prev').disabled = month <= new Date(today.getFullYear(), today.getMonth(), 1);
  var end = endDate();
  var head = ['Pr', 'An', 'Tr', 'Kt', 'Pn', '\u0160t', 'Sk'].map(function (x) { return '<span>' + x + '</span>'; }).join('');
  var lead = (new Date(y, m, 1).getDay() + 6) % 7;
  $('days').innerHTML = head + '<span></span>'.repeat(lead);
  var count = new Date(y, m + 1, 0).getDate();
  for (var i = 1; i <= count; i++) {
    var d = new Date(y, m, i), b = document.createElement('button'); b.type = 'button'; b.textContent = i;
    b.disabled = d < today;
    if (start && end && d >= start && d <= end) {
      b.className = (+d === +start) ? 'end first' : (+d === +end ? 'end last' : 'in');
    }
    (function (dd2) { b.onclick = function () { start = dd2; sync(); }; })(d);
    $('days').appendChild(b);
  }
  $('range').textContent = start ? (periodName() + ' \u00b7 ' + (duration * 7) + ' d.') : 'Pasirinkite pradžios dieną';
}
$('prev').onclick = function () { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); calendar(); };
$('after').onclick = function () { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); calendar(); };
$('calClear').onclick = function () { start = null; sync(); };

// ---------- availability ----------
function checkAvail() {
  var el = $('avail');
  if (!start || !tier) { availFree = true; el.textContent = ''; return; }
  el.innerHTML = '<span style="color:var(--m)">Tikrinamos laisvos datos\u2026</span>';
  var seq = ++availSeq;
  fetch('/api/portal/availability?position=visas&tier=' + tier + '&start=' + startIso() + '&end=' + endIso())
    .then(function (x) { return x.json(); })
    .then(function (r) {
      if (seq !== availSeq) return;
      if (r.error) { availFree = true; el.textContent = ''; validate(); return; }
      availFree = !!r.free;
      el.innerHTML = r.free
        ? '<span style="color:var(--ok)">\u2713 Šios datos laisvos</span>'
        : '<span style="color:var(--bad)">\u2715 Šios datos užimtos \u2013 pasirinkite kitas arba susisiekite su mumis</span>';
      validate();
    })
    .catch(function () { if (seq === availSeq) { availFree = true; el.textContent = ''; validate(); } });
}

// ---------- bill ----------
function money(t, wk) { var w = weekly(t); return w == null ? null : Math.round(w * wk); }
function billRows(forFinal) {
  var wk = duration, base = money(tier, wk) || 0;
  var disc = forFinal ? discounted(base) : null;           // discounted NET base (prices are be PVM)
  var net = disc != null ? disc : base;
  var vat = Math.round(net * 0.21 * 100) / 100;
  var gross = Math.round((net + vat) * 100) / 100;
  var rows = [
    ['Paketas', num(tier) + ' transliacijų / sav.'],
    ['Laikotarpis', periodName()],
    ['Trukmė', wk + ' sav.'],
    ['Iš viso transliacijų', num(tier * wk)],
    ['Suma be PVM', cash(net)],
    ['PVM (21 %)', cash(vat)]
  ];
  if (disc != null) rows.push(['Nuolaida \u00b7 ' + PROMO_OK.code, '\u2212' + cash(base - disc)]);
  rows.push(['Iš viso su PVM', cash(gross), true]);
  return rows.map(function (r) {
    return '<div class="billrow' + (r[2] ? ' total' : '') + '">' + r[0] + '<b>' + r[1] + '</b></div>';
  }).join('');
}
function renderSum() {
  var wk = duration, net = money(tier, wk) || 0, vat = Math.round(net * 0.21 * 100) / 100, gross = Math.round((net + vat) * 100) / 100;
  $('sPlays').textContent = num(tier * wk);
  $('sEq').textContent = start ? (wk + ' sav. \u00b7 ' + cash(money(tier, 1) || 0) + ' / sav. be PVM') : 'Pasirinkite datas';
  $('sPack').textContent = num(tier) + ' / sav.';
  $('sDates').textContent = start ? periodName() : '\u2014';
  $('sNet').textContent = cash(net);
  $('sVat').textContent = cash(vat);
  $('sGross').textContent = cash(gross);
}
function discounted(total) {
  if (!PROMO_OK) return null;
  if (PROMO_OK.fixedEur != null) return PROMO_OK.fixedEur;
  if (PROMO_OK.percent) return Math.round(total * (100 - PROMO_OK.percent)) / 100;
  return null;
}

function sync() {
  pp.forEach(function (b, i) {
    var t = tiers[i], w = weekly(t);
    b.setAttribute('aria-pressed', String(tier === t));
    var bars = '';
    for (var k = 0; k < tiers.length; k++) bars += '<span class="' + (k <= i ? 'on' : '') + '" style="height:' + (5 + k * 3.5) + 'px"></span>';
    b.innerHTML = '<i class="dot"></i><span class="d" aria-hidden="true">' + bars + '</span><strong>' + num(t) + '</strong>'
      + '<small>transliacijų / sav.</small>'
      + '<b>' + (w != null ? num(Math.round(w * duration)) + ' \u20ac' : '\u2014') + '</b>'
      + '<small class="pb">' + (w != null ? cash(w / t) + ' / transliacija' : '') + '</small>';
  });
  dd.forEach(function (b, i) { b.setAttribute('aria-pressed', String(duration === durations[i])); });
  calendar();
  renderSum();
  $('legend').textContent = current ? 'Jūsų reklama \u00b7 69 m\u00b2' : 'Pavyzdys \u00b7 69 m\u00b2';
  // continue button label / flow state
  var c = $('continue');
  c.textContent = !start ? 'Pasirinkti pradžią \u2192' : (!current ? 'Įkelti reklamą \u2192' : 'Pildyti duomenis \u2192');
  if (start) checkAvail(); else { availFree = true; $('avail').textContent = ''; }
  drawFlat();
  try {
    if (!new URLSearchParams(location.search).get('t')) {
      var u = new URL(location.href); u.searchParams.set('tier', tier); u.searchParams.set('weeks', duration);
      history.replaceState(null, '', u);
    }
  } catch (e) {}
  if (!$('final').hidden) refreshFinal();
  validate();
}

$('continue').onclick = function () {
  if (!start) { $('plan').scrollIntoView({ block: 'start' }); return; }
  if (!current) { $('upload').scrollIntoView({ block: 'start' }); return; }
  $('billing').scrollIntoView({ block: 'start' });
};

// ---------- preview: upload + real building + flat safe-zones ----------
var stripeCanvas = $('stripe').querySelector('canvas');
var fc = stripeCanvas.getContext('2d');
var frame;
function drawFlat() {
  cancelAnimationFrame(frame);
  if (!current) { $('stripe').classList.remove('loaded'); fc.clearRect(0, 0, 1680, 560); return; }
  fc.fillStyle = '#111'; fc.fillRect(0, 0, 1680, 560);
  var w = current.videoWidth || current.naturalWidth, h = current.videoHeight || current.naturalHeight;
  if (w && h) { var k = Math.min(1680 / w, 560 / h); fc.drawImage(current, (1680 - w * k) / 2, (560 - h * k) / 2, w * k, h * k); }
  $('stripe').classList.add('loaded');
  if (current.tagName === 'VIDEO' && !current.paused) frame = requestAnimationFrame(drawFlat);
}
function mode(flat) {
  $('facade').setAttribute('aria-pressed', String(!flat));
  $('safe').setAttribute('aria-pressed', String(flat));
  $('photo').hidden = flat; $('flat').hidden = !flat;
}
$('facade').onclick = function () { mode(false); };
$('safe').onclick = function () { mode(true); };

function showProg(pct, txt) { $('prog').classList.add('show'); $('progBar').style.width = (pct == null ? 6 : pct) + '%'; $('progSt').textContent = txt || ''; }
function hideProg() { $('prog').classList.remove('show'); $('progBar').style.width = '0'; $('progSt').textContent = ''; }

var DROP_EMPTY = '<svg class="dz-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M12 4l-4 4M12 4l4 4"/><path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg><div class="dz-t">Nutempkite failą čia</div><div class="dz-s">MP4, JPG ar PNG \u00b7 arba spauskite pasirinkti</div>';
function showErr(t) { var e = $('eFile'); e.textContent = t || ''; e.classList.toggle('show', !!t); }
function clean() {
  cancelAnimationFrame(frame);
  if (current && current.pause) try { current.pause(); } catch (e) {}
  if (url) URL.revokeObjectURL(url);
  current = null; url = null; uploaded = null; uploading = false; fmeta = null;
  fc.clearRect(0, 0, 1680, 560); $('stripe').classList.remove('loaded');
  hideProg(); showErr(''); renderFile();
  zoomPending = false; $('facadeImg').src = '/hero-loop.jpg'; $('facadeSk').classList.add('off');
}

$('pick').onclick = function () { $('file').click(); };
$('pick').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file').click(); } };
$('pick').ondragover = function (e) { e.preventDefault(); $('pick').classList.add('on'); };
$('pick').ondragleave = function () { $('pick').classList.remove('on'); };
$('pick').ondrop = function (e) { e.preventDefault(); $('pick').classList.remove('on'); loadAd(e.dataTransfer.files[0]); };
$('file').onchange = function (e) { loadAd(e.target.files[0]); e.target.value = ''; };
var zoomPending = false;
function openZoom() { var z = $('zoom'); if (!z || !z.showModal) return; $('zoomImg').src = $('facadeImg').src; if (!z.open) z.showModal(); }
$('previewBtn').onclick = openZoom;
var zb = $('zoomBtn'); if (zb) zb.onclick = function (e) { e.stopPropagation(); openZoom(); };
$('photo').onclick = openZoom;
$('photo').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openZoom(); } };

function fileChecks() {
  var m = fmeta; if (!m) return [];
  if (m.kind === 'bad') return [{ c: 'bad', t: 'Formatas', v: 'tik MP4, JPG, PNG' }];
  var out = [{ c: 'ok', t: 'Formatas', v: m.kind === 'video' ? 'MP4' : (/\.png$/i.test(m.name) ? 'PNG' : 'JPG') }];
  if (m.kind === 'video') {
    if (!(m.dur > 0)) out.push({ c: 'bad', t: 'Trukmė', v: 'nepavyko nustatyti' });
    else out.push({ c: m.dur <= 10.05 ? 'ok' : 'bad', t: 'Trukmė iki 10 s', v: (Math.round(m.dur * 10) / 10).toString().replace('.', ',') + ' s' });
  }
  if (m.w && m.h) out.push({ c: m.w === 2160 && m.h === 720 ? 'ok' : 'warn', t: m.w === 2160 && m.h === 720 ? 'Raiška' : 'Rekomenduojama 2160 \u00d7 720', v: m.w + ' \u00d7 ' + m.h });
  var mb = m.size / 1048576;
  var sz = mb < 1 ? Math.max(1, Math.round(m.size / 1024)) + ' KB' : (Math.round(mb * 10) / 10).toString().replace('.', ',') + ' MB';
  out.push({ c: mb <= 100 ? 'ok' : 'bad', t: 'Failo dydis iki 100 MB', v: sz });
  return out;
}
function renderFile() {
  var d = $('pick');
  if (!fmeta) { d.className = 'drop'; d.innerHTML = DROP_EMPTY; $('checks').innerHTML = ''; return; }
  var isVid = fmeta.kind === 'video';
  var th = isVid ? '<video src="' + url + '" muted autoplay loop playsinline></video>' : fmeta.kind === 'image' ? '<img src="' + url + '" alt="">' : '';
  d.className = 'drop has';
  d.innerHTML = '<div class="fthumb">' + th + '</div><div class="fmeta"><b>' + esc(fmeta.name) + '</b><span>' + (isVid ? 'Vaizdo įrašas' : fmeta.kind === 'image' ? 'Paveikslėlis' : 'Netinkamas failas') + '</span></div><span class="fswap">Keisti</span>';
  var icon = { ok: '\u2713', warn: '!', bad: '\u00d7' };
  var cks = fileChecks();
  var okv = cks.filter(function (c) { return c.c === 'ok'; }).map(function (c) { return esc(c.v) + (/\u00d7/.test(c.v) ? ' px' : ''); }).join(' \u00b7 ');
  $('checks').innerHTML = (okv ? '<span class="ck ok"><span class="ico">\u2713</span><span class="lbl2">' + okv + '</span></span>' : '') +
    cks.filter(function (c) { return c.c !== 'ok'; }).map(function (c) { return '<span class="ck ' + c.c + '"><span class="ico">' + icon[c.c] + '</span><span>' + esc(c.t) + ': ' + esc(c.v) + '</span></span>'; }).join('');
}

function loadAd(f) {
  if (!f) return;
  showErr('');
  var isVid = f.type === 'video/mp4' || /\.mp4$/i.test(f.name);
  var isImg = /^image\/(jpeg|png)$/.test(f.type) || /\.(jpe?g|png)$/i.test(f.name);
  if ((!isVid && !isImg) || f.size > 1e8) { clean(); fmeta = { name: f.name, kind: 'bad', size: f.size }; renderFile(); showErr('Pasirinkite JPG, PNG arba MP4 iki 100 MB.'); return; }
  clean();
  var m = isVid ? document.createElement('video') : new Image();
  if (isVid) { m.muted = true; m.loop = true; m.playsInline = true; }
  var uri = URL.createObjectURL(f);
  m.onerror = function () { URL.revokeObjectURL(uri); showErr('Nepavyko atidaryti failo.'); };
  m[isVid ? 'onloadeddata' : 'onload'] = function () {
    current = m; url = uri;
    var w = m.videoWidth || m.naturalWidth, h = m.videoHeight || m.naturalHeight;
    var dur = isVid ? (m.duration || 0) : 0;
    fmeta = { name: f.name, kind: isVid ? 'video' : 'image', w: w, h: h, dur: dur, size: f.size };
    renderFile();
    if (isVid) { m.play().then(drawFlat).catch(function () {}); }
    sync();
    uploadFile(f, w, h, Math.round(dur || 10));
  };
  m.src = uri;
}

function uploadFile(f, w, h, dur) {
  uploading = true; uploaded = null;
  $('facadeSk').classList.remove('off'); $('facadeSk').innerHTML = '<span>Ruošiama peržiūra ant pastato\u2026</span>';
  var safeName = 'portal/' + (($('buyer').value.trim() || 'klientas') + '_visas_' + f.name).replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120);
  showProg(8, 'Keliamas failas\u2026');
  upload(safeName, f, {
    access: 'public', handleUploadUrl: '/api/portal/upload', multipart: f.size > 20 * 1048576,
    onUploadProgress: function (e) { var pct = Math.max(8, Math.round(e.percentage != null ? e.percentage : (e.loaded / (e.total || 1)) * 100)); showProg(pct, 'Keliamas failas\u2026 ' + pct + '%'); }
  }).then(function (r) {
    uploading = false; uploaded = { url: r.url, w: w, h: h, dur: dur, size: f.size };
    showProg(100, 'Įkelta'); setTimeout(hideProg, 700);
    var img = $('facadeImg');
    img.onload = function () { $('facadeSk').classList.add('off'); if (zoomPending) { zoomPending = false; openZoom(); } };
    img.onerror = function () { zoomPending = false; $('facadeSk').innerHTML = '<span>Vaizdo paruošti nepavyko</span>'; };
    zoomPending = true;
    img.src = '/api/portal/preview?u=' + encodeURIComponent(r.url);
    validate();
  }).catch(function (err) {
    uploading = false; uploaded = null; hideProg();
    $('facadeSk').classList.add('off');
    showErr('Įkelti nepavyko: ' + (err && err.message ? err.message : 'bandykite dar kartą'));
    validate();
  });
}

// ---------- billing ----------
function customer(org) {
  WHO = org ? 'company' : 'person';
  $('business').setAttribute('aria-pressed', String(org));
  $('person').setAttribute('aria-pressed', String(!org));
  $('clientLbl').textContent = org ? 'Įmonės pavadinimas' : 'Vardas ir pavardė';
  $('buyer').autocomplete = org ? 'organization' : 'name';
  $('codeRow').hidden = !org; $('vatRow').hidden = !org; $('addrRow').hidden = !org;
  $('aNoRow').hidden = !org; $('aZipRow').hidden = !org; $('aCityRow').hidden = !org;
  $('final').hidden = true;
  validate();
}
$('business').onclick = function () { customer(true); };
$('person').onclick = function () { customer(false); };

function missing() {
  var co = WHO === 'company';
  var code = $('code').value.replace(/\s/g, ''), vat = $('vat').value.replace(/\s/g, '').toUpperCase();
  var m = [];
  if (!current) m.push('įkelkite reklamos failą');
  else if (!uploaded) m.push(uploading ? 'palaukite, kol įkeliamas failas' : 'įkelkite failą iš naujo');
  if (!start) m.push('rodymo laikotarpis');
  if (!availFree) m.push('pasirinktos datos užimtos');
  if ($('buyer').value.trim().length < 3) m.push(co ? 'įmonės pavadinimas' : 'vardas ir pavardė');
  if (co && !/^\d{7,9}$/.test(code)) m.push('įmonės kodas (7\u20139 skaitmenys)');
  if (co && vat && !/^[A-Z]{2}[0-9A-Z]{8,12}$/.test(vat)) m.push('PVM kodas (pvz. LT100000000000)');
  if (co && ($('aStreet').value.trim().length < 3 || !$('aNo').value.trim())) m.push('įmonės adresas');
  if (!/^\S+@\S+\.\S+$/.test($('email').value.trim())) m.push('el. paštas');
  return m;
}
function validate() {
  var m = missing();
  var ready = m.length === 0;
  $('pay').disabled = !ready;
  $('review').disabled = false;
  var mm = $('msg');
  if (!$('final').hidden) { mm.textContent = ''; }
  return ready;
}
['buyer', 'code', 'vat', 'aStreet', 'aNo', 'aZip', 'aCity', 'email', 'phone'].forEach(function (id) {
  $(id).oninput = validate;
  $(id).addEventListener('blur', function () { if (!$('final').hidden) refreshFinal(); });
});

$('review').onclick = function () {
  var m = missing();
  if (m.length) { $('msg').className = 'msg bad'; $('msg').textContent = 'Liko užpildyti: ' + m.join(', '); return; }
  $('msg').textContent = '';
  openFinal();
};
function whoLine() {
  var co = WHO === 'company';
  return (co ? 'Įmonė' : 'Pirkėjas') + ': ' + ($('buyer').value.trim() || '\u2014')
    + (co && $('code').value.trim() ? ' \u00b7 kodas ' + $('code').value.trim() : '')
    + ($('email').value.trim() ? ' \u00b7 ' + $('email').value.trim() : '');
}
function refreshFinal() {
  $('who').textContent = whoLine();
  $('finalBill').innerHTML = billRows(true);
}
function openFinal() {
  if (PROMO && !PROMO_OK) { $('promoBox').hidden = false; $('promo').value = PROMO; applyPromo(true); }
  else { $('promoBox').hidden = false; }
  refreshFinal();
  $('final').hidden = false;
  $('final').scrollIntoView({ block: 'nearest' });
  validate();
}
$('editPlan').onclick = function (e) { e.preventDefault(); $('plan').scrollIntoView({ block: 'start' }); };

// promo
function applyPromo(silent) {
  var c = $('promo').value.trim().toUpperCase(); var mm = $('promoMsg');
  if (!c) { PROMO_OK = null; mm.textContent = ''; refreshFinal(); return; }
  mm.className = 'msg'; mm.textContent = 'Tikrinama\u2026';
  fetch('/api/portal/promo?c=' + encodeURIComponent(c)).then(function (x) { return x.json(); }).then(function (r) {
    if (!r.ok) throw new Error();
    PROMO_OK = { code: r.code, fixedEur: r.fixedEur, percent: r.percent }; PROMO = r.code;
    try { sessionStorage.setItem('a3d_promo', r.code); } catch (e) {}
    mm.className = 'msg ok'; mm.textContent = '\u2713 Kodas pritaikytas'; refreshFinal();
  }).catch(function () {
    PROMO_OK = null; PROMO = null; try { sessionStorage.removeItem('a3d_promo'); } catch (e) {}
    mm.className = 'msg bad'; mm.textContent = silent ? '' : 'Toks kodas negalioja'; refreshFinal();
  });
}
$('promoApply').onclick = function () { applyPromo(false); };
$('promo').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); applyPromo(false); } };

// ---------- checkout ----------
function payload() {
  var co = WHO === 'company';
  return {
    url: uploaded.url, position: 'visas', tier: tier,
    client: $('buyer').value.trim(), email: $('email').value.trim(), phone: $('phone').value.trim(),
    start: startIso(), end: endIso(), note: $('note').value.trim(),
    buyerType: co ? 'company' : 'person',
    company: co
      ? { name: $('buyer').value.trim(), code: $('code').value.trim(), vat: $('vat').value.trim().toUpperCase(), address: fullAddr(), email: $('email').value.trim() }
      : { name: $('buyer').value.trim(), email: $('email').value.trim(), person: true },
    promo: (PROMO_OK && PROMO_OK.code) || PROMO || undefined,
    width: uploaded.w, height: uploaded.h, durationSec: Math.round(uploaded.dur || 10), sizeBytes: uploaded.size,
    checks: [{ ok: uploaded.w === 2160 && uploaded.h === 720, t: 'Raiška ' + uploaded.w + '\u00d7' + uploaded.h }]
  };
}
$('pay').onclick = function () {
  if (!validate()) { $('payMsg').className = 'msg bad'; $('payMsg').textContent = 'Užpildykite trūkstamus laukus.'; return; }
  var b = $('pay'); b.disabled = true; var old = b.textContent; b.textContent = 'Kuriamas mokėjimas\u2026'; $('payMsg').textContent = '';
  fetch('/api/portal/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload()) })
    .then(function (x) { return x.json(); })
    .then(function (res) {
      if (!res.ok || !res.checkoutUrl) throw new Error(res.error || 'Nepavyko sukurti mokėjimo');
      location.href = res.checkoutUrl;
    })
    .catch(function (e) { b.disabled = false; b.textContent = old; $('payMsg').className = 'msg bad'; $('payMsg').textContent = String(e.message || e); });
};

// ---------- return from Stripe ----------
function fillDone(o) {
  var paid = !!o.paid;
  $('portal').classList.add('paying'); $('done').classList.add('show');
  $('doneTitle').textContent = paid ? 'Ačiū! Apmokėjimas gautas' : (o.pending ? 'Tikriname mokėjimą\u2026' : 'Užsakymas gautas');
  $('doneSub').textContent = paid
    ? ('Patvirtinimą ir PVM sąskaitą faktūrą išsiuntėme' + (o.email ? ' į ' + o.email : ' el. paštu') + '. Reklamą peržiūrėsime per 1 darbo dieną.')
    : (o.pending ? 'Jei suma buvo nurašyta, netrukus viską patvirtinsime.' : 'Peržiūrėsime per 1 darbo dieną ir susisieksime.');
  var badge = $('doneBadge'); badge.textContent = paid ? 'Apmokėta' : 'Laukia patvirtinimo'; badge.className = 'badge' + (paid ? ' ok' : '');
  var total = o.total || 0;
  $('doneBill').innerHTML = [
    ['Įmonė', o.client || ''],
    ['Paketas', o.tier ? (num(o.tier) + ' transliacijų / sav.') : ''],
    ['Rodymo datos', o.start ? (niceIso(o.start) + (o.end && o.end !== o.start ? ' \u2013 ' + niceIso(o.end) : '')) : 'Suderinsime su jumis'],
    ['Suma', total ? (cash(total) + (paid ? ' \u00b7 apmokėta' : '')) : '']
  ].filter(function (r) { return r[1]; }).map(function (r, i, a) { return '<div class="billrow' + (i === a.length - 1 ? ' total' : '') + '">' + r[0] + '<b>' + esc(r[1]) + '</b></div>'; }).join('');
  var img = $('doneImg'); var src = o.hero || (o.url ? '/api/portal/preview?u=' + encodeURIComponent(o.url) : '');
  if (src) { img.onload = function () { $('doneSk').classList.add('off'); }; img.onerror = function () { $('doneSk').classList.add('off'); }; img.src = src; } else { $('doneSk').classList.add('off'); }
  var acc = o.account || o.statusUrl;
  $('doneActs').innerHTML = (acc ? '<a class="btn fill" href="' + acc + '">' + (o.account ? 'Sekti paskyroje' : 'Sekti būseną') + '</a>' : '')
    + (o.account ? '' : '<a class="btn" href="/portalas/paskyra">Mano paskyra</a>')
    + '<a class="btn" href="/portalas">Pateikti dar vieną</a>';
  window.scrollTo(0, 0);
}
(function () {
  var qp = new URLSearchParams(location.search); var sid = qp.get('session_id'); var t = qp.get('t');
  if (!sid || !t) return;
  var su = '/portalas/busena?t=' + encodeURIComponent(t);
  fillDone({ pending: true, statusUrl: su });
  fetch('/api/portal/confirm?session_id=' + encodeURIComponent(sid)).then(function (x) { return x.json(); }).then(function (r) {
    try { history.replaceState(null, '', '/portalas'); } catch (e) {}
    return fetch('/api/portal/status?t=' + encodeURIComponent(t)).then(function (x) { return x.json(); }).catch(function () { return {}; }).then(function (d) {
      var p = d.payment || {};
      fillDone({ paid: r && r.paid, pending: !(r && r.paid), client: d.client, tier: p.tier || d.tier, start: d.start, end: d.end, email: p.email || d.email, total: p.totalEur || (p.amount ? p.amount / 100 : 0), url: d.url, hero: r && r.hero, statusUrl: su, account: r && r.account });
    });
  }).catch(function () { fillDone({ pending: true, statusUrl: su }); });
})();

// ---------- address autocomplete (Postit.lt) — fills street + city + postal code; house number entered manually ----------
function fullAddr() {
  var s = $('aStreet') ? $('aStreet').value.trim() : '';
  var n = $('aNo') ? $('aNo').value.trim() : '';
  var c = $('aCity') ? $('aCity').value.trim() : '';
  var z = $('aZip') ? $('aZip').value.trim() : '';
  var line = (s + (n ? ' ' + n : '')).trim();
  if (c) line += (line ? ', ' : '') + c;
  if (z) line += (line ? ', ' : '') + (/^lt-/i.test(z) ? z : 'LT-' + z);
  return line;
}
function attachAddr() {
  var inp = $('aStreet'); if (!inp) return;
  var wrap = inp.parentNode; wrap.style.position = 'relative';
  var box = document.createElement('div'); box.className = 'acbox'; box.hidden = true; wrap.appendChild(box);
  var attr = document.createElement('small'); attr.className = 'acattr'; attr.hidden = true;
  attr.innerHTML = '<a href="https://postit.lt/" target="_blank" rel="noopener" title="Adresų ir pašto kodų paieška">Adresai: Postit.lt</a>'; wrap.appendChild(attr);
  var t, items = [], idx = -1, lastQ = '';
  function close() { box.hidden = true; idx = -1; }
  function draw() { if (!items.length) { close(); return; } box.innerHTML = items.map(function (d, i) { return '<button type="button" class="acit' + (i === idx ? ' on' : '') + '" data-i="' + i + '">' + esc(d.street || d.address || '') + '<span>' + esc(d.city || '') + (d.post_code ? ' \u00b7 LT-' + esc(d.post_code) : '') + '</span></button>'; }).join(''); box.hidden = false; }
  function pick(d) { if (!d) return; inp.value = d.street || d.address || ''; if ($('aCity') && d.city) $('aCity').value = d.city; if ($('aZip') && d.post_code) $('aZip').value = d.post_code; close(); if (typeof validate === 'function') validate(); var no = $('aNo'); if (no) no.focus(); }
  inp.addEventListener('input', function () {
    var v = inp.value.trim(); clearTimeout(t);
    if (v.length < 3) { items = []; close(); return; }
    t = setTimeout(function () {
      var city = ($('aCity') && $('aCity').value.trim()) || '';
      var key = v + '|' + city;
      if (key === lastQ) return; lastQ = key;
      fetch('/api/portal/address?q=' + encodeURIComponent(v) + (city ? '&city=' + encodeURIComponent(city) : '')).then(function (x) { return x.json(); }).then(function (r) {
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
attachAddr();

// ---------- company autofill (Kontoros.lt, server-proxied; fills name/code/VAT; graceful if down/over-limit) ----------
function attachCompany() {
  var fName = $('buyer'), fCode = $('code'), fVat = $('vat');
  if (!fName) return;
  function fillFromPick(d) {
    if (!d) return;
    if (fName) fName.value = d.name || '';
    if (fCode && d.code) fCode.value = d.code;
    if (fVat && d.vat_code) fVat.value = d.vat_code;
    if (typeof validate === 'function') validate();
    if (typeof refreshFinal === 'function' && $('final') && !$('final').hidden) refreshFinal();
  }
  function mount(inp) {
    var wrap = inp.parentNode; wrap.style.position = 'relative';
    var box = document.createElement('div'); box.className = 'acbox'; box.hidden = true; wrap.appendChild(box);
    var t, items = [], idx = -1, lastQ = '';
    function close() { box.hidden = true; idx = -1; }
    function draw() { if (!items.length) { close(); return; } box.innerHTML = items.map(function (d, i) { return '<button type="button" class="acit' + (i === idx ? ' on' : '') + '" data-i="' + i + '">' + esc(d.name || '') + '<span>' + esc(d.code || '') + (d.vat_code ? ' \u00b7 PVM ' + esc(d.vat_code) : '') + '</span></button>'; }).join(''); box.hidden = false; }
    inp.addEventListener('input', function () {
      if (WHO !== 'company') { close(); return; }
      var v = inp.value.trim(); clearTimeout(t);
      if (v.length < 2) { items = []; close(); return; }
      t = setTimeout(function () {
        if (v === lastQ) return; lastQ = v;
        fetch('/api/portal/company?q=' + encodeURIComponent(v)).then(function (x) { return x.json(); }).then(function (r) {
          if (!r || !r.ok || !r.data || !r.data.length) { items = []; close(); return; }
          items = r.data; idx = -1; draw();
        }).catch(function () { items = []; close(); });
      }, 350);
    });
    box.addEventListener('mousedown', function (e) { var b = e.target.closest('.acit'); if (b) { e.preventDefault(); fillFromPick(items[+b.dataset.i]); } });
    inp.addEventListener('keydown', function (e) { if (box.hidden) return; if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(items.length - 1, idx + 1); draw(); } else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); draw(); } else if (e.key === 'Enter') { if (idx >= 0) { e.preventDefault(); fillFromPick(items[idx]); } } else if (e.key === 'Escape') { close(); } });
    inp.addEventListener('blur', function () { setTimeout(close, 150); });
  }
  mount(fName); if (fCode) mount(fCode);
}
attachCompany();

sync();
mode(false);
// Land on the upload/preview zone when linked from the landing hero (preview without ordering).
if (location.hash === '#upload') { setTimeout(function () { var u = $('upload'); if (u) u.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 350); }
</script>
</body></html>`;
