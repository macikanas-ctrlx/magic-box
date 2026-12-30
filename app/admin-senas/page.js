'use client';
import { useEffect, useState, useCallback } from 'react';
import { api } from '../_ui';
import { Home, Calendar } from '../_home';
import { Campaigns, CampaignModal } from '../_camp';
import { Media, Reports, Settings, Invoices } from '../_media';
import { Landing } from '../_landing';
import { Approvals, pendingOf } from '../_approve';
import { Clients } from '../_clients';
import { Brightness } from '../_bright';
import { Roi } from '../_roi';
import { Political } from '../_political';

export default function Page() {
  const [authed, setAuthed] = useState(null);
  useEffect(() => { api('me').then((r) => setAuthed(r.authed)).catch(() => setAuthed(false)); }, []);
  if (authed === null) return null;
  if (!authed) return <Login onOk={() => setAuthed(true)} />;
  return <App onLogout={() => setAuthed(false)} />;
}

function Login({ onOk }) {
  const [p, setP] = useState('');
  const [e, setE] = useState('');
  const [busy, setBusy] = useState(false);
  async function go(ev) {
    ev.preventDefault();
    setBusy(true); setE('');
    const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: p }) });
    setBusy(false);
    if (r.ok) onOk(); else setE('Neteisingas slaptažodis');
  }
  return (
    <div className="login">
      <form className="card" onSubmit={go}>
        <div className="brand" style={{ marginBottom: 18 }}><i />Magic Box</div>
        <label>Slaptažodis<input type="password" autoFocus value={p} onChange={(x) => setP(x.target.value)} /></label>
        {e && <div className="err">{e}</div>}
        <div className="actions"><button className="btn pri" disabled={busy}>{busy ? 'Jungiamasi…' : 'Prisijungti'}</button></div>
      </form>
    </div>
  );
}

const sv = (d) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>);
const ICON = {
  home: sv(<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>),
  user: sv(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>),
  cal: sv(<><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4" /></>),
  camp: sv(<><path d="M3 11v2l11 4V7z" /><path d="M14 8a4 4 0 0 1 0 8" /></>),
  clip: sv(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></>),
  price: sv(<><path d="M20 12l-8 8-9-9V4h7z" /><circle cx="7.5" cy="7.5" r="1.3" /></>),
  pulse: sv(<path d="M4 20v-5M9 20v-9M14 20v-6M19 20V7" />),
  power: sv(<path d="M13 2L3 14h7l-1 8 10-12h-7z" />),
  coin: sv(<><circle cx="12" cy="12" r="9" /><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2" /></>),
  sun: sv(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
  chart: sv(<path d="M4 19V5M4 19h16M8 15l3-4 3 2 4-6" />),
  doc: sv(<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>),
  layout: sv(<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></>),
  gear: sv(<><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.5-2.3 1a7 7 0 0 0-1.7-1l-.3-2.5h-4l-.3 2.5a7 7 0 0 0-1.7 1l-2.3-1-2 3.5 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.5 2.3-1a7 7 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7 7 0 0 0 1.7-1l2.3 1 2-3.5-2-1.5a7 7 0 0 0 .1-1z" /></>),
  more: sv(<path d="M3 6h18M3 12h18M3 18h18" />),
  flag: sv(<><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>),
  check: sv(<><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.8" /></>),
};

function Frame({ src, title }) {
  return <iframe src={src} title={title} className="frame" />;
}

function PowerView() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const r = await fetch('/api/tuya/status', { cache: 'no-store' }); const j = await r.json(); if (j.error) { setErr(j.error); } else { setErr(''); setD(j); } } catch (e) { setErr(String(e.message || e)); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  const toggle = async (on) => { setBusy(true); try { await fetch('/api/tuya/toggle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ on }) }); await load(); } catch (e) { setErr(String(e.message || e)); } setBusy(false); };
  const p = d && d.power;
  const configured = !d || d.configured !== false;
  const mods = p && Array.isArray(p.detail) ? p.detail.filter((x) => !x.error) : [];
  const onCount = mods.filter((m) => m.on).length;
  return (
    <>
      <h1>Maitinimas</h1>
      <p className="sub">Ekrano galios valdymas · Tuya · {mods.length || 15} modulių · darbo d. 06:30–22:00 · savaitg. 07:30–22:00</p>
      {d && d.kompas && (
        <p className="sub" style={{ marginTop: -6 }}>
          Kompas agentas: {d.kompas.fresh
            ? <span className="ok">● prisijungęs ({d.kompas.mode === 'lan' ? 'LAN' : 'cloud'}{d.kompas.ip ? ', ' + d.kompas.ip : ''})</span>
            : <span className="bad">○ neprisijungęs</span>}
          {d.kompas.playerAlive != null && <> · pleieris: {d.kompas.playerAlive ? 'veikia' : 'nereaguoja'}</>}
          {d.kompas.pending > 0 && <> · komandų eilėje: {d.kompas.pending}</>}
        </p>
      )}
      {err && <div className="card" style={{ borderColor: 'var(--bad)', marginBottom: 14 }}><span className="bad">Klaida: {err}</span></div>}
      {!d ? <p className="mut" style={{ marginTop: 20 }}>Kraunama…</p>
        : !configured ? <div className="card"><p className="mut" style={{ margin: 0 }}>Tuya valdymas aktyvus tik gyvoje versijoje (3dalytus.lt). Peržiūroje jis išjungtas.</p></div>
        : !p ? <div className="card"><p className="mut" style={{ margin: 0 }}>Nepavyko nuskaityti ekrano būsenos.</p></div>
        : (
          <>
            <div className="grid g4" style={{ marginBottom: 14 }}>
              <div className="card kpi"><div className="l">Būsena</div><div className="v" style={{ fontSize: 22 }}>{p.on ? <span className="ok"><span className="dot" style={{ background: 'var(--ok)' }} />Įjungtas</span> : <span className="bad"><span className="dot" style={{ background: 'var(--bad)' }} />Išjungtas</span>}</div><div className="s">{p.online ? 'Ryšys yra' : 'Nėra ryšio'}</div></div>
              <div className="card kpi"><div className="l">Moduliai</div><div className="v">{onCount}/{mods.length}</div><div className="s">veikia dabar</div></div>
              <div className="card kpi"><div className="l">Grafikas</div><div className="v" style={{ fontSize: 17 }}>06:30 / 07:30</div><div className="s">iki 22:00</div></div>
              <div className="card kpi"><div className="l">Valdymas</div><div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="btn pri sm" disabled={busy} onClick={() => toggle(true)}>Įjungti</button><button className="btn sm" disabled={busy} onClick={() => toggle(false)}>Išjungti</button></div></div>
            </div>
            <div className="card">
              <h2 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>Moduliai <button className="btn ghost sm" onClick={load}>Atnaujinti</button></h2>
              <div className="row head" style={{ gridTemplateColumns: '40px 1fr 110px' }}><div className="rank">#</div><div>Modulis</div><div className="num">Būsena</div></div>
              <div className="list">{mods.map((m, i) => (<div className="row" key={m.id + m.code} style={{ gridTemplateColumns: '40px 1fr 110px' }}><div className="rank">{i + 1}</div><div className="t1">{m.name || m.id}</div><div className="num">{m.on ? <span className="ok">● Veikia</span> : <span className="dim">○ Išjungta</span>}</div></div>))}</div>
            </div>
          </>
        )}
    </>
  );
}

function App({ onLogout }) {
  const [tab, setTab] = useState('home');
  const [state, setState] = useState(null);
  const [toast, setToast] = useState('');
  const [edit, setEdit] = useState(null); // campaign being edited
  const [navopen, setNavopen] = useState(false);
  const say = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2600); }, []);
  const reload = useCallback(async () => { try { setState(await api('state')); } catch (e) { say(e.message); } }, [say]);
  useEffect(() => { reload(); }, [reload]);

  const groups = [
    ['Pagrindinis', [['home', 'Apžvalga', ICON.home], ['ok', 'Tvirtinimas', ICON.check], ['cal', 'Kalendorius', ICON.cal], ['camps', 'Kampanijos', ICON.camp], ['pol', 'Politinė reklama', ICON.flag], ['media', 'Klipai', ICON.clip], ['mon', 'Kainos', ICON.price]]],
    ['Kita', [['cli', 'Klientai', ICON.user], ['inv', 'Sąskaitos', ICON.doc], ['rep', 'Ataskaitos', ICON.chart], ['roi', 'Atsiperkamumas', ICON.coin], ['pw', 'Maitinimas', ICON.power], ['br', 'Ryškumas', ICON.sun]]],
    ['Paskyra', [['set', 'Nustatymai', ICON.gear]]],
  ];
  const pick = (k) => { setTab(k); setNavopen(false); };

  return (
    <div className={'app' + (navopen ? ' navopen' : '')}>
      <aside className="side">
        <a className="logo" href="/" style={{ textDecoration: 'none', color: 'inherit' }}><span className="mk" />Magic Box</a>
        {groups.map(([sec, items]) => (
          <div key={sec}>
            <div className="nsec">{sec}</div>
            {items.map(([k, l, ic]) => <button key={k} className={'snav' + (tab === k ? ' on' : '')} onClick={() => pick(k)}>{ic}{l}{k === 'ok' && state && pendingOf(state).length > 0 && <span className="nbadge">{pendingOf(state).length}</span>}</button>)}
          </div>
        ))}
        <div className="sfoot">
          <span className="av">A</span>
          <div style={{ flex: 1 }}><div className="nm">Andrius</div><div className="rl">Administratorius</div></div>
          <button className="icobtn" title="Atsijungti" onClick={async () => { await fetch('/api/logout', { method: 'POST' }); onLogout(); }}>⎋</button>
        </div>
      </aside>

      <div className="navov" onClick={() => setNavopen(false)} />

      <div className="main">
        <div className="tbar">
          <button className="burger" onClick={() => setNavopen((v) => !v)} aria-label="Meniu">☰</button>
          <a className="brand" href="/" style={{ textDecoration: 'none', color: 'inherit' }}><i />Magic Box</a>
        </div>
        <div className="content">
          {!state ? <p className="mut" style={{ marginTop: 40 }}>Kraunama…</p> : (
            <>
              {tab === 'home' && pendingOf(state).length > 0 && <button className="apbanner" onClick={() => pick('ok')}><b>{pendingOf(state).length}</b> {pendingOf(state).length === 1 ? 'reklama laukia' : 'reklamos laukia'} patvirtinimo<span>Peržiūrėti →</span></button>}
              {tab === 'ok' && <Approvals state={state} reload={reload} say={say} />}
              {tab === 'home' && <Home state={state} openCamp={setEdit} />}
              {tab === 'cal' && <Calendar state={state} openCamp={setEdit} />}
              {tab === 'camps' && <Campaigns state={state} openCamp={setEdit} />}
              {tab === 'media' && <Media state={state} reload={reload} say={say} />}
              {tab === 'land' && <Landing state={state} reload={reload} say={say} />}
              {tab === 'rep' && <Reports state={state} />}
              {tab === 'inv' && <Invoices state={state} />}
              {tab === 'cli' && <Clients state={state} say={say} />}
              {tab === 'mon' && <><h1>Kainos</h1><p className="sub">Kainų monitorius · rinkos kainos</p><Frame src="/portalas/kainos?embed=1" title="Kainos" /></>}
              {tab === 'pw' && <PowerView />}
              {tab === 'br' && <Brightness say={say} />}
              {tab === 'roi' && <Roi say={say} />}
              {tab === 'pol' && <Political say={say} />}
              {tab === 'set' && <Settings state={state} reload={reload} say={say} />}
            </>
          )}
        </div>
      </div>

      <nav className="botnav">
        <button className={'bn' + (tab === 'home' ? ' on' : '')} onClick={() => pick('home')}>{ICON.home}<span>Apžvalga</span></button>
        <button className={'bn' + (tab === 'camps' ? ' on' : '')} onClick={() => pick('camps')}>{ICON.camp}<span>Kampanijos</span></button>
        <button className={'bn' + (tab === 'media' ? ' on' : '')} onClick={() => pick('media')}>{ICON.clip}<span>Klipai</span></button>
        <button className={'bn' + (tab === 'inv' ? ' on' : '')} onClick={() => pick('inv')}>{ICON.doc}<span>Sąskaitos</span></button>
        <button className="bn" onClick={() => setNavopen(true)}>{ICON.more}<span>Daugiau</span></button>
      </nav>

      {edit && state && <CampaignModal state={state} init={edit} onClose={() => setEdit(null)} onSaved={async (m) => { setEdit(null); await reload(); say(m); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
