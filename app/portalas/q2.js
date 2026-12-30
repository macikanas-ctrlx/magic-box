export const Q2 = String.raw`  map.addLayer(screenLayer);
});

function stopSweep() { sweeping = false; $('vSweep').classList.remove('on'); }
function fly(o) { stopSweep(); viewCenter = VIEW; map.easeTo({ duration: 1400, center: VIEW, padding: o.pitch >= 80 ? LEVEL : { top: 0, bottom: 0, left: 0, right: 0 }, ...o }); }
function setOn(id) { ['vFront', 'vSide', 'vTop'].forEach((x) => $(x).classList.toggle('on', x === id)); }
$('vFront').onclick = () => { setOn('vFront'); fly({ zoom: 19.6, pitch: PITCH, bearing: frontBearing }); };
$('vSide').onclick = () => { setOn('vSide'); fly({ zoom: 19.8, pitch: PITCH, bearing: sideBearing }); };
$('vTop').onclick = () => { setOn('vTop'); fly({ zoom: 17.5, pitch: 36, bearing: lookBearing }); };
// "Abi pusės": gently turn to show the side face, then the front face, and back
let sweeping = false;
function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function glide(bearing) { return new Promise((res) => { viewCenter = VIEW; map.easeTo({ duration: 2600, center: VIEW, padding: LEVEL, zoom: 19.3, pitch: PITCH, bearing, easing: ease }); map.once('moveend', res); }); }
async function sweep() {
  setOn(''); $('vSweep').classList.add('on'); sweeping = true;
  while (sweeping) {
    await glide(sideBearing); if (!sweeping) break; await new Promise((r) => setTimeout(r, 450));
    if (!sweeping) break; await glide(frontBearing); if (!sweeping) break; await new Promise((r) => setTimeout(r, 450));
  }
}
$('vSweep').onclick = () => { sweeping ? stopSweep() : sweep(); };
$('vSafe').onclick = () => { safe = !safe; $('vSafe').classList.toggle('on', safe); };

// content picker (custom dropdown)
let demoSel = CFG.demos.length ? 0 : -1;  // -1 = own file
function demoLabel() { return demoSel === -1 ? 'Jūsų failas' : 'Pavyzdys: ' + CFG.demos[demoSel].name; }
function buildDemoMenu() {
  const items = CFG.demos.map((d, i) => '<button type="button" data-i="' + i + '" class="' + (demoSel === i ? 'sel' : '') + '">Pavyzdys: ' + d.name.replace(/[<>&]/g, '') + '</button>').join('');
  const ownItem = '<button type="button" data-i="-1" class="' + (demoSel === -1 ? 'sel' : '') + '"' + (ownFile ? '' : ' disabled') + '>Jūsų failas</button>';
  const menu = $('demoMenu'); menu.innerHTML = items + ownItem;
  menu.querySelectorAll('button').forEach((b) => { if (b.disabled) return; b.onclick = () => { demoSel = +b.dataset.i; applyDemo(); menu.hidden = true; }; });
}
function applyDemo() {
  $('demoLabel').textContent = demoLabel();
  if (demoSel === -1) { if (ownFile) setMedia(ownFile.url, ownFile.kind); }
  else { const d = CFG.demos[demoSel]; setMedia(d.url, d.kind); }
}
$('demoBtn').onclick = (e) => { e.stopPropagation(); const m = $('demoMenu'); m.hidden = !m.hidden; if (!m.hidden) buildDemoMenu(); };
$('demoMenu').onclick = (e) => e.stopPropagation();
document.addEventListener('click', () => { $('demoMenu').hidden = true; });
$('demoLabel').textContent = demoLabel();
if (CFG.demos.length) setMedia(CFG.demos[0].url, CFG.demos[0].kind);

// ---------- position + file checks ----------`;
