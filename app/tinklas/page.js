import { NET, LOCATIONS, ALL_SCREENS, CITIES, VISITORS, PACKAGES, KIND_LT } from '../../lib/tinklasDemo';

// Landing page of the network prototype: what an advertiser sees first.
const nf = (n) => Number(n).toLocaleString('lt-LT');

export default function TinklasLanding() {
  const visitors = Object.values(VISITORS).reduce((a, b) => a + b, 0);
  const byCity = CITIES.map((c) => ({ city: c, locs: LOCATIONS.filter((l) => l.city === c) }));
  const kinds = ['tv', 'wall', 'window'].map((k) => ({ k, n: ALL_SCREENS.filter((s) => s.kind === k).length }));
  return (
    <div className="tl">
      <style>{CSS}</style>
      <header className="top">
        <a href="/tinklas" className="brand"><i />Magic Box <span>· Ekranų tinklas</span></a>
        <span className="demo">Demo</span>
        <nav><a href="#vietos">Vietos</a><a href="#kainos">Kainos</a><a href="/tinklas/admin">Tinklo administratoriui</a><a className="btn" href="/tinklas/uzsakymas">Užsakyti reklamą</a></nav>
      </header>

      <section className="hero">
        <div>
          <p className="kick">{NET.name} · {LOCATIONS.length} barų · {CITIES.length} miestai</p>
          <h1>Jūsų reklama ten, kur žmonės leidžia vakarus</h1>
          <p className="lead">{ALL_SCREENS.length} ekranai gastrobaruose Vilniuje, Kaune, Klaipėdoje ir Šiauliuose. Užsakykite vienam barui, visam miestui ar visam tinklui – per kelias minutes, su parodymų ataskaita.</p>
          <div className="cta"><a className="btn big" href="/tinklas/uzsakymas">Užsakyti reklamą <span>→</span></a><a className="from" href="#kainos">nuo <b>{PACKAGES[0].perWeek} €</b> / sav.</a></div>
        </div>
        <div className="stats">
          <div><b>{ALL_SCREENS.length}</b><span>ekranai</span></div>
          <div><b>{LOCATIONS.length}</b><span>barų</span></div>
          <div><b>~{nf(Math.round(visitors / 100) * 100)}</b><span>lankytojų per savaitę</span></div>
          <div><b>~45 min.</b><span>vidutinis vizitas – reklama matoma ne kartą</span></div>
        </div>
      </section>

      <section className="why">
        {[['Jauna auditorija', '20–40 m. žmonės, vakarais ir savaitgaliais, per sporto transliacijas.'], ['Žiūri ilgai', 'Svečiai sėdi prie ekranų, todėl jūsų klipą pamato kelis kartus per vizitą.'], ['Tikri skaičiai', 'Kiekvieną parodymą užregistruoja pats grotuvas – ataskaitą gaunate paskyroje.']].map(([t, d]) => <div key={t} className="card"><h3>{t}</h3><p>{d}</p></div>)}
      </section>

      <section id="vietos">
        <h2>Vietos</h2>
        <p className="sub">Pasirinkite visą tinklą arba tik jums svarbius barus.</p>
        <div className="cities">
          {byCity.map(({ city, locs }) => (
            <div key={city} className="card">
              <div className="ch"><h3>{city}</h3><span>{locs.length} {locs.length === 1 ? 'baras' : 'barai'} · {locs.reduce((a, l) => a + l.screens.length, 0)} ekranai</span></div>
              {locs.map((l) => (
                <div key={l.id} className="loc"><div><b>{l.name}</b><span>{l.address}</span></div><div className="lr"><span>{l.screens.length} ekr.</span><span>~{nf(VISITORS[l.id])}/sav.</span></div></div>
              ))}
            </div>
          ))}
        </div>
        <div className="kinds">{kinds.map(({ k, n }) => <span key={k}><i className={'k ' + k} />{KIND_LT[k]} · {n}</span>)}</div>
      </section>

      <section id="kainos">
        <h2>Kainos</h2>
        <p className="sub">Visi ekranai pasirinktose vietose · kaina už savaitę · be PVM.</p>
        <div className="pk">
          {PACKAGES.map((p, i) => (
            <a key={p.id} href="/tinklas/uzsakymas" className={'card pc' + (i === 2 ? ' hot' : '')}>
              <div className="pt">{p.name}{i === 2 ? <i>Daugiausia kontaktų</i> : null}</div>
              <div className="pp">{nf(p.perWeek)} €<small> / sav.</small></div>
              <div className="pd">{p.desc}</div>
            </a>
          ))}
        </div>
      </section>

      <section className="how">
        <h2>Kaip tai veikia</h2>
        <div className="steps">{[['1', 'Pasirinkite vietas', 'Visas tinklas, miestai arba konkretūs barai ir zonos – prie baro, salėje, vitrinoje.'], ['2', 'Įkelkite klipą', 'Vaizdo įrašas ar paveikslėlis. Sistema pati pritaiko jį ekranams ir LED sienoms.'], ['3', 'Rodome ir skaičiuojame', 'Patvirtiname per 1 d. d., rodome nuo jūsų datos, parodymus matote paskyroje.']].map(([n, t, d]) => <div key={n} className="card"><span className="n">{n}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
      </section>

      <section className="final card">
        <div><h2>Pradėkite nuo vieno baro</h2><p className="sub">Arba iškart visame tinkle – kaina apskaičiuojama užsakant.</p></div>
        <a className="btn big" href="/tinklas/uzsakymas">Užsakyti reklamą <span>→</span></a>
      </section>

      <footer><span>Demo · veikia Magic Box platformoje</span><a href="/tinklas/admin">Tinklo administravimas →</a></footer>
    </div>
  );
}

const CSS = `
.tl{--bg:#0e0d0c;--panel:#171513;--panel2:#1e1b18;--line:#2a2622;--text:#ece6dc;--muted:#a39d93;--dim:#6f6a62;--acc:#E8592B;background:var(--bg);color:var(--text);min-height:100vh;font:15px/1.55 Inter,system-ui,sans-serif;padding:0 clamp(16px,4vw,56px) 40px}
.tl a{color:inherit;text-decoration:none}
.tl .top{display:flex;align-items:center;gap:12px;padding:18px 0;border-bottom:1px solid var(--line)}
.tl .brand{font-weight:700;display:flex;align-items:center;gap:8px}.tl .brand i{width:12px;height:12px;background:var(--acc);border-radius:2px;display:inline-block}.tl .brand span{color:var(--muted);font-weight:500}
.tl .demo{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:2px 9px;color:var(--muted)}
.tl nav{margin-left:auto;display:flex;gap:18px;align-items:center;font-size:14px;color:var(--muted)}.tl nav a:hover{color:var(--text)}
@media(max-width:760px){.tl nav a:not(.btn){display:none}
.tl .top{gap:8px;padding:12px 0}.tl .brand{font-size:14px}.tl .brand span{display:none}.tl nav{gap:8px}.tl nav .btn{padding:9px 14px;font-size:13px;white-space:nowrap;min-height:40px;display:inline-flex;align-items:center}
.tl .hero{padding:32px 0 24px;gap:24px}.tl h1{font-size:30px}.tl .lead{font-size:16px}
.tl .stats b{font-size:24px}.tl .stats div{padding:14px}
.tl h2{font-size:24px}.tl section{margin-bottom:40px}
.tl .final{padding:20px}.tl .final .btn{width:100%;text-align:center}
.tl .cta .btn.big{width:100%;text-align:center}
}
.tl{overflow-x:hidden}
.tl .btn{background:var(--acc);color:#fff !important;border-radius:999px;padding:9px 16px;font-weight:600}.tl .btn.big{padding:13px 22px;font-size:16px}.tl .btn span{margin-left:4px}
.tl .hero{display:grid;grid-template-columns:1.4fr 1fr;gap:40px;align-items:center;padding:64px 0 40px}
@media(max-width:900px){.tl .hero{grid-template-columns:1fr}}
.tl .kick{color:var(--acc);font-weight:600;margin:0}
.tl h1{font-size:clamp(32px,4.6vw,54px);line-height:1.08;letter-spacing:-.02em;margin:10px 0 14px}
.tl .lead{color:#cfc8bd;font-size:17px;max-width:600px}
.tl .cta{display:flex;align-items:center;gap:18px;margin-top:22px;flex-wrap:wrap}.tl .from{color:var(--muted)}.tl .from b{color:var(--text)}
.tl .stats{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tl .stats div{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px}
.tl .stats b{display:block;font-size:30px;font-weight:800;letter-spacing:-.01em}.tl .stats span{color:var(--muted);font-size:13px}
.tl .card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px}
.tl .card h3{margin:0 0 6px;font-size:17px}.tl .card p{margin:0;color:var(--muted)}
.tl .why{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:10px 0 50px}
.tl .steps{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:16px}
@media(max-width:760px){.tl .why,.tl .steps,.tl .pk{grid-template-columns:1fr}}
.tl h2{font-size:30px;letter-spacing:-.01em;margin:0}.tl .sub{color:var(--muted);margin:6px 0 0}
.tl section{margin-bottom:56px}
.tl .cities{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:18px;align-items:start}
.tl .ch{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}.tl .ch span{color:var(--muted);font-size:13px}
.tl .loc{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line)}
.tl .loc b{display:block}.tl .loc span{color:var(--muted);font-size:13px}.tl .lr{text-align:right;display:flex;flex-direction:column}
.tl .kinds{display:flex;gap:18px;flex-wrap:wrap;margin-top:14px;color:var(--muted);font-size:13px}
.tl .k{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:middle}.tl .k.tv{background:#c9a66b}.tl .k.wall{background:#8fb39a}.tl .k.window{background:#8aa6c9}
.tl .pk{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:18px}
.tl .pc{display:flex;flex-direction:column;gap:6px;transition:border-color .15s,transform .15s}.tl .pc:hover{border-color:var(--acc);transform:translateY(-2px)}.tl .pc.hot{border-color:rgba(232,89,43,.55)}
.tl .pt{font-weight:600;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.tl .pt i{font-style:normal;font-size:12px;color:var(--acc);border:1px solid rgba(232,89,43,.5);border-radius:999px;padding:2px 9px}
.tl .pp{font-size:34px;font-weight:800;margin-top:6px}.tl .pp small{font-size:15px;font-weight:500;color:var(--muted)}.tl .pd{color:var(--muted)}
.tl .n{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:rgba(232,89,43,.15);color:var(--acc);font-weight:700;margin-bottom:10px}
.tl .final{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;padding:28px}
.tl footer{display:flex;justify-content:space-between;color:var(--dim);font-size:13px;border-top:1px solid var(--line);padding-top:18px;flex-wrap:wrap;gap:10px}
`;
