export const Q5 = String.raw`    if (iso === cal.start || iso === cal.end) b.classList.add('edge');
    if (cal.end && cal.end !== cal.start) { if (iso === cal.start) b.classList.add('es'); if (iso === cal.end) b.classList.add('ee'); }
    if (iso === todayIso) b.classList.add('today');
    if (!b.disabled) b.onclick = () => pickDay(iso);
    grid.appendChild(b);
  }
}
function pickDay(iso) {
  if (!cal.start || (cal.start && cal.end)) { cal.start = iso; cal.end = null; $('calHint').textContent = 'Pasirinkite pabaigos dieną'; }
  else { if (iso < cal.start) { cal.end = cal.start; cal.start = iso; } else { cal.end = iso; } $('calHint').textContent = 'Laikotarpis pasirinktas'; }
  syncDates(); renderCal();
}
function syncDates() {
  $('start').value = cal.start || ''; $('end').value = cal.end || cal.start || '';
  const btn = $('dateBtn');
  if (cal.start) { btn.classList.add('set'); btn.textContent = niceDate(cal.start) + (cal.end && cal.end !== cal.start ? '  –  ' + niceDate(cal.end) : ''); }
  else { btn.classList.remove('set'); btn.textContent = 'Pasirinkite datas'; }
  checkAvail();
}
$('dateBtn').onclick = (e) => { e.stopPropagation(); const c = $('cal'); c.hidden = !c.hidden; if (!c.hidden) renderCal(); };
$('cal').onclick = (e) => e.stopPropagation();
document.addEventListener('click', () => { $('cal').hidden = true; });$('calPrev').onclick = () => { cal.view = new Date(cal.view.getFullYear(), cal.view.getMonth() - 1, 1); renderCal(); };
$('calNext').onclick = () => { cal.view = new Date(cal.view.getFullYear(), cal.view.getMonth() + 1, 1); renderCal(); };
$('calClear').onclick = () => { cal.start = null; cal.end = null; $('calHint').textContent = 'Pasirinkite pradžios dieną'; syncDates(); renderCal(); };

function pkgPriceVal() { return (CFG.pkg && CFG.pkg.prices && CFG.pkg.prices[tier]) || null; }
function pkgName() { return 'Visas ekranas · ' + tier + ' parodymų/sav.'; }
function pkgPrice() { var v = pkgPriceVal(); return v ? (v + ' € / sav.') : '—'; }
function esc(x) { return String(x).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])); }
function showProg(pct, txt) { $('prog').classList.add('show'); $('progBar').style.width = (pct == null ? 6 : pct) + '%'; $('progSt').textContent = txt || ''; }
function hideProg() { $('prog').classList.remove('show'); $('progBar').style.width = '0'; }

$('send').onclick = async () => {
  const b = $('send'); b.disabled = true; b.textContent = 'Keliama…'; $('msg').textContent = '';
  try {
    const f = ownFile.file;
    const safeName = 'portal/' + (($('client').value.trim() || 'klientas') + '_' + pos + '_' + f.name).replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120);
    showProg(8, 'Tikrinam failą…');
    const r = await upload(safeName, f, { access: 'public', handleUploadUrl: '/api/portal/upload', multipart: f.size > 20 * 1048576,
      onUploadProgress: (e) => { const pct = Math.max(8, Math.round(e.percentage != null ? e.percentage : (e.loaded / (e.total || 1)) * 100)); showProg(pct, 'Keliam failą… ' + pct + '%'); } });
    showProg(100, 'Registruojam pateikimą…');`;
