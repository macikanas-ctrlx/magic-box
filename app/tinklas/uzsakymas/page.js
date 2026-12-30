'use client';
import { useMemo, useState } from 'react';
import { NET, LOCATIONS, CITIES, VISITORS, ZONES, KIND_LT } from '../../../lib/tinklasDemo';

const FREQ = [{ id: 2, label: 'Kas 2 min.', perHour: 30 }, { id: 4, label: 'Kas 4 min.', perHour: 15 }, { id: 6, label: 'Kas 6 min.', perHour: 10 }];
const KIND_ICON = { tv: '▭', wall: '▦', window: '◫' };
const nf = (n) => Math.round(n).toLocaleString('lt-LT');
const iso = (d) => d.toISOString().slice(0, 10);
function nextMonday() { const d = new Date(); const k = (8 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + k); return d; }

export default function Order() {
  const m0 = nextMonday();
  const [scope, setScope] = useState('all'); // all | cities | bars
  const [cities, setCities] = useState([]);
  const [bars, setBars] = useState([]);
  const [zones, setZones] = useState([]);
  const [start, setStart] = useState(iso(m0));
  const [end, setEnd] = useState(iso(new Date(m0.getTime() + 6 * 86400000)));
  const [freq, setFreq] = useState(4);
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const toggle = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const locs = useMemo(() => {
    if (scope === 'all') return LOCATIONS;
    if (scope === 'cities') return LOCATIONS.filter((l) => cities.includes(l.city));
    return LOCATIONS.filter((l) => bars.includes(l.id));
  }, [scope, cities, bars]);
  const screens = locs.flatMap((l) => l.screens.filter((s) => !zones.length || zones.includes(s.zone)).map((s) => ({ ...s, loc: l })));
  const visitors = locs.reduce((a, l) => a + (VISITORS[l.id] || 0), 0);
  const weeks = Math.max(1, Math.ceil((Date.parse(end) - Date.parse(start) + 86400000) / (7 * 86400000)) || 1);
  const perHour = FREQ.find((f) => f.id === freq).perHour;
  const playsWeek = screens.length * perHour * 14 * 7;
  let perWeek = 0;
  if (scope === 'all') perWeek = 990;
  else if (scope === 'cities') perWeek = Math.min(990, cities.length * 390);
  else perWeek = Math.min(990, bars.length * 149);
  const price = perWeek * weeks;
  const cpm = visitors ? (perWeek / visitors) * 1000 : 0;

  const step1 = locs.length > 0 && screens.length > 0;
  const step2 = step1 && start && end && end >= start;
  const step3 = step2 && !!file && company.trim() && /\S+@\S+\.\S+/.test(email);
  const stepState = (i) => ([step1, step2, step3][i] ? 'done' : [true, step1, step2][i] && ![step1, step2, step3][i] && (i === 0 || [step1, step2][i - 1]) ? 'next' : '');

  if (sent) {
    return (
      <div className="tn">
        <style>{CSS}</style>
        <Top />
        <div className="ok-wrap">
          <div className="card okc">
            <div className="okmark">✓</div>
            <h1>Užsakymas pateiktas</h1>
            <p className="mut">Tinklo administratorius patvirtins per 1 d. d. Patvirtinimą ir sąskaitą gausite el. paštu {email}.</p>
            <div className="tl">
              {[['Tikriname', 'Peržiūrime failą ir datas'], ['Patvirtiname', 'Gausite laišką su sąskaita'], ['Rodome', `Nuo ${start} – ${locs.length} barai, ${screens.length} ekranai`]].map(([t, s], i) => (
                <div key={t} className="tli"><span className={'dot' + (i === 0 ? ' next' : '')}>{i + 1}</span><div><b>{t}</b><div className="mut sm">{s}</div></div></div>
              ))}
            </div>
            <a className="btn" href="/tinklas">← Grįžti į tinklo puslapį</a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tn">
      <style>{CSS}</style>
      <Top />
      <div className="wrap">
        <div className="left">
          <h1>Užsakykite reklamą tinkle</h1>
          <p className="mut">{NET.name} · {LOCATIONS.length} barai · {LOCATIONS.reduce((a, l) => a + l.screens.length, 0)} ekranai · {CITIES.length} miestai</p>

          <section className="card step">
            <Head n={1} title="Kur rodyti" st={stepState(0)} />
            <div className="pills">
              {[['all', 'Visas tinklas'], ['cities', 'Miestai'], ['bars', 'Konkretūs barai']].map(([k, l]) => <button key={k} className={'pill' + (scope === k ? ' on' : '')} onClick={() => setScope(k)}>{l}</button>)}
            </div>
            {scope === 'cities' && (
              <div className="pills">{CITIES.map((c) => <button key={c} className={'pill' + (cities.includes(c) ? ' on' : '')} onClick={() => toggle(cities, setCities, c)}>{c} · {LOCATIONS.filter((l) => l.city === c).length}</button>)}</div>
            )}
            {scope === 'bars' && (
              <div className="bars">
                {CITIES.map((c) => (
                  <div key={c}>
                    <div className="grp">{c}</div>
                    {LOCATIONS.filter((l) => l.city === c).map((l) => (
                      <label key={l.id} className={'bar' + (bars.includes(l.id) ? ' on' : '')}>
                        <input type="checkbox" checked={bars.includes(l.id)} onChange={() => toggle(bars, setBars, l.id)} />
                        <span className="bn"><b>{l.name}</b><span className="mut sm">{l.address}</span></span>
                        <span className="mut sm">{l.screens.length} ekr. · ~{nf(VISITORS[l.id])}/sav.</span>
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            )}
            <div className="sub">Zonos <span className="dim">(nebūtina)</span></div>
            <div className="pills">{ZONES.map((z) => <button key={z} className={'pill sm' + (zones.includes(z) ? ' on' : '')} onClick={() => toggle(zones, setZones, z)}>{z}</button>)}</div>
          </section>

          <section className="card step">
            <Head n={2} title="Kada" st={stepState(1)} />
            <div className="row2">
              <label>Pradžia<input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
              <label>Pabaiga<input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></label>
            </div>
            <div className="sub">Dažnis kiekviename ekrane</div>
            <div className="freq">
              {FREQ.map((f) => (
                <button key={f.id} className={'fq' + (freq === f.id ? ' on' : '')} onClick={() => setFreq(f.id)}>
                  <b>{f.label}</b><span className="mut sm">{f.perHour} k./val.</span>
                </button>
              ))}
            </div>
          </section>

          <section className="card step">
            <Head n={3} title="Failas ir duomenys" st={stepState(2)} />
            <label className={'drop' + (drag ? ' drag' : '') + (file ? ' has' : '')} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) setFile(f); }}>
              <input type="file" accept="video/mp4,image/jpeg,image/png" hidden onChange={(e) => e.target.files[0] && setFile(e.target.files[0])} />
              {file ? <><b>✓ {file.name}</b><span className="mut sm">{(file.size / 1048576).toFixed(1)} MB · spauskite, kad pakeistumėte</span></> : <><b>Nutempkite failą čia</b><span className="mut sm">MP4, JPG ar PNG · arba spauskite pasirinkti</span></>}
            </label>
            <p className="mut sm note">Samsung ekranams – horizontalus 1920×1080. LED sienoms ir vitrinoms failą pritaikysime automatiškai, peržiūrą parodysime prieš patvirtinant.</p>
            <div className="row2">
              <label>Įmonė<input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="UAB …" /></label>
              <label>El. paštas<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vardas@imone.lt" /></label>
            </div>
          </section>
          <button className="btn pri big" disabled={!step3} onClick={() => setSent(true)}>Pateikti užsakymą · {nf(price)} €</button>
          {!step3 && <p className="dim sm" style={{ marginTop: 8 }}>Liko užpildyti: {[!step1 && 'vietos', !step2 && 'datos', !file && 'failas', !company.trim() && 'įmonė', !/\S+@\S+\.\S+/.test(email) && 'el. paštas'].filter(Boolean).join(', ')}</p>}
        </div>

        <aside className="right">
          <div className="card sum">
            <div className="kp">
              <div><span className="mut sm">Barai</span><b>{locs.length}</b></div>
              <div><span className="mut sm">Ekranai</span><b>{screens.length}</b></div>
              <div><span className="mut sm">Lankytojai / sav.</span><b>~{nf(visitors)}</b></div>
              <div><span className="mut sm">Parodymai / sav.</span><b>~{nf(playsWeek)}</b></div>
            </div>
            <div className="price">
              <div><span className="mut sm">Kaina už {weeks} sav.</span><div className="pv">{nf(price)} €</div></div>
              <div className="mut sm right-t">{nf(perWeek)} € / sav.<br />~{cpm.toFixed(2).replace('.', ',')} € už 1000 kontaktų<br />kainos be PVM</div>
            </div>
            <div className="prev"><div className="scr">{file && file.type.startsWith('image') ? <img src={URL.createObjectURL(file)} alt="" /> : <span>Čia bus jūsų reklama</span>}</div><span className="mut sm">Peržiūra · 16:9</span></div>
          </div>
          <div className="locs">
            {locs.map((l) => {
              const ss = l.screens.filter((s) => !zones.length || zones.includes(s.zone));
              return (
                <div key={l.id} className="card loc">
                  <div className="lh"><b>{l.name}</b><span className="mut sm">{l.city}</span></div>
                  <div className="mut sm">{l.address} · ~{nf(VISITORS[l.id])} lankytojų/sav.</div>
                  <div className="mut sm mcount">{ss.length} ekranai</div><div className="chips">{ss.map((s) => <span key={s.id} className="chip" title={s.model + ' · ' + s.zone}>{KIND_ICON[s.kind]} {KIND_LT[s.kind]} {s.size}</span>)}{!ss.length && <span className="dim sm">Pasirinktose zonose ekranų nėra</span>}</div>
                </div>
              );
            })}
            {!locs.length && <p className="dim sm">Pasirinkite, kur rodyti.</p>}
          </div>
        </aside>
      </div>
      <div className="mbar">
        <div><span className="mut sm">{locs.length} barai · {screens.length} ekr. · {weeks} sav.</span><b>{nf(price)} €</b></div>
        <button className="btn pri" disabled={!step3} onClick={() => setSent(true)}>Pateikti</button>
      </div>
    </div>
  );
}

function Top() {
  return (
    <header className="top">
      <div className="brand"><i />Magic Box · Ekranų tinklas<span className="demo">Demo</span></div>
      <a href="/tinklas" className="mut">← Apie tinklą</a>
    </header>
  );
}
function Head({ n, title, st }) {
  return <div className="head"><span className={'dot ' + st}>{st === 'done' ? '✓' : n}</span><b>{title}</b></div>;
}

const CSS = `
.tn{--bg:#0e0d0c;--panel:#171513;--panel2:#1e1b18;--line:#2a2622;--text:#ece6dc;--muted:#a39d93;--dim:#6f6a62;--acc:#E8592B;--ok:#52a878;--warn:#E0974A;min-height:100vh;background:var(--bg);color:var(--text);font:15px/1.5 Inter,system-ui,sans-serif}
.tn *{box-sizing:border-box}.tn a{color:inherit;text-decoration:none}
.tn h1{font-size:26px;margin:0 0 4px;letter-spacing:-.01em}
.mut{color:var(--muted)}.dim{color:var(--dim)}.sm{font-size:13px}
.top{display:flex;justify-content:space-between;align-items:center;padding:16px 28px;border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:10px;font-weight:600}.brand i{width:14px;height:14px;background:var(--acc);border-radius:3px;display:inline-block}
.demo{font-size:12px;font-weight:600;color:var(--warn);border:1px solid rgba(224,151,74,.45);border-radius:999px;padding:1px 9px}
.wrap{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:28px;padding:28px;max-width:1300px;margin:0 auto}
@media(max-width:900px){.wrap{grid-template-columns:1fr;padding:18px}}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px}
.step{margin-top:16px}
.head{display:flex;align-items:center;gap:10px;margin-bottom:12px;font-size:16px}
.dot{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:700;background:var(--panel2);border:1px solid var(--line);color:var(--muted)}
.dot.done{background:var(--ok);border-color:var(--ok);color:#0e0d0c}
.dot.next{background:var(--acc);border-color:var(--acc);color:#fff;animation:pl 2.6s infinite}
@keyframes pl{0%{box-shadow:0 0 0 0 rgba(232,89,43,.55)}70%{box-shadow:0 0 0 10px rgba(232,89,43,0)}100%{box-shadow:0 0 0 0 rgba(232,89,43,0)}}
.pills{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.pill{background:var(--panel2);border:1px solid var(--line);color:var(--muted);border-radius:999px;padding:8px 16px;font:inherit;cursor:pointer}
.pill.sm{padding:5px 12px;font-size:13px}.pill.on{border-color:var(--acc);color:var(--text)}
.sub{margin-top:14px;font-size:13px;color:var(--muted)}
.bars{display:grid;gap:10px;margin-top:8px;max-height:340px;overflow:auto;padding-right:4px}
.grp{font-size:13px;color:var(--muted);margin:6px 0 4px}
.bar{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel2);cursor:pointer;margin-bottom:6px}
.bar.on{border-color:var(--acc)}.bar input{accent-color:#E8592B}.bn{flex:1;display:flex;flex-direction:column}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}
.row2 label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
.tn input:not([type=checkbox]){background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;color:var(--text);font:inherit;color-scheme:dark}
.freq{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.fq{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:12px;color:var(--text);font:inherit;cursor:pointer}
.fq.on{border-color:var(--acc)}
.drop{display:flex;flex-direction:column;align-items:center;gap:4px;padding:26px;border:1.5px dashed var(--line);border-radius:12px;background:var(--panel2);cursor:pointer;text-align:center}
.drop.drag,.drop:hover{border-color:var(--acc)}.drop.has{border-style:solid;border-color:var(--ok)}
.note{margin:10px 0 6px}
.btn{display:inline-block;background:var(--panel2);border:1px solid var(--line);color:var(--text);border-radius:999px;padding:10px 18px;font:inherit;font-weight:600;cursor:pointer}
.btn.pri{background:var(--acc);border-color:var(--acc);color:#fff}.btn.big{width:100%;margin-top:18px;padding:14px}
.btn:disabled{opacity:.45;cursor:not-allowed}
.right{display:flex;flex-direction:column;gap:14px}
@media(min-width:901px){.sum{position:sticky;top:18px;z-index:1}}
.kp{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.kp div{display:flex;flex-direction:column}.kp b{font-size:22px}
@media(max-width:560px){.kp{grid-template-columns:repeat(2,1fr)}}
.price{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;border-top:1px solid var(--line);margin-top:14px;padding-top:14px}
.pv{font-size:32px;font-weight:800;letter-spacing:-.01em}.right-t{text-align:right}
.prev{margin-top:14px;display:flex;flex-direction:column;gap:6px}
.scr{aspect-ratio:16/9;border-radius:10px;background:var(--acc);display:grid;place-items:center;overflow:hidden;border:6px solid #111}
.scr span{color:#fff;font-weight:800;font-size:22px}.scr img{width:100%;height:100%;object-fit:cover}
.locs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.loc{padding:14px}.lh{display:flex;justify-content:space-between;align-items:baseline}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.chip{font-size:12px;color:var(--muted);background:var(--panel2);border:1px solid var(--line);border-radius:999px;padding:2px 9px}
.ok-wrap{display:grid;place-items:center;padding:60px 18px}
.okc{max-width:520px;text-align:center}.okmark{width:52px;height:52px;border-radius:50%;background:var(--ok);color:#0e0d0c;display:grid;place-items:center;font-size:26px;font-weight:800;margin:0 auto 12px}
.tl{display:grid;gap:10px;text-align:left;margin:20px 0}.tli{display:flex;gap:12px;align-items:center}

.mbar,.mcount{display:none}
@media(max-width:900px){
.top{padding:12px 16px;gap:10px}.top a{white-space:nowrap;font-size:14px}
.brand{font-size:14px;gap:8px;flex-wrap:wrap}
.tn h1{font-size:22px}
.right{order:2}.left{order:1}
.prev{display:none}
.locs{grid-template-columns:1fr 1fr;gap:8px}.loc{padding:12px}
.chips{display:none}.mcount{display:block;margin-top:4px}
.row2{grid-template-columns:1fr}
.fq{padding:10px 8px}.fq b{font-size:14px}
.pill{min-height:40px}.pill.sm{min-height:36px}
.tn{padding-bottom:84px}
.mbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:20;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:var(--panel);border-top:1px solid var(--line)}
.mbar div{display:flex;flex-direction:column}.mbar b{font-size:22px}.mbar .btn{min-height:44px;padding:10px 22px}
.btn.big{display:none}
}
@media(max-width:420px){.locs{grid-template-columns:1fr}.pv{font-size:26px}.kp b{font-size:20px}}
`;
