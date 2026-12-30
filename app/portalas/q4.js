export const Q4 = String.raw`  const s = $('start').value, e = $('end').value || s;
  const el = $('avail');
  if (!s) { availFree = true; el.textContent = ''; validate(); return; }
  if (e < s) { availFree = false; el.innerHTML = '<span style="color:var(--bad)">Pabaigos data ankstesnė už pradžią.</span>'; validate(); return; }
  el.innerHTML = '<span style="color:var(--mut)">Tikrinamos laisvos datos…</span>';
  const seq = ++availSeq;
  fetch('/api/portal/availability?position=' + pos + '&tier=' + tier + '&start=' + s + '&end=' + e).then((x) => x.json()).then((r) => {
    if (seq !== availSeq) return;
    if (r.error) { availFree = true; el.textContent = ''; validate(); return; }
    availFree = !!r.free;
    el.innerHTML = r.free
      ? '<span style="color:var(--ok)">✓ Šios datos laisvos</span>'
      : '<span style="color:var(--bad)">✕ Šios datos užimtos – parinkite kitas arba susisiekite su mumis</span>';
    validate();
  }).catch(() => { if (seq === availSeq) { availFree = true; el.textContent = ''; validate(); } });
}
let WHO = 'company';
document.querySelectorAll('.who button').forEach((b) => b.onclick = () => {
  WHO = b.dataset.who;
  document.querySelectorAll('.who button').forEach((x) => x.classList.toggle('on', x === b));
  const card = b.closest('.card'); card.classList.toggle('person', WHO === 'person');
  $('clientLbl').textContent = WHO === 'person' ? 'Vardas ir pavardė' : 'Įmonės pavadinimas';
  $('client').placeholder = WHO === 'person' ? 'pvz. Vardenis Pavardenis' : 'pvz. UAB Pavyzdys';
  $('client').autocomplete = WHO === 'person' ? 'name' : 'organization';
  validate();
});
function validate() {
  const co = WHO !== 'person';
  const code = $('coCode').value.replace(/\s/g, ''), vat = $('coVat').value.replace(/\s/g, '').toUpperCase();
  const f = {
    client: $('client').value.trim().length >= 3,
    coCode: !co || /^\d{7,9}$/.test(code),
    coVat: !co || !vat || /^[A-Z]{2}[0-9A-Z]{8,12}$/.test(vat),
    coAddr: !co || $('coAddr').value.trim().length >= 6,
    email: /^\S+@\S+\.\S+$/.test($('email').value.trim()),
  };
  const fileOk = !!ownFile && checks.every((c) => c.ok);
  const miss = [];
  if (!ownFile) miss.push('įkelkite reklamos failą');
  else if (!fileOk) miss.push('failas neatitinka reikalavimų');
  if (!f.client) miss.push(co ? 'įmonės pavadinimas' : 'vardas ir pavardė');
  if (!f.coCode) miss.push('įmonės kodas (7–9 skaitmenys)');
  if (!f.coVat) miss.push('PVM kodas (pvz. LT100000000000)');
  if (!f.coAddr) miss.push('įmonės adresas');
  if (!f.email) miss.push('el. paštas');
  if (!$('start').value) miss.push('rodymo laikotarpis');
  const ready = fileOk && availFree && !miss.length;
  $('send').disabled = !ready;
  Object.keys(f).forEach((id) => { const el = $(id); el.classList.toggle('bad', !f[id] && el.dataset.touched === '1'); });
  try {
    const done = [!!document.querySelector('input[name=tier]:checked'), fileOk, !!ready];
    const nums = document.querySelectorAll('.side .card h2 b'); let cur = false;
    nums.forEach((b, i) => { const ok = done[i]; b.classList.toggle('ok', ok); b.textContent = ok ? '✓' : String(i + 1); const c = !ok && !cur; b.classList.toggle('cur', c); if (c) cur = true; });
  } catch (e) {}
  if (!availFree) $('msg').innerHTML = '<span style="color:var(--bad)">Pasirinktos datos užimtos.</span>';
  else if (miss.length) $('msg').innerHTML = '<span class="need">Liko užpildyti: ' + miss.join(', ') + '</span>';
  else $('msg').textContent = '';
}
['client', 'email', 'coCode', 'coVat', 'coAddr'].forEach((id) => { $(id).oninput = validate; $(id).addEventListener('blur', () => { $(id).dataset.touched = '1'; validate(); }); });
document.querySelectorAll('input[name=tier]').forEach((r) => r.addEventListener('change', validate));
validate();

// ---------- custom date-range calendar ----------
const DOW = ['Pr', 'An', 'Tr', 'Kt', 'Pn', 'Št', 'Sk'];
const cal = { view: new Date(), start: null, end: null };
function isoOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function niceDate(iso) { const p = iso.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
$('cal').querySelector('.cal-dow').innerHTML = DOW.map((d) => '<span>' + d + '</span>').join('');
function renderCal() {
  const v = cal.view, y = v.getFullYear(), m = v.getMonth();
  $('calTitle').textContent = v.toLocaleDateString('lt-LT', { year: 'numeric', month: 'long' });
  const grid = $('calGrid'); grid.innerHTML = '';
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const today = new Date(); today.setHours(0, 0, 0, 0); const todayIso = isoOf(today);
  for (let i = 0; i < lead; i++) { const b = document.createElement('button'); b.disabled = true; b.style.visibility = 'hidden'; grid.appendChild(b); }
  for (let d = 1; d <= days; d++) {
    const date = new Date(y, m, d), iso = isoOf(date);
    const b = document.createElement('button'); b.textContent = d;
    if (date < today) b.disabled = true;
    if (cal.start && cal.end && iso >= cal.start && iso <= cal.end) b.classList.add('in');`;
