export const Q6 = String.raw`    hideProg();
    b.disabled = false; b.textContent = 'Užsakyti';
    openPay(r, f);
  } catch (e) { hideProg(); b.disabled = false; b.textContent = 'Užsakyti'; $('msg').innerHTML = '<span style="color:var(--bad)">Nepavyko: ' + esc(String(e.message || e)) + '</span>'; }
};

// ---------- payment step ----------
let PROMO = null;
try { PROMO = new URLSearchParams(location.search).get('kodas'); if (PROMO) sessionStorage.setItem('a3d_promo', PROMO); else PROMO = sessionStorage.getItem('a3d_promo'); } catch (e) {}
let PENDING = null;
function weeksSel() {
  const s = $('start').value, e = $('end').value || s;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return 1;
  const a = new Date(s + 'T00:00:00Z'), b = /^\d{4}-\d{2}-\d{2}$/.test(e) ? new Date(e + 'T00:00:00Z') : a;
  const days = Math.round((b - a) / 86400000) + 1; return Math.max(1, Math.ceil(days / 7));
}
function orderPayload() {
  const f = PENDING.f;
  return { url: PENDING.r.url, position: pos, tier: tier, client: $('client').value, email: $('email').value, phone: $('phone').value, start: $('start').value, end: $('end').value, note: $('note').value, buyerType: WHO, company: WHO === 'person' ? { name: $('client').value.trim(), email: $('email').value.trim(), person: true } : { name: $('client').value.trim(), code: $('coCode').value.trim(), vat: $('coVat').value.trim().toUpperCase(), address: $('coAddr').value.trim(), email: $('email').value.trim() }, promo: (PROMO_OK && PROMO_OK.code) || PROMO || undefined, width: ownFile.w, height: ownFile.h, durationSec: Math.round(ownFile.dur || 10), sizeBytes: f.size, checks: checks.map((c) => ({ ok: c.ok, t: c.t + ' ' + c.v })) };
}
function eur(n) { return (Math.round(n * 100) / 100).toLocaleString('lt-LT', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; }
function wkTxt(wk) { return wk + (wk === 1 ? ' savaitė' : (wk % 10 === 0 || (wk > 10 && wk < 20) ? ' savaičių' : ' savaitės')); }
function kvRows(rows) { return rows.filter((r) => r[1]).map((r) => '<div class="r"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join(''); }
function showScene(imgId, skId, src, zoom) {
  const im = $(imgId), sk = $(skId); if (!im || !src) return;
  im.classList.remove('on'); im.classList.toggle('zoom', !!zoom); sk.classList.remove('off');
  im.onload = () => { im.classList.add('on'); sk.classList.add('off'); };
  im.onerror = () => { sk.innerHTML = '<span>Vaizdo paruošti nepavyko</span>'; };
  im.src = src;
}
function previewUrl(u) { return u ? '/api/portal/preview?u=' + encodeURIComponent(u) : ''; }
function datesTxt(s, e) { return s ? (niceDate(s) + (e && e !== s ? ' – ' + niceDate(e) : '')) : 'Suderinsime su jumis'; }
function openPay(r, f) {
  PENDING = { r, f };
  let thumb = ''; try { drawContent(tx, false); thumb = tex.toDataURL('image/jpeg', 0.82); } catch (e) {}
  $('payThumb').src = thumb;
  $('payFile').textContent = f.name;
  showScene('payScene', 'paySk', previewUrl(r.url), true);
  if (!thumb && r.url && !/\.(mp4|mov|webm)(\?|$)/i.test(r.url)) thumb = r.url;
  $('payThumb').src = thumb;
  const wk = weeksSel(), wp = pkgPriceVal() || 0, total = Math.round(wp * wk);
  $('payRows').innerHTML = kvRows([
    ['Paketas', esc(tier + ' parodymų / sav.')],
    ['Ekranas', 'Visas · L forma'],
    ['Rodymo datos', esc(datesTxt($('start').value, $('end').value))],
    ['Trukmė', wkTxt(wk)],
    [WHO === 'person' ? 'Pirkėjas' : 'Įmonė', esc($('client').value.trim())],
    ['Įmonės kodas', WHO === 'person' ? '' : esc($('coCode').value.trim())],
    ['PVM kodas', WHO === 'person' ? '' : esc($('coVat').value.trim().toUpperCase())],
    ['Adresas', WHO === 'person' ? '' : esc($('coAddr').value.trim())],
    ['El. paštas', esc($('email').value.trim())]
  ]);
  $('payCalc').textContent = eur(wp) + ' × ' + wkTxt(wk);
  $('payCalcV').textContent = eur(total);
  PAY_LIST = total; payTotals();
  if (PROMO && !PROMO_OK) { $('promo').value = PROMO.toUpperCase(); $('promoBox').classList.add('open'); applyPromo(true); }
  if ($('coName')) { $('coName').value = $('client').value.trim(); $('coEmail').value = $('email').value.trim(); }
  $('pay').classList.add('show'); window.scrollTo(0, 0); $('pay').scrollTop = 0;
}
// ---------- discount code (on the payment summary) ----------
let PAY_LIST = 0, PROMO_OK = null;
function payTotals() {
  let total = PAY_LIST;
  if (PROMO_OK) total = PROMO_OK.fixedEur != null ? PROMO_OK.fixedEur : PROMO_OK.percent ? Math.round(PAY_LIST * (100 - PROMO_OK.percent)) / 100 : PAY_LIST;
  $('payDiscRow').style.display = PROMO_OK ? '' : 'none';
  if (PROMO_OK) { $('payDiscL').textContent = 'Nuolaida · ' + PROMO_OK.code; $('payDisc').textContent = '−' + eur(PAY_LIST - total); }
  $('payVat').textContent = eur(total - total / 1.21);
  $('payTotal').textContent = eur(total); $('payCardAmt').textContent = eur(total); $('mTotal').textContent = eur(total);
}
async function applyPromo(silent) {
  const c = $('promo').value.trim().toUpperCase(); const m = $('promoMsg');
  if (!c) { PROMO_OK = null; m.textContent = ''; payTotals(); return; }
  m.className = 'msg'; m.textContent = 'Tikrinama…';
  try {
    const r = await fetch('/api/portal/promo?c=' + encodeURIComponent(c)).then((x) => x.json());
    if (!r.ok) throw new Error();
    PROMO_OK = { code: r.code, fixedEur: r.fixedEur, percent: r.percent }; PROMO = r.code;
    try { sessionStorage.setItem('a3d_promo', r.code); } catch (e) {}
    m.className = 'msg ok'; m.textContent = '✓ Kodas pritaikytas';
  } catch (e) { PROMO_OK = null; PROMO = null; try { sessionStorage.removeItem('a3d_promo'); } catch (er) {} m.className = 'msg bad'; m.textContent = silent ? '' : 'Toks kodas negalioja'; }
  payTotals();
}
$('promoOpen').onclick = () => { $('promoBox').classList.add('open'); $('promo').focus(); };
$('promoApply').onclick = () => applyPromo(false);
$('promo').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); applyPromo(false); } };
$('mPay').onclick = () => $('payCard').click();
$('payBack').onclick = () => { $('pay').classList.remove('show'); };

$('payCard').onclick = async () => {
  const btn = $('payCard'); btn.disabled = true; const old = btn.innerHTML; btn.textContent = 'Kuriamas mokėjimas…'; $('payMsg').textContent = '';
  try {
    const res = await fetch('/api/portal/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(orderPayload()) }).then((x) => x.json());
    if (!res.ok || !res.checkoutUrl) throw new Error(res.error || 'Nepavyko');
    location.href = res.checkoutUrl;
  } catch (e) { btn.disabled = false; btn.innerHTML = old; $('payMsg').innerHTML = '<span style="color:var(--bad)">' + esc(String(e.message || e)) + '</span>'; }
};
function timeline(paid, inv, start) {
  const st = start ? 'Nuo ' + niceDate(start) + ' pagal grafiką' : 'Datą suderinsime su jumis';
  const items = [
    [paid ? 'd' : (inv ? 'n' : 'd'), paid ? 'Apmokėta' : (inv ? 'Laukiame apmokėjimo' : 'Užsakymas gautas'), paid ? 'Patvirtinimą ir PVM sąskaitą išsiuntėme el. paštu' : (inv ? 'Sąskaitą atsiųsime el. paštu' : 'Gavome jūsų reklamą')],
    ['n', 'Tikriname', 'Peržiūrėsime reklamą per 1 darbo dieną'],
    ['', 'Patvirtiname', 'Gausite laišką. Jei reikės pataisyti failą – parašysime'],
    ['', 'Rodome ekrane', st]
  ];
  return items.map((x, i) => '<li class="' + x[0] + '"><i>' + (x[0] === 'd' ? '✓' : i + 1) + '</i><div><div class="t">' + x[1] + '</div><div class="s">' + x[2] + '</div></div></li>').join('');
}
function doneActs(url, acc) {
  $('doneActs').innerHTML = (url ? '<a class="primary" href="' + url + '">' + (acc ? 'Sekti užsakymą paskyroje' : 'Sekti užsakymo būseną') + '</a>' : '') + (acc ? '' : '<a class="ghost" href="/portalas/paskyra">Mano paskyra</a>') + '<button class="ghost" id="again">Pateikti dar vieną reklamą</button>';
  $('again').onclick = () => { location.href = '/portalas'; };
}
function fillDone(o) {
  const paid = o.paid, inv = o.inv;
  $('doneTitle').textContent = paid ? 'Ačiū! Apmokėjimas gautas' : (inv ? 'Ačiū! Užsakymas gautas' : 'Užsakymas gautas');
  $('doneSub').textContent = paid ? ('Patvirtinimą ir PVM sąskaitą išsiuntėme' + (o.email ? ' į ' + o.email : ' el. paštu') + '.') : (inv ? 'Sąskaitą apmokėjimui atsiųsime el. paštu.' : (o.pending ? 'Mokėjimas dar tvirtinamas. Jei suma nurašyta – susisieksime.' : 'Peržiūrėsime per 1 darbo dieną ir susisieksime.'));
  const badge = $('doneBadge'); badge.textContent = paid ? 'Apmokėta' : (inv ? 'Laukia apmokėjimo' : 'Laukia patvirtinimo'); badge.className = 'badge' + (paid ? ' ok' : '');
  $('stPay').className = paid ? 's-d' : 's-n';
  $('doneTl').innerHTML = timeline(paid, inv, o.start);
  $('sum').innerHTML = kvRows([
    ['Įmonė', esc(o.client || '')],
    ['Paketas', o.tier ? esc(o.tier + ' parodymų / sav.') : ''],
    ['Rodymo datos', esc(datesTxt(o.start, o.end))],
    ['Suma', o.total ? eur(o.total) + (paid ? ' · apmokėta kortele' : (inv ? ' · pagal sąskaitą' : '')) : '']
  ]);
  showScene('doneScene', 'doneSk', o.hero || previewUrl(o.url), !o.hero);
  doneActs(o.account || o.statusUrl, !!o.account);
  $('pay').classList.remove('show'); $('done').classList.add('show'); window.scrollTo(0, 0);
}
function showDone(res, f, pay) {
  const wk = weeksSel(), wp = pkgPriceVal() || 0;
  fillDone({ paid: pay && pay.method === 'card' && pay.status === 'paid', inv: pay && pay.method === 'invoice', client: $('client').value.trim(), email: $('email').value.trim(), tier: tier, start: $('start').value, end: $('end').value, total: (pay && pay.totalEur) || Math.round(wp * wk), url: res.url || (PENDING && PENDING.r && PENDING.r.url), statusUrl: res.statusUrl });
}

window.__a3d = { openPay, fillDone };
// On return from Stripe Checkout: verify payment and show confirmation.
(function () {
  const qp = new URLSearchParams(location.search); const sid = qp.get('session_id'); const t = qp.get('t');
  if (!sid || !t) return;
  const su = '/portalas/busena?t=' + encodeURIComponent(t);
  $('doneTitle').textContent = 'Tikriname mokėjimą…'; $('doneSub').textContent = 'Tai užtruks kelias sekundes.';
  $('done').classList.add('show');
  fetch('/api/portal/confirm?session_id=' + encodeURIComponent(sid)).then((x) => x.json()).then((r) => {
    try { history.replaceState(null, '', '/portalas'); } catch (e) {}
    return fetch('/api/portal/status?t=' + encodeURIComponent(t)).then((x) => x.json()).catch(() => ({})).then((d) => {
      const p = d.payment || {};
      fillDone({ paid: r && r.paid, pending: !(r && r.paid), client: d.client, tier: p.tier || d.tier, start: d.start, end: d.end, total: p.totalEur || (p.amount ? p.amount / 100 : 0), url: d.url, hero: r && r.hero, statusUrl: su, account: r && r.account });
    });
  }).catch(() => { fillDone({ pending: true, statusUrl: su }); });
})();

['specLink', 'specLink2'].forEach((id) => { const el = $(id); if (el) el.onclick = (e) => { e.preventDefault(); window.open('/portalas/reikalavimai', '_blank'); }; });
// parodymų paketo kainos iš dinaminio variklio + pasirinkimas
(function () {
  if (CFG.pkg && CFG.pkg.prices) { ['1200', '1800', '3600'].forEach((t) => { const el = $('pr' + t); if (el) el.innerHTML = (CFG.pkg.prices[t] != null ? CFG.pkg.prices[t] : '—') + ' €<small>per sav.</small>' + (CFG.pkg.prices[t] != null ? '<small>≈ ' + (CFG.pkg.prices[t] / Number(t)).toFixed(2).replace('.', ',') + ' € / parod.</small>' : ''); }); }
  document.querySelectorAll('input[name=tier]').forEach((r) => { r.onchange = () => { tier = +r.value; try { checkAvail(); } catch (e) {} }; });
})();
requestAnimationFrame(frame);
</script>
</body></html>`;
