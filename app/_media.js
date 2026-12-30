import { useEffect, useMemo, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { api, addDays, fmtDate, hm, ask } from './_ui';

/* ---------------- Media ---------------- */
function probe(file) {
  return new Promise((res) => {
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('image/')) {
      const im = new Image();
      im.onload = () => { res({ width: im.naturalWidth, height: im.naturalHeight, durationSec: 10 }); URL.revokeObjectURL(url); };
      im.onerror = () => res({ durationSec: 10 });
      im.src = url;
      return;
    }
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => { res({ width: v.videoWidth, height: v.videoHeight, durationSec: Math.round(v.duration * 10) / 10 }); URL.revokeObjectURL(url); };
    v.onerror = () => res({ durationSec: 10 });
    v.src = url;
  });
}

export function Media({ state, reload, say }) {
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState('');
  const [web, setWeb] = useState({ name: 'Eskimi DOOH', url: '', durationSec: 10 });
  const input = useRef(null);
  const usedBy = useMemo(() => {
    const m = {};
    state.campaigns.filter((c) => c.status !== 'archived').forEach((c) => { (m[c.creativeId] = m[c.creativeId] || []).push(c.client); });
    return m;
  }, [state]);

  async function files(list) {
    for (const file of Array.from(list)) {
      try {
        setBusy(`Keliama: ${file.name}…`);
        const meta = await probe(file);
        const b = await upload('media/' + file.name.replace(/[^a-zA-Z0-9._-]+/g, '_'), file, { access: 'public', handleUploadUrl: '/api/admin/upload', multipart: file.size > 20 * 1024 * 1024 });
        await api('creatives', { body: { name: file.name.replace(/\.[^.]+$/, ''), url: b.url, kind: file.type.startsWith('image/') ? 'image' : 'video', sizeBytes: file.size, ...meta } });
        if (meta.width && (meta.width !== state.settings.width || meta.height !== state.settings.height)) say(`Dėmesio: ${file.name} yra ${meta.width}×${meta.height}, o ekranas ${state.settings.width}×${state.settings.height}.`);
      } catch (e) { say('Nepavyko įkelti: ' + e.message); }
    }
    setBusy('');
    await reload();
  }
  async function patch(id, body, msg) { try { await api('creatives/' + id, { body }); await reload(); if (msg) say(msg); } catch (e) { say(e.message); } }
  async function playNow(c) {
    if (!(await ask(`Rodyti „${c.name}“ ekrane dabar?`, { ok: 'Rodyti' }))) return;
    try { await api('play-now', { body: { creativeId: c.id } }); say('Siunčiama į ekraną – pasirodys per ~5 s.'); } catch (e) { say(e.message); }
  }
  async function remove(c) {
    if (!(await ask(`Ištrinti „${c.name}“?`, { ok: 'Ištrinti', danger: true }))) return;
    try { await api('creatives/' + c.id + '/delete', { body: {} }); await reload(); say('Klipas ištrintas.'); } catch (e) { say(e.message); }
  }
  async function addWeb() {
    if (!web.url) return;
    try { await api('creatives', { body: { name: web.name, url: web.url, kind: 'web', durationSec: Number(web.durationSec) || 10 } }); setWeb({ ...web, url: '' }); await reload(); say('Tinklalapio vieta pridėta.'); } catch (e) { say(e.message); }
  }
  return (
    <>
      <h1>Klipai</h1>
      <p className="sub">Formatas: MP4 (H.264), {state.settings.width}×{state.settings.height} px, 10–15 s. Vidinis turinys užpildo laisvas vietas.</p>
      <div className={'drop' + (drag ? ' on' : '')} onClick={() => input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); files(e.dataTransfer.files); }}>
        {busy || 'Nutempkite vaizdo įrašus ar paveikslėlius čia arba spauskite, kad pasirinktumėte'}
        <input ref={input} type="file" multiple accept="video/mp4,video/quicktime,video/webm,image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(e) => files(e.target.files)} />
      </div>
      <div className="media" style={{ marginTop: 16 }}>
        {state.creatives.map((c) => (
          <div className="card" key={c.id} style={{ padding: 12, opacity: c.disabled ? 0.5 : 1 }}>
            <div className="thumb">{c.kind === 'video' ? <video src={c.url + '#t=1'} muted preload="metadata" onMouseOver={(e) => e.target.play()} onMouseOut={(e) => e.target.pause()} /> : c.kind === 'image' ? <img src={c.url} alt="" /> : <span>Tinklalapis · {c.url.slice(0, 40)}</span>}</div>
            <div className="t1" style={{ marginTop: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.name}>{c.name}</div>
            <div className="t2">{c.durationSec} s{c.width ? ` · ${c.width}×${c.height}` : ''}{c.sizeBytes ? ` · ${(c.sizeBytes / 1048576).toFixed(1)} MB` : ''}{usedBy[c.id] ? ` · ${usedBy[c.id].join(', ')}` : ''}</div>
            {c.width && (c.width !== state.settings.width || c.height !== state.settings.height) && <div className="t2 warn">Ne ekrano formato ({state.settings.width}×{state.settings.height})</div>}
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <button className="pill on" onClick={() => playNow(c)}>▶ Rodyti dabar</button>
              <button className={'pill' + (c.isHouse ? ' on' : '')} onClick={() => patch(c.id, { isHouse: !c.isHouse }, c.isHouse ? 'Nebenaudojama tuščioms vietoms.' : 'Pildys tuščias vietas.')}>{c.isHouse ? '✓ Vidinis turinys' : 'Naudoti tuščioms vietoms'}</button>
              <button className="pill" onClick={() => { const d = prompt('Trukmė sekundėmis', c.durationSec); if (d) patch(c.id, { durationSec: Number(d) }, 'Trukmė pakeista.'); }}>Trukmė</button>
              <button className="pill" onClick={() => remove(c)} style={{ color: 'var(--bad)' }}>Ištrinti</button>
            </div>
          </div>
        ))}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h2>Tinklalapio vieta (pvz. Eskimi grotuvas)</h2>
        <div className="form" style={{ gridTemplateColumns: '1fr 2fr 100px auto', alignItems: 'end' }}>
          <label>Pavadinimas<input value={web.name} onChange={(e) => setWeb({ ...web, name: e.target.value })} /></label>
          <label>Nuoroda<input value={web.url} placeholder="https://…" onChange={(e) => setWeb({ ...web, url: e.target.value })} /></label>
          <label>Sek.<input type="number" value={web.durationSec} onChange={(e) => setWeb({ ...web, durationSec: e.target.value })} /></label>
          <button className="btn" onClick={addWeb}>Pridėti</button>
        </div>
      </div>
    </>
  );
}

/* ---------------- Reports ---------------- */
export function Reports({ state }) {
  const [from, setFrom] = useState(addDays(state.today, -6));
  const [to, setTo] = useState(state.today);
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState(null);
  useEffect(() => {
    let live = true;
    const load = (first) => {
      if (first) { setR(null); setErr(''); }
      api(`report?from=${from}&to=${to}`).then((d) => { if (live) { setR(d); setErr(''); } }).catch((e) => { if (live && first) setErr(e.message); });
    };
    load(true);
    const iv = setInterval(() => load(false), 15000);
    return () => { live = false; clearInterval(iv); };
  }, [from, to]);
  const selC = r && sel ? r.campaigns.find((c) => c.campaignId === sel) : null;
  const chartDays = r ? r.days.map((d) => ({ date: d.date, plays: selC ? (selC.byDate[d.date] || 0) : d.plays })) : [];
  const max = Math.max(1, ...chartDays.map((d) => d.plays));
  const chartTotal = chartDays.reduce((a, d) => a + d.plays, 0);
  const maxC = r ? Math.max(1, ...r.campaigns.map((c) => c.plays)) : 1;
  const maxSec = r ? Math.max(0, ...r.campaigns.map((c) => c.sec)) : 0;
  function csv() {
    const rows = [['Klientas', 'Kampanija', 'Paketas', 'Parodymai', 'Eterio laikas (s)', ...r.days.map((d) => d.date)]];
    r.campaigns.forEach((c) => rows.push([c.client, c.name, c.package, c.plays, c.sec, ...r.days.map((d) => c.byDate[d.date] || 0)]));
    const txt = rows.map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + txt], { type: 'text/csv' }));
    a.download = `alytus-parodymai-${from}_${to}.csv`;
    a.click();
  }
  return (
    <>
      <h1>Ataskaitos</h1>
      <p className="sub">Parodymus registruoja pats grotuvas, kai klipas parodomas iki galo.</p>
      <div className="filters" style={{ alignItems: 'end' }}>
        <label style={{ width: 160 }}>Nuo<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label style={{ width: 160 }}>Iki<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button className="pill" onClick={() => { setFrom(addDays(state.today, -6)); setTo(state.today); }}>7 d.</button>
        <button className="pill" onClick={() => { setFrom(addDays(state.today, -29)); setTo(state.today); }}>30 d.</button>
        <div className="spacer" />
        {r && <button className="btn sm" onClick={csv}>Atsisiųsti CSV</button>}
      </div>
      {err && <div className="err">{err}</div>}
      {!r ? !err && <p className="mut">Skaičiuojama…</p> : (
        <div className="grid">
          <div className="card">
            <h2 style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
              <span>{selC ? `${selC.name || selC.client}` : 'Parodymai per dieną'} <span className="dim" style={{ fontWeight: 400 }}>· iš viso {chartTotal.toLocaleString('lt-LT')}</span></span>
              {selC && <button className="pill" onClick={() => setSel(null)}>← Visos</button>}
            </h2>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', inset: '0 0 22px 0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
                {[0, 1, 2, 3].map((k) => <div key={k} style={{ borderTop: '1px solid var(--line2)', opacity: 0.5 }} />)}
              </div>
              <div className="mut" style={{ position: 'absolute', top: -4, right: 0, fontSize: 11 }}>{max.toLocaleString('lt-LT')}</div>
              <div className="bars" style={{ marginBottom: 22 }}>
                {chartDays.map((d) => <div key={d.date} className={d.plays === max && d.plays ? 'hi' : ''} style={{ height: (d.plays / max) * 100 + '%' }} title={`${d.date}: ${d.plays}`}><span>{fmtDate(d.date)}</span></div>)}
              </div>
            </div>
          </div>
          <div className="card">
            <div className="row head" style={{ gridTemplateColumns: '34px 1.6fr 1.3fr 150px' }}><div className="rank">#</div><div>Klipas</div><div>Parodymai</div><div style={{ textAlign: 'right' }}>Eterio laikas</div></div>
            {!r.campaigns.length && <p className="mut" style={{ padding: '14px 4px' }}>Šiuo laikotarpiu parodymų nėra.</p>}
            <div className="list">
              {r.campaigns.map((c, i) => (
                <div key={c.campaignId} className="row click" style={{ gridTemplateColumns: '34px 1.6fr 1.3fr 150px', boxShadow: sel === c.campaignId ? 'inset 2px 0 0 #4ade80' : 'none' }} onClick={() => setSel(sel === c.campaignId ? null : c.campaignId)}>
                  <div className="rank">{i + 1}</div>
                  <div><div className="t1">{c.campaignId === 'rodyti-dabar' ? 'Rodyta rankiniu būdu' : (c.name || c.client)}</div><div className="t2">{c.name && c.name !== c.client ? c.client + ' · ' : ''}{(state.packages[c.package] || {}).label || ''}</div></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: 10, alignItems: 'center' }}><div className={'num' + (c.plays && c.plays === maxC ? ' best' : '')}>{c.plays.toLocaleString('lt-LT')}</div><div className="bar"><i style={{ width: (c.plays / maxC) * 100 + '%' }} /></div></div>
                  <div className={'num' + (c.sec && c.sec === maxSec ? ' best' : '')} style={{ whiteSpace: 'nowrap', fontFamily: 'inherit' }}>{c.sec >= 3600 ? Math.floor(c.sec / 3600) + ' h ' + Math.round((c.sec % 3600) / 60) + ' min' : Math.round(c.sec / 60) + ' min'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------- Settings ---------------- */
export function Settings({ state, reload, say }) {
  const [s, setS] = useState(state.settings);
  const [urls, setUrls] = useState(null);
  useEffect(() => { api('player-url').then(setUrls).catch(() => {}); }, []);
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  async function save() { try { await api('settings', { body: s }); await reload(); say('Nustatymai išsaugoti.'); } catch (e) { say(e.message); } }
  function Copy({ v }) { return <div className="copy"><input readOnly value={v || ''} onFocus={(e) => e.target.select()} /><button className="btn sm" onClick={() => { navigator.clipboard.writeText(v); say('Nukopijuota.'); }}>Kopijuoti</button></div>; }
  return (
    <>
      <h1>Nustatymai</h1>
      <p className="sub">Ekrano darbo laikas ir ciklas. Pakeitimai ekraną pasiekia per kelias sekundes.</p>
      <div className="grid g2">
        <div className="card">
          <h2>Ekranas</h2>
          <div className="form">
            <label className="full">Pavadinimas<input value={s.screenName} onChange={set('screenName')} /></label>
            <label className="full">Adresas<input value={s.address} onChange={set('address')} /></label>
            <label>Įsijungia (val.)<input type="number" min="0" max="23" value={s.openHour} onChange={set('openHour')} /></label>
            <label>Išsijungia (val.)<input type="number" min="1" max="24" value={s.closeHour} onChange={set('closeHour')} /></label>
            <label>Vietos trukmė (s)<input type="number" value={s.slotSec} onChange={set('slotSec')} /></label>
            <label>Vietų cikle<input type="number" value={s.slotsPerLoop} onChange={set('slotsPerLoop')} /></label>
            <label>Agentūrų komisinis (%)<input type="number" value={s.agencyCommissionPct} onChange={set('agencyCommissionPct')} /></label>
          </div>
          <div className="actions"><button className="btn pri" onClick={save}>Išsaugoti</button></div>
        </div>
        <div className="grid" style={{ alignContent: 'start' }}>
          <div className="card">
            <h2>Grotuvo nuoroda</h2>
            <p className="t2">Šią nuorodą įdėkite į ViPlex Express kaip „Web Page“ valdiklį per visą ekraną ({s.width}×{s.height}).</p>
            <Copy v={urls && urls.playerUrl} />
            <p className="t2" style={{ marginTop: 8 }}>Derinimui pridėkite <span className="mono">&amp;debug=1</span> – ekrano kampe matysite, kas groja.</p>
          </div>
          <div className="card">
            <h2>AI agento jungtis (MCP)</h2>
            <p className="t2">Claude → Nustatymai → Jungtys → „Pridėti savo jungtį“ ir įklijuokite šią nuorodą. Ji slapta, kaip slaptažodis.</p>
            <Copy v={urls && urls.mcpUrl} />
          </div>
          <div className="card">
            <h2>Paskutiniai pakeitimai</h2>
            <div className="list">{[...(state.log || [])].reverse().slice(0, 8).map((l, i) => <div key={i} className="row" style={{ gridTemplateColumns: '120px 60px 1fr' }}><div className="t2 mono">{l.at.slice(5, 16).replace('T', ' ')}</div><div className="t2">{l.actor === 'agent' ? 'Agentas' : 'Admin'}</div><div className="t2">{l.what}</div></div>)}</div>
          </div>
        </div>
      </div>
      <GuaranteePolicy settings={state.settings} />
    </>
  );
}

// Written policy: how the screen decides which ad plays when (agreed Dec 2026).
export function GuaranteePolicy({ settings = {} }) {
  const oh = settings.openHour == null ? 6 : Number(settings.openHour), ch = settings.closeHour == null ? 24 : Number(settings.closeHour);
  const slots = Math.max(0, ch - oh) * 360;
  const hrs = Math.max(0, ch - oh), loopsDay = hrs * 30, loopsWk = Math.max(1, loopsDay * 7);
  const fmt = (n) => Math.round(n).toLocaleString('lt-LT');
  const freq = (n) => {
    const r = n / loopsWk;
    if (r >= 1) { const extra = n - loopsWk, perDay = extra / 7; return '1× kiekviename cikle + 1 papildomas kas ~' + Math.round((hrs * 60) / Math.max(1, perDay)) + ' min.'; }
    const k = 1 / r; return 'kas ~' + k.toFixed(1).replace('.', ',') + ' ciklo (~kas ' + (k * 2).toFixed(1).replace('.', ',') + ' min.)';
  };
  const tiers = [3600, 1800, 1200].map((n) => ({ n, day: n / 7, hour: n / 7 / Math.max(1, hrs), per: n / loopsWk, f: freq(n) }));
  const rules = [
    ['2 min. ciklas nesikeičia', 'Ciklas visada trunka 2 min. Keičiasi tik tai, kiek kartų ir kaip dažnai kiekviena reklama jame rodoma.'],
    ['Nėra fiksuotų vietų', 'Ekrano laikas (' + String(oh).padStart(2, '0') + '–' + String(ch).padStart(2, '0') + ' val.) dalinamas 10 s gabalėliais – ' + slots.toLocaleString('lt-LT') + ' per dieną. Kiekviena mokama reklama gauna tiek vietų, kiek reikia pažadėtiems parodymams.'],
    ['Tikslas ir terminas', 'Parodymai tolygiai išdėliojami per visą užsakytą laikotarpį, kad iki pabaigos būtų surinkti visi.'],
    ['Pirmenybė, kai vietos trūksta', '1) brangiausia reklama, 2) daugiausia parodymų turinti, 3) ta, kurios terminas baigiasi greičiausiai.'],
    ['Nemokamos ir vidinės reklamos', 'Užpildo tik likusią ciklo vietą. Kai mokamų mažai – rodomos kiekviename cikle, kai daug – kas 2-ą ar 3-ią ciklą, paeiliui. Ekranas niekada nestovi tuščias.'],
    ['Neparduodame daugiau, nei telpa', 'Jei mokamų parodymų pasirinktomis datomis nebetelpa, portalas tas datas rodo kaip užimtas.'],
    ['Išjungtas ekranas', 'Parodymai, prarasti ekranui neveikiant (pvz., nesant elektros), kol kas automatiškai nekompensuojami.'],
  ];
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h2>Parodymų garantijos politika</h2>
      <p className="t2" style={{ marginTop: 2 }}>Kaip ekranas sprendžia, kuri reklama kada rodoma.</p>
      <div style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '12px 14px', margin: '14px 0 10px' }}>
        <div className="t1">Savaitės matematika</div>
        <div className="t2" style={{ whiteSpace: 'normal' }}>Ekranas veikia {String(oh).padStart(2, '0')}–{String(ch).padStart(2, '0')} val. = {hrs} val. · 1 ciklas = 2 min. → {fmt(loopsDay)} ciklų per dieną × 7 = <b>{fmt(loopsWk)} ciklų per savaitę</b>.</div>
      </div>
      <div className="list" style={{ marginBottom: 16 }}>
        <div className="row" style={{ gridTemplateColumns: '1.1fr .8fr .8fr .8fr 2.2fr', fontWeight: 500 }}>
          <div className="t2">Paketas</div><div className="t2 num">Per dieną</div><div className="t2 num">Per valandą</div><div className="t2 num">Per ciklą</div><div className="t2">Dažnis</div>
        </div>
        {tiers.map((t) => (
          <div key={t.n} className="row" style={{ gridTemplateColumns: '1.1fr .8fr .8fr .8fr 2.2fr' }}>
            <div className="t1">{fmt(t.n)} / sav.</div>
            <div className="num">{fmt(t.day)}</div>
            <div className="num">~{fmt(t.hour)}</div>
            <div className="num">{t.per.toFixed(2).replace('.', ',')}</div>
            <div className="t2" style={{ whiteSpace: 'normal' }}>{t.f}</div>
          </div>
        ))}
      </div>
      <div className="list">
        {rules.map(([h, d], i) => (
          <div key={h} className="row" style={{ gridTemplateColumns: '28px 220px 1fr', alignItems: 'start' }}>
            <div className="rank">{i + 1}</div><div className="t1">{h}</div><div className="t2" style={{ whiteSpace: 'normal' }}>{d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Invoices (sąskaitos) ---------------- */
// Short client keyword: drop legal forms/quotes, keep the first meaningful word.
const LEGAL = /^(uab|ab|mb|vši|vsi|iį|ii|ių|kb|zub|tub|ltd|llc|gmbh|oü|ou|sia|as|pt|cv|inc|co|the)$/i;
function keyword(name) {
  const w = String(name || '').replace(/[„“"'«»,.()]/g, ' ').split(/\s+/).filter(Boolean).filter((x) => !LEGAL.test(x) && x.length > 1);
  const k = w[0] || String(name || '').trim().split(/\s+/)[0] || '';
  const t = k.length > 14 ? k.slice(0, 14) : k;
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}
function money(n) { return (Math.round(Number(n || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' €'; }
const INV_STATUS = { issued: ['Išrašyta', '#b45309', '#fff7ed'], paid: ['Apmokėta', '#15803d', '#e8f6ee'], annulled: ['Anuliuota', '#6b7280', '#f3f4f6'], credit: ['Kreditinė', '#6b7280', '#f3f4f6'] };

export function Invoices({ state }) {
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [grouped, setGrouped] = useState(false);
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [buyers, setBuyers] = useState([]);
  const load = (first) => {
    if (first) { setD(null); setErr(''); }
    const qs = new URLSearchParams();
    if (q.trim()) qs.set('q', q.trim());
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    if (grouped) qs.set('groupBy', 'client');
    api('invoices?' + qs.toString()).then((r) => {
      setD(r); setErr('');
      if (!q.trim() && !from && !to && r && r.invoices) {
        const m = new Map();
        r.invoices.forEach((i) => { const k = keyword(i.buyer); if (k) m.set(k, (m.get(k) || 0) + 1); });
        setBuyers([...m.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]));
      }
    }).catch((e) => { if (first) setErr(e.message); });
  };
  useEffect(() => { load(true); /* eslint-disable-next-line */ }, [q, from, to, grouped]);
  async function act(number, action, confirmMsg) {
    if (confirmMsg && !(await ask(confirmMsg))) return;
    setBusy(number + action);
    try { await api('invoices/' + encodeURIComponent(number) + '/' + action, { body: {} }); load(false); }
    catch (e) { setErr(e.message); }
    setBusy('');
  }
  const t = d && d.totals;
  function statusPill(s) {
    const [lbl, c, bg] = INV_STATUS[s] || [s, '#6b7280', '#f3f4f6'];
    return <span style={{ background: bg, color: c, fontWeight: 600, fontSize: 12, padding: '3px 10px', borderRadius: 999 }}>{lbl}</span>;
  }
  function invRow(i) {
    return (
      <div key={i.number} className="row" style={{ gridTemplateColumns: '96px 1.4fr 1.2fr 110px 92px 150px', alignItems: 'center' }}>
        <div className="t2">{i.date}</div>
        <div><div className="t1">{i.buyer || '—'}</div><div className="t2">{i.number}{i.buyerCode ? ' · ' + i.buyerCode : ''}</div></div>
        <div>{statusPill(i.status)}{i.type === 'credit' ? <span className="t2" style={{ marginLeft: 6 }}>→ {i.origNumber}</span> : ''}</div>
        <div className="num">{money(i.gross)}</div>
        <div>{i.url ? <a className="pill" href={i.url} target="_blank" rel="noreferrer">PDF</a> : <span className="t2">—</span>}</div>
        <div style={{ textAlign: 'right', display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          {i.type === 'invoice' && i.status === 'issued' && <button className="pill" disabled={busy === i.number + 'paid'} onClick={() => act(i.number, 'paid')}>Apmokėta</button>}
          {i.type === 'invoice' && i.status !== 'annulled' && <button className="pill" disabled={busy === i.number + 'credit'} onClick={() => act(i.number, 'credit', 'Išrašyti kreditinę ir anuliuoti sąskaitą ' + i.number + '?')}>Kreditinė</button>}
        </div>
      </div>
    );
  }
  return (
    <>
      <h1>Sąskaitos</h1>
      <p className="sub">Išrašytos PVM sąskaitos faktūros. Filtruokite pagal klientą ir datą.</p>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 14 }}>
        <div className="card"><div className="t2">Išrašyta</div><div style={{ fontSize: 26, fontWeight: 800 }}>{t ? money(t.issued) : '—'}</div></div>
        <div className="card"><div className="t2">Apmokėta</div><div style={{ fontSize: 26, fontWeight: 800, color: '#15803d' }}>{t ? money(t.paid) : '—'}</div></div>
        <div className="card"><div className="t2">Laukia apmokėjimo</div><div style={{ fontSize: 26, fontWeight: 800, color: '#b45309' }}>{t ? money(t.awaiting) : '—'}</div></div>
      </div>
      <div className="filters" style={{ alignItems: 'end' }}>
        <label style={{ flex: 1, minWidth: 180 }}>Klientas<input type="text" value={q} placeholder="įmonė, kodas ar nr." onChange={(e) => setQ(e.target.value)} /></label>
        <label style={{ width: 150 }}>Nuo<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label style={{ width: 150 }}>Iki<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button className="pill" onClick={() => { setFrom(''); setTo(''); setQ(''); }}>Visos</button>
        <button className={'pill' + (grouped ? ' on' : '')} onClick={() => setGrouped(!grouped)}>Pagal klientą</button>
      </div>
      {buyers.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '-4px 0 14px' }}>
          {buyers.map((k) => <button key={k} className={'pill' + (q.trim().toLowerCase() === k.toLowerCase() ? ' on' : '')} onClick={() => setQ(q.trim().toLowerCase() === k.toLowerCase() ? '' : k)}>{k}</button>)}
        </div>
      )}
      {err && <div className="err">{err}</div>}
      {!d ? !err && <p className="mut">Kraunama…</p> : (
        !d.invoices.length ? <p className="mut" style={{ padding: '14px 4px' }}>Sąskaitų pagal filtrą nėra.</p> :
        grouped && d.groups ? (
          <div className="grid">
            {d.groups.map((g) => (
              <div className="card" key={g.client}>
                <h2 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span>{g.client || '—'}</span><span className="num">{money(g.gross)} <span className="dim" style={{ fontWeight: 400, fontSize: 12 }}>· {g.count}</span></span></h2>
                <div className="list">{g.items.map(invRow)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card">
            <div className="row head" style={{ gridTemplateColumns: '96px 1.4fr 1.2fr 110px 92px 150px' }}><div>Data</div><div>Klientas / Nr.</div><div>Būsena</div><div style={{ textAlign: 'left' }}>Suma</div><div>PDF</div><div style={{ textAlign: 'right' }}>Veiksmai</div></div>
            <div className="list">{d.invoices.map(invRow)}</div>
          </div>
        )
      )}
    </>
  );
}
