export const Q3 = String.raw`document.querySelectorAll('input[name=pos]').forEach((r) => r.onchange = () => { pos = r.value; if (ownFile) runChecks(); checkAvail(); });
const drop = $('drop'), fileIn = $('file');
drop.onclick = () => fileIn.click();
drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('on'); };
drop.ondragleave = () => drop.classList.remove('on');
drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('on'); if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); };
fileIn.onchange = () => fileIn.files[0] && pick(fileIn.files[0]);
const fw = $('fwrap');
fw.onclick = () => fileIn.click();
fw.ondragover = (e) => { e.preventDefault(); fw.classList.add('on'); };
fw.ondragleave = () => fw.classList.remove('on');
fw.ondrop = (e) => { e.preventDefault(); fw.classList.remove('on'); if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); };

function meta(file) {
  return new Promise((res) => {    const url = URL.createObjectURL(file);
    if (file.type.startsWith('image/')) { const i = new Image(); i.onload = () => res({ url, kind: 'image', w: i.naturalWidth, h: i.naturalHeight, dur: 10 }); i.onerror = () => res({ url, kind: 'image' }); i.src = url; return; }
    const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = () => res({ url, kind: 'video', w: v.videoWidth, h: v.videoHeight, dur: v.duration });
    v.onerror = () => res({ url, kind: 'video', bad: true }); v.src = url;
  });
}
async function pick(file) {
  const m = await meta(file);
  ownFile = { file, ...m };
  const thumb = m.kind === 'video' ? '<video src="' + m.url + '" muted playsinline></video>' : '<img src="' + m.url + '" alt="">';
  drop.classList.add('has'); fw.classList.add('has');
  drop.innerHTML = '<div class="fthumb">' + thumb + '</div><div class="fmeta"><b>' + file.name.replace(/[<>&]/g, '') + '</b><span>' + (file.size / 1048576).toFixed(1) + ' MB · ' + ((m.w && m.h) ? m.w + ' × ' + m.h + ' px' : m.kind) + '</span></div><span class="fswap">Keisti</span>';
  demoSel = -1; $('demoLabel').textContent = demoLabel(); setMedia(m.url, m.kind);
  runChecks();
}
let checks = [];
function runChecks() {
  const f = ownFile, [W, H] = SIZES[pos]; checks = [];
  const add = (st, t, v) => checks.push({ st, ok: st !== 'bad', t, v: v || '' });
  const isVid = f.kind === 'video';
  add(/^(video\/mp4|image\/jpeg|image\/png)$/.test(f.file.type) && !f.bad ? 'ok' : 'bad', 'Formatas MP4, JPG arba PNG', f.file.type || '?');
  add(f.w === W && f.h === H ? 'ok' : 'bad', 'Raiška ' + W + ' × ' + H + ' px', (f.w || '?') + ' × ' + (f.h || '?'));
  if (isVid) {
    add(Math.abs(f.dur - 10) <= 0.3 || Math.abs(f.dur - 20) <= 0.3 ? 'ok' : 'bad', 'Trukmė 10 s (arba 20 s)', (f.dur || 0).toFixed(1) + ' s');
    const mbps = f.file.size * 8 / (f.dur || 1) / 1e6;
    add(mbps > 8 ? 'bad' : mbps > 5 ? 'warn' : 'ok', 'Bitų srautas iki 8 Mbps (rekomenduojama ≤ 5)', mbps.toFixed(1) + ' Mbps');
  }
  add(f.file.size <= 100 * 1048576 ? 'ok' : 'bad', 'Dydis iki 100 MB', (f.file.size / 1048576).toFixed(1) + ' MB');
  add('warn', pos === 'visas' ? 'Patikrinkite: kampo juostoje (648–792 px) ir kraštuose nėra teksto' : 'Patikrinkite: kraštuose (rėmelyje) nėra teksto', 'žr. zonas');
  $('checks').innerHTML = checks.map((c) => '<div class="ck ' + c.st + '"><span class="ico">' + (c.st === 'ok' ? '✓' : c.st === 'bad' ? '✕' : '!') + '</span><span class="lbl">' + c.t + '</span><span class="val">' + c.v + '</span></div>').join('');
  const bad = checks.filter((c) => c.st === 'bad');
  $('fileAlert').innerHTML = bad.length
    ? '<div class="falert"><div class="falert-h">⚠ Failas neatitinka reikalavimų</div><ul>'
      + bad.map((c) => '<li>' + c.t + ' — jūsų failas: <b>' + (c.v || '?') + '</b></li>').join('')
      + '</ul><div class="falert-s">Pataisykite failą pagal reikalavimus ir įkelkite iš naujo.</div></div>'
    : '<div class="fok">✓ Failas atitinka reikalavimus</div>';
  if (!safe) $('vSafe').click();
  validate();
}
let availFree = true, availSeq = 0;
function checkAvail() {`;
