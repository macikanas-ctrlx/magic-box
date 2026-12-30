import { Fragment, useEffect, useState } from 'react';
import { api, ask } from './_ui';

// Politinė reklama (2027 savivaldos rinkimai) + savivaldybės nemokama informacija.
const n = (v) => Math.round(Number(v) || 0).toLocaleString('lt-LT');
const MONG = ['sausio', 'vasario', 'kovo', 'balandžio', 'gegužės', 'birželio', 'liepos', 'rugpjūčio', 'rugsėjo', 'spalio', 'lapkričio', 'gruodžio'];
const parts = (iso) => { const [y, m, d] = String(iso || '').slice(0, 10).split('-').map(Number); return { y, m, d }; };
export function dLong(iso) { if (!iso) return '–'; const p = parts(iso); return MONG[p.m - 1] + ' ' + p.d + ' d.'; }
export function dRange(a, b) {
  if (!a) return '–';
  if (!b || a === b) return dLong(a);
  const x = parts(a), y = parts(b);
  if (x.y === y.y && x.m === y.m) return MONG[x.m - 1] + ' ' + x.d + '–' + y.d + ' d.';
  return dLong(a) + ' – ' + dLong(b);
}
const dayNum = (iso) => Math.round(Date.parse(String(iso).slice(0, 10) + 'T12:00:00Z') / 86400000);
const todayIso = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Vilnius' }).slice(0, 10);
const daysWord = (k) => (k % 10 === 1 && k % 100 !== 11 ? 'diena' : (k % 10 === 0 || (k % 100 > 10 && k % 100 < 20)) ? 'dienų' : 'dienos');
const weeksOf = (a, b) => (a && b ? Math.max(1, Math.round((dayNum(b) - dayNum(a) + 1) / 7)) : 0);
const hmNum = (x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(x || '')); return m ? Number(m[1]) + Number(m[2]) / 60 : null; };
const hrsTxt = (h) => String(Math.round(h * 100) / 100).replace('.', ',') + ' val.';

// Transparency info (portal.political) → readable strings. Values may be strings or objects.
const flat = (v) => {
  if (v == null || v === '') return '';
  if (Array.isArray(v)) return v.map(flat).filter(Boolean).join(', ');
  if (typeof v === 'object') return Object.values(v).map(flat).filter(Boolean).join(', ');
  return String(v);
};
const pick = (t, keys) => { for (const k of keys) if (t && t[k] != null && flat(t[k])) return flat(t[k]); return ''; };
export function polInfo(t) {
  t = t || {};
  return [
    ['Užsakovas', pick(t, ['orderer', 'customer', 'client', 'company', 'uzsakovas'])],
    ['Mokėtojas', pick(t, ['payer', 'payerName', 'moketojas'])],
    ['Rinkimai', pick(t, ['election', 'elections', 'rinkimai'])],
    ['Kieno naudai', pick(t, ['beneficiary', 'forWhom', 'candidate', 'party', 'kienoNaudai'])],
    ['Finansavimo šaltinis', pick(t, ['funding', 'fundingSource', 'source', 'finansavimas'])],
    ['Kontaktai', pick(t, ['contacts', 'contact', 'kontaktai'])],
  ];
}

function Switch({ on, onChange, label, hint }) {
  return (
    <div className="pol-swrow">
      <div style={{ minWidth: 0 }}><div style={{ fontSize: 13, color: 'var(--text)' }}>{label}</div>{hint && <div className="t2">{hint}</div>}</div>
      <button type="button" role="switch" aria-checked={!!on} aria-label={label} className={'pol-sw' + (on ? ' on' : '')} onClick={() => onChange(!on)}><i /></button>
    </div>
  );
}

function Num({ label, value, onChange, unit, step = '1', min = '0' }) {
  return (
    <label>
      {label}
      <div className="pol-unit"><input type="number" min={min} step={step} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />{unit && <span className="t2">{unit}</span>}</div>
    </label>
  );
}

function Pct({ label, value, onChange, hint }) {
  return (
    <label>
      <span className="pol-pcth"><span>{label}</span><b className="num">{value} %</b></span>
      <input type="range" min="0" max="100" step="5" value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ width: '100%', padding: 0, border: 0, accentColor: 'var(--accent)' }} />
      {hint && <span className="t2">{hint}</span>}
    </label>
  );
}

const C_RES = '#5b8fb5', C_SOLD = '#52a878';

export function Political({ say }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [per, setPer] = useState(null);
  const [share, setShare] = useState(50);
  const [peaks, setPeaks] = useState([]);
  const [res, setRes] = useState(null);
  const [muni, setMuni] = useState(null);
  const [open, setOpen] = useState('');

  const fromCfg = (c, only) => {
    if (!only || only === 'per') setPer({ airFrom: c.airFrom || '', airTo: c.airTo || '', round2From: c.round2From || '', round2To: c.round2To || '', packPlays: c.packPlays, packPrice: c.packPrice, maxPacks: c.maxPacks, vatIncluded: !!c.vatIncluded, enabled: !!c.enabled });
    if (!only || only === 'share') setShare(Number(c.sharePct) || 0);
    if (!only || only === 'peaks') setPeaks((c.peaks || []).map((p) => ({ from: p.from, to: p.to })));
    if (!only || only === 'res') setRes({ ...c.reserve });
  };
  const fromMuni = (m) => setMuni({ enabled: !!m.enabled, weeklyLimit: m.weeklyLimit, company: { ...m.company }, contact: { ...m.contact } });

  const load = async (first) => {
    try {
      const r = await api('political');
      setD(r); setErr('');
      if (first) { fromCfg(r.cfg); fromMuni(r.muni); }
      return r;
    } catch (e) { setErr(e.message); }
  };
  useEffect(() => { load(true); }, []);

  async function savePol(section, patch) {
    setBusy(section);
    try {
      const c = await api('political', { body: patch });
      fromCfg(c, section);
      await load();
      say('Išsaugota');
    } catch (e) { say(e.message); }
    setBusy('');
  }
  async function saveMuni(patch, msg = 'Išsaugota') {
    setBusy('muni');
    try {
      const m = await api('municipality', { body: patch });
      if (!patch.newKey || patch.company) fromMuni(m);
      await load();
      say(msg);
    } catch (e) { say(e.message); }
    setBusy('');
  }

  if (err && !d) return (<><h1>Politinė reklama</h1><p className="err">{err}</p></>);
  if (!d || !per || !res || !muni) return (<><h1>Politinė reklama</h1><p className="mut">Kraunama…</p></>);

  const cfg = d.cfg;
  const weeks = d.weeks || [];
  const orders = (d.orders || []).slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const munOrders = (d.munOrders || []).slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const packPlays = Number(cfg.packPlays) || 300;

  // KPIs
  const today = todayIso();
  const toStart = dayNum(cfg.airFrom) - dayNum(today);
  const ended = cfg.airTo && today > (cfg.round2To || cfg.airTo);
  const airState = !cfg.airFrom ? 'Datos nenustatytos' : ended ? 'Baigėsi' : toStart > 0 ? 'Iki pradžios ' + toStart + ' ' + daysWord(toStart) : 'Vyksta';
  const sold = weeks.reduce((s, w) => s + (w.soldOthers || 0) + (w.reserve ? w.reserve.sold || 0 : 0), 0);
  const freePacks = weeks.reduce((s, w) => s + (w.freePacks || 0), 0);
  const freePlays = weeks.reduce((s, w) => s + (w.freeOthers || 0), 0);
  const activeOrders = orders.filter((o) => !o.rejected && !o.cancelled).length;

  // live airtime maths (plays per hour derived from server numbers, fallback 10 s slots)
  const w0 = weeks.find((w) => w.days === 7 && w.share > 0) || weeks[0];
  const dayHours = w0 ? (w0.peakHours || 0) + (w0.offHours || 0) : 18;
  const perHour = w0 && w0.share > 0 && w0.days && dayHours ? w0.total / (w0.share / 100) / w0.days / dayHours : 360;
  const polWeek = Math.floor(dayHours * perHour * 7 * share / 100);
  const peakSum = peaks.reduce((s, p) => { const a = hmNum(p.from), b = hmNum(p.to); return s + (a != null && b != null && b > a ? b - a : 0); }, 0);
  const peakBad = (p) => { const a = hmNum(p.from), b = hmNum(p.to); return a == null || b == null || b <= a; };
  const fullPeak = w0 ? Math.floor(peakSum * perHour * 7 * (cfg.sharePct / 100)) : 0;
  const fullOff = w0 ? Math.floor(Math.max(0, dayHours - peakSum) * perHour * 7 * (cfg.sharePct / 100)) : 0;

  const maxWeek = Math.max(1, ...weeks.map((w) => w.total || 0));
  const maxOrder = Math.max(1, ...orders.map((o) => Number(o.playsPerWeek) || 0));
  const link = muni && d.muni.key ? `${typeof location !== 'undefined' ? location.origin : ''}/portalas/savivaldybe?k=${d.muni.key}` : '';

  const setP = (k, v) => setPer((x) => ({ ...x, [k]: v }));
  const setR = (k, v) => setRes((x) => ({ ...x, [k]: v }));
  const setMC = (grp, k, v) => setMuni((x) => ({ ...x, [grp]: { ...x[grp], [k]: v } }));

  async function toggleReserve(v) {
    if (v && !(await ask('Įjungti išskirtinę rezervaciją?\n\nĮjunkite tik įsitikinę, kad ji atitinka VRK vienodų sąlygų reikalavimus. Rezervacija įsigalios paspaudus „Išsaugoti“.', { ok: 'Taip, įjungti', danger: true, title: 'VRK reikalavimai' }))) return;
    setR('enabled', v);
  }
  async function newLink() {
    if (d.muni.key && !(await ask('Sukurti naują nuorodą?\n\nSena nuoroda nustos veikti – savivaldybei reikės išsiųsti naują.', { ok: 'Sukurti naują', danger: true }))) return;
    saveMuni({ newKey: true }, d.muni.key ? 'Nauja nuoroda sukurta' : 'Nuoroda sukurta');
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(link); say('Nuoroda nukopijuota'); } catch (e) { say('Nepavyko nukopijuoti'); }
  }
  function saveReserve() {
    if (res.enabled && !String(res.email || '').trim()) { say('Įveskite užsakovo el. paštą – be jo rezervacija neveiks'); return; }
    savePol('res', { reserve: { enabled: !!res.enabled, name: res.name, email: res.email, peakPct: Number(res.peakPct), offPct: Number(res.offPct) } });
  }

  return (
    <>
      <h1>Politinė reklama</h1>
      <p className="sub">2027 m. savivaldos rinkimai: transliacijos laikotarpis, eterio dalis, piko valandos, užsakymai ir savivaldybės nuoroda.</p>
      {err && <p className="err">{err}</p>}

      <div className="grid g4 pol-kpis">
        <div className="card kpi"><div className="l">Transliacija</div><div className="v pol-kv">{dRange(cfg.airFrom, cfg.airTo)}</div><div className="s">{airState}{cfg.round2From ? ' · 2 turas ' + dRange(cfg.round2From, cfg.round2To) : ''}</div></div>
        <div className="card kpi"><div className="l">Politinei reklamai</div><div className="v">{n(cfg.sharePct)} %</div><div className="s">Kitai reklamai {n(100 - cfg.sharePct)} % eterio</div></div>
        <div className="card kpi"><div className="l">Parduota</div><div className="v">{n(sold)}</div><div className="s">parodymų · ≈ {n(sold / packPlays)} pak. · {activeOrders} užsak.</div></div>
        <div className="card kpi"><div className="l">Liko laisva</div><div className="v">{n(freePacks)} pak.</div><div className="s">{n(freePlays)} parodymų kitiems užsakovams</div></div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="pol-ch"><div className="t1">Savaičių užimtumas</div>
          <div className="pol-leg t2"><span><i style={{ background: C_RES }} />Rezervuota</span><span><i style={{ background: C_SOLD }} />Parduota kitiems</span><span><i style={{ background: 'var(--line2)' }} />Laisva</span></div>
        </div>
        {!weeks.length ? <p className="t2" style={{ marginTop: 10 }}>Nustatykite transliacijos laikotarpį – tada matysite savaites.</p> : (
          <div className="list" style={{ marginTop: 8 }}>
            <div className="row head pol-wk"><div className="rank">#</div><div>Savaitė</div><div>Užimtumas</div><div className="pol-nums"><div className="num">Viso</div><div className="num">Rezervuota</div><div className="num">Parduota</div><div className="num">Liko</div></div></div>
            {weeks.map((w, i) => {
              const resv = w.reserve ? (w.reserve.peak || 0) + (w.reserve.off || 0) : 0;
              const soldW = (w.soldOthers || 0) + (w.reserve ? w.reserve.sold || 0 : 0);
              const tot = Math.max(1, w.total || 0);
              const scale = (w.total || 0) / maxWeek;
              return (
                <div className="row pol-wk" key={w.monday}>
                  <div className="rank">{i + 1}</div>
                  <div style={{ minWidth: 0 }}><div className="t1">{dRange(w.from, w.to)}</div><div className="t2">{w.days} {daysWord(w.days)}{w.days < 7 ? ' · nepilna savaitė' : ''}</div></div>
                  <div className="pol-barw" title={`Rezervuota ${n(resv)} · parduota kitiems ${n(w.soldOthers)} · laisva ${n(w.freeOthers)}`}>
                    <div className="pol-bar" style={{ width: Math.max(8, scale * 100) + '%' }}>
                      {resv > 0 && <i style={{ width: (resv / tot) * 100 + '%', background: C_RES }} />}
                      {w.soldOthers > 0 && <i style={{ width: (Math.min(w.soldOthers, w.othersCap) / tot) * 100 + '%', background: C_SOLD }} />}
                    </div>
                  </div>
                  <div className="pol-nums">
                    <div className="num"><span className="pol-ml">Viso</span>{n(w.total)}</div>
                    <div className="num"><span className="pol-ml">Rezervuota</span>{resv ? n(resv) : '–'}</div>
                    <div className="num"><span className="pol-ml">Parduota</span>{n(soldW)}</div>
                    <div className="num"><span className="pol-ml">Liko</span><span className={w.freePacks ? '' : 'bad'}>{n(w.freePacks)} pak.</span></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="pol-g2" style={{ marginTop: 14 }}>
        <div className="card pol-card">
          <div className="t1">Laikotarpis ir kaina</div>
          <div className="t2">Užsakymai priimami jau dabar, rodoma tik nurodytomis dienomis (abi dienos įskaičiuotos).</div>
          <div className="pol-f2">
            <label>Rodoma nuo<input type="date" value={per.airFrom} onChange={(e) => setP('airFrom', e.target.value)} /></label>
            <label>Rodoma iki<input type="date" value={per.airTo} onChange={(e) => setP('airTo', e.target.value)} /></label>
            <label>2 turas nuo<input type="date" value={per.round2From} onChange={(e) => setP('round2From', e.target.value)} /></label>
            <label>2 turas iki<input type="date" value={per.round2To} onChange={(e) => setP('round2To', e.target.value)} /></label>
          </div>
          <div className="pol-f3">
            <Num label="Parodymų pakete" value={per.packPlays} onChange={(v) => setP('packPlays', v)} unit="/sav." />
            <Num label="Paketo kaina" value={per.packPrice} onChange={(v) => setP('packPrice', v)} unit="€" />
            <Num label="Daugiausia paketų" value={per.maxPacks} onChange={(v) => setP('maxPacks', v)} />
          </div>
          <div className="note t2">1 paketas – {n(per.packPlays)} parodymų per savaitę už {n(per.packPrice)} € {per.vatIncluded ? 'su PVM' : 'be PVM'}. Pvz. 2 pak. = {n(per.packPlays * 2)} už {n(per.packPrice * 2)} €, 6 pak. = {n(per.packPlays * 6)} už {n(per.packPrice * 6)} €.</div>
          <Switch on={per.vatIncluded} onChange={(v) => setP('vatIncluded', v)} label="Kaina su PVM" hint={per.vatIncluded ? 'Kainoje jau yra 21 % PVM' : 'PVM 21 % pridedamas prie kainos'} />
          <Switch on={per.enabled} onChange={(v) => setP('enabled', v)} label="Priimti užsakymus" hint={per.enabled ? 'Užsakymo forma veikia' : 'Užsakymo forma išjungta'} />
          <div className="pol-act"><button className="btn pri" disabled={busy === 'per'} onClick={() => {
            if (per.round2From && per.round2To && per.round2To < per.round2From) { say('2 turo pabaiga ankstesnė už pradžią'); return; }
            if ((per.round2From && !per.round2To) || (!per.round2From && per.round2To)) { say('Įveskite abi 2 turo datas arba palikite abi tuščias'); return; }
            savePol('per', { airFrom: per.airFrom, airTo: per.airTo, round2From: per.round2From, round2To: per.round2To, packPlays: Number(per.packPlays), packPrice: Number(per.packPrice), maxPacks: Number(per.maxPacks), vatIncluded: per.vatIncluded, enabled: per.enabled });
          }}>Išsaugoti</button></div>
        </div>

        <div className="card pol-card">
          <div className="t1">Eterio dalis</div>
          <div className="t2">Kokia viso eterio dalis skiriama politinei reklamai rinkimų laikotarpiu. Likusi dalis – kitai reklamai.</div>
          <Pct label="Politinei reklamai" value={share} onChange={setShare} />
          <div className="pol-split" aria-hidden="true"><i style={{ width: share + '%' }} /></div>
          <div className="pol-big">Politinei {share} %, kitai reklamai {100 - share} %</div>
          <div className="pol-f2">
            <div className="pol-stat"><div className="t2">Politinių parodymų per savaitę</div><div className="num pol-sv">{n(polWeek)}</div><div className="t2">≈ {n(polWeek / packPlays)} pak. po {n(packPlays)}</div></div>
            <div className="pol-stat"><div className="t2">Kitai reklamai per savaitę</div><div className="num pol-sv">{n(Math.floor(dayHours * perHour * 7) - polWeek)}</div><div className="t2">{hrsTxt(dayHours)} per dieną, 7 d.</div></div>
          </div>
          <div className="pol-act"><button className="btn pri" disabled={busy === 'share'} onClick={() => savePol('share', { sharePct: share })}>Išsaugoti</button></div>
        </div>

        <div className="card pol-card">
          <div className="t1">Piko valandos</div>
          <div className="t2">Piko metu išskirtinė rezervacija gali gauti didesnę politinio eterio dalį. Iš viso piko: <b style={{ color: 'var(--text)' }}>{hrsTxt(peakSum)}</b> per dieną.</div>
          <div className="list">
            {peaks.map((p, i) => (
              <div className="pol-peak" key={i}>
                <span className="rank">{i + 1}</span>
                <input type="time" value={p.from} aria-label="Nuo" onChange={(e) => setPeaks((x) => x.map((y, j) => (j === i ? { ...y, from: e.target.value } : y)))} style={peakBad(p) ? { borderColor: 'var(--bad)' } : undefined} />
                <span className="t2">–</span>
                <input type="time" value={p.to} aria-label="Iki" onChange={(e) => setPeaks((x) => x.map((y, j) => (j === i ? { ...y, to: e.target.value } : y)))} style={peakBad(p) ? { borderColor: 'var(--bad)' } : undefined} />
                <button className="btn ghost sm" aria-label="Pašalinti" onClick={() => setPeaks((x) => x.filter((_, j) => j !== i))}>Pašalinti</button>
              </div>
            ))}
            {!peaks.length && <div className="t2" style={{ padding: '8px 0' }}>Piko valandų nėra – visas eteris skaičiuojamas kaip ne piko.</div>}
          </div>
          {peaks.some(peakBad) && <div className="err" style={{ marginTop: 0 }}>Pabaiga turi būti vėlesnė už pradžią – tokios eilutės nebus išsaugotos.</div>}
          <div className="pol-act">
            <button className="btn" disabled={peaks.length >= 8} onClick={() => setPeaks((x) => [...x, { from: '', to: '' }])}>Pridėti laiką</button>
            <button className="btn pri" disabled={busy === 'peaks'} onClick={() => savePol('peaks', { peaks: peaks.filter((p) => !peakBad(p)).map((p) => ({ from: p.from, to: p.to })) })}>Išsaugoti</button>
          </div>
        </div>

        <div className="card pol-card">
          <div className="t1">Išskirtinė rezervacija</div>
          <div className="pol-warn">Įjunkite tik įsitikinę, kad išskirtinė rezervacija atitinka VRK vienodų sąlygų reikalavimus.</div>
          <Switch on={res.enabled} onChange={toggleReserve} label="Rezervacija įjungta" hint={res.enabled ? (cfg.reserve.enabled ? 'Veikia' : 'Įsigalios išsaugojus') : 'Išjungta – visas politinis eteris parduodamas visiems vienodai'} />
          <div className="pol-f2">
            <label>Užsakovas<input value={res.name || ''} onChange={(e) => setR('name', e.target.value)} /></label>
            <label>Užsakymo el. paštas<input type="email" value={res.email || ''} onChange={(e) => setR('email', e.target.value)} placeholder="vardas@pastas.lt" /></label>
          </div>
          <Pct label="Piko metu" value={Number(res.peakPct) || 0} onChange={(v) => setR('peakPct', v)} />
          <Pct label="Kitu laiku" value={Number(res.offPct) || 0} onChange={(v) => setR('offPct', v)} />
          <div className="note t2">Piko metu {res.peakPct} % politinio eterio, kitu laiku {res.offPct} %. Likę {100 - res.offPct} % – kitiems politiniams užsakovams.{res.peakPct < 100 ? ` Piko metu kitiems lieka ${100 - res.peakPct} %.` : ''}{w0 ? ` Pilną savaitę tai ~${n(fullPeak * res.peakPct / 100)} piko ir ~${n(fullOff * res.offPct / 100)} kito laiko parodymų.` : ''}</div>
          <div className="pol-act"><button className="btn pri" disabled={busy === 'res'} onClick={saveReserve}>Išsaugoti</button></div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="pol-ch"><div className="t1">Politiniai užsakymai</div><div className="t2">{orders.length} iš viso · paspauskite eilutę – skaidrumo informacija</div></div>
        {!orders.length ? <p className="t2" style={{ marginTop: 10 }}>Politinių užsakymų dar nėra.</p> : (
          <div className="list" style={{ marginTop: 8 }}>
            <div className="row head pol-ord"><div className="rank">#</div><div>Užsakovas</div><div>Parodymai per sav.</div><div>Būsena</div></div>
            {orders.map((o, i) => {
              const wk = weeksOf(o.start, o.end);
              const st = o.cancelled ? ['Atšaukta', 'archived'] : o.rejected ? ['Grąžinta', 'cancel'] : o.approved ? ['Patvirtinta', 'active'] : ['Laukia tvirtinimo', 'reserved'];
              const isOpen = open === o.id;
              return (
                <div key={o.id}>
                  <div className="row click pol-ord" role="button" tabIndex={0} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? '' : o.id)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(isOpen ? '' : o.id); }}>
                    <div className="rank">{i + 1}</div>
                    <div style={{ minWidth: 0 }}><div className="t1 pol-wrap">{o.client || '—'}</div><div className="t2">{dRange(o.start, o.end)} · {wk} sav.</div></div>
                    <div><div className="pol-mn"><b className="num">{n(o.playsPerWeek)}</b><span className="t2">{o.packs || 1} × {n(packPlays)}</span></div><div className="bar" style={{ marginTop: 5 }}><i style={{ width: ((Number(o.playsPerWeek) || 0) / maxOrder) * 100 + '%', background: o.reserved ? C_RES : C_SOLD }} /></div></div>
                    <div className="pol-chips">
                      <span className={'chip ' + (o.pay === 'paid' ? 'paid' : 'reserved')}>{o.pay === 'paid' ? 'Apmokėta' : 'Laukia apmokėjimo'}</span>
                      <span className={'chip ' + st[1]}>{st[0]}</span>
                      {o.reserved && <span className="chip plan">Rezervacija</span>}
                    </div>
                  </div>
                  {isOpen && (
                    <div className="pol-det">
                      {polInfo(o.transparency).map(([k, v]) => (<Fragment key={k}><span className="t2">{k}</span><span className="pol-wrap">{v || <span className="dim">nenurodyta</span>}</span></Fragment>))}
                      <span className="t2">El. paštas</span><span className="pol-wrap">{o.email || '—'}</span>
                      <span className="t2">Suma</span><span>{o.gross != null ? n(o.gross) + ' € su PVM' : '—'}{o.method ? ' · ' + (o.method === 'invoice' ? 'pagal sąskaitą' : o.method === 'card' || o.method === 'stripe' ? 'kortele' : o.method) : ''}</span>
                      {o.at && <><span className="t2">Užsakyta</span><span>{dLong(o.at)}</span></>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="pol-ch"><div className="t1">Savivaldybė</div><div className="t2">Nemokama nepolitinė informacija · prieš rodant tvirtina administratorius</div></div>
        <div className="pol-g2" style={{ marginTop: 12 }}>
          <div className="pol-card">
            <div className="t2" style={{ color: 'var(--text)', fontWeight: 600 }}>Nuoroda savivaldybei</div>
            {link ? (
              <>
                <div className="copy"><input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Nuoroda" /><button className="btn" onClick={copyLink}>Kopijuoti</button></div>
                <div><button className="btn ghost sm" disabled={busy === 'muni'} onClick={newLink} style={{ paddingLeft: 0 }}>Sukurti naują nuorodą</button></div>
              </>
            ) : <div><button className="btn pri" disabled={busy === 'muni'} onClick={newLink}>Sukurti nuorodą</button></div>}
            <Switch on={muni.enabled} onChange={(v) => setMuni((x) => ({ ...x, enabled: v }))} label="Nuoroda veikia" hint={muni.enabled ? 'Savivaldybė gali įkelti informaciją' : 'Nuoroda išjungta'} />
            <Num label="Savaitės parodymų limitas" value={muni.weeklyLimit} onChange={(v) => setMuni((x) => ({ ...x, weeklyLimit: v }))} unit="/sav." />
            <div className="t2" style={{ color: 'var(--text)', fontWeight: 600, marginTop: 4 }}>Rekvizitai (įvesti iš anksto)</div>
            <label>Pavadinimas<input value={muni.company.name || ''} onChange={(e) => setMC('company', 'name', e.target.value)} /></label>
            <div className="pol-f2">
              <label>Įmonės kodas<input value={muni.company.code || ''} onChange={(e) => setMC('company', 'code', e.target.value)} /></label>
              <label>El. paštas<input type="email" value={muni.company.email || ''} onChange={(e) => setMC('company', 'email', e.target.value)} /></label>
            </div>
            <label>Adresas<input value={muni.company.address || ''} onChange={(e) => setMC('company', 'address', e.target.value)} /></label>
            <div className="pol-f2">
              <label>Kontaktinis asmuo<input value={muni.contact.name || ''} onChange={(e) => setMC('contact', 'name', e.target.value)} /></label>
              <label>Telefonas<input type="tel" value={muni.contact.phone || ''} onChange={(e) => setMC('contact', 'phone', e.target.value)} /></label>
            </div>
            <div className="pol-act"><button className="btn pri" disabled={busy === 'muni'} onClick={() => saveMuni({ enabled: muni.enabled, weeklyLimit: Number(muni.weeklyLimit), company: muni.company, contact: muni.contact })}>Išsaugoti</button></div>
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="t2" style={{ color: 'var(--text)', fontWeight: 600 }}>Įkelta informacija</div>
            {!munOrders.length ? <p className="t2">Savivaldybė dar nieko neįkėlė.</p> : (
              <div className="list" style={{ marginTop: 6 }}>
                {munOrders.map((m, i) => {
                  const st = m.rejected ? ['Grąžinta', 'cancel'] : m.approved ? ['Patvirtinta', 'active'] : ['Laukia tvirtinimo', 'reserved'];
                  return (
                    <div className="row pol-mun" key={m.id}>
                      <div className="rank">{i + 1}</div>
                      <div style={{ minWidth: 0 }}><div className="t1 pol-wrap">{m.name || 'Be pavadinimo'}</div><div className="t2">{dRange(m.start, m.end)} · {n(m.playsPerWeek)} parod./sav.</div></div>
                      <span className={'chip ' + st[1]}>{st[0]}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
