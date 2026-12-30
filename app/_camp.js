import { useEffect, useState } from 'react';
import { STATUS_LT, api, eur, addDays, ask } from './_ui';
import { openAccount } from './_clients';

/* ---------------- Campaigns ---------------- */
const ddmm = (d) => (d ? d.slice(8, 10) + '.' + d.slice(5, 7) : '');
// Status tags: when it runs (now / planned / ended) + for portal orders payment and approval.
function isCancelled(c, state) {
  if (c.cancelled) return true;
  const cr = (state.creatives || []).find((x) => x.id === c.creativeId);
  return !!(cr && cr.portal && cr.portal.cancelled && c.status === 'archived');
}
function campTags(c, state) {
  const t = state.today, out = [];
  if (isCancelled(c, state)) {
    const cr = (state.creatives || []).find((x) => x.id === c.creativeId);
    const pay = (cr && cr.portal && cr.portal.payment) || {};
    out.push(['cancel', 'Atšaukta']);
    if (pay.status === 'paid') out.push(['reserved', 'Buvo apmokėta']);
    return out;
  }
  if (c.status === 'active') {
    if (c.end < t) out.push(['archived', 'Baigėsi']);
    else if (c.start > t) out.push(['plan', 'Suplanuota · nuo ' + ddmm(c.start)]);
    else out.push(['active', 'Rodoma']);
  } else out.push([c.status, STATUS_LT[c.status] || c.status]);
  const cr = (state.creatives || []).find((x) => x.id === c.creativeId);
  const p = cr && cr.portal;
  if (p) {
    const pay = p.payment || {};
    out.push(pay.status === 'paid' ? ['paid', 'Apmokėta'] : ['reserved', 'Laukia apmokėjimo']);
    out.push(cr.disabled ? ['reserved', 'Laukia patvirtinimo'] : ['paid', 'Patvirtinta']);
  }
  return out;
}
export function Campaigns({ state, openCamp }) {
  const [f, setF] = useState('all');
  const [rep, setRep] = useState(null);
  useEffect(() => { api('report?from=' + addDays(state.today, -6) + '&to=' + state.today).then(setRep).catch(() => {}); }, [state.today]);
  const plays = Object.fromEntries((rep ? rep.campaigns : []).map((r) => [r.campaignId, r.plays]));
  const maxPlays = Math.max(1, ...Object.values(plays));
  let list = state.campaigns;
  if (f === 'live') list = list.filter((c) => c.status === 'active' && c.start <= state.today && c.end >= state.today);
  if (f === 'plan') list = list.filter((c) => c.status === 'active' && c.start > state.today);
  if (f === 'reserved') list = list.filter((c) => c.status === 'reserved');
  if (f === 'paused') list = list.filter((c) => c.status === 'paused');
  if (f === 'done') list = list.filter((c) => (c.status === 'archived' || c.end < state.today) && !isCancelled(c, state));
  if (f === 'cancel') list = list.filter((c) => isCancelled(c, state));
  if (f === 'all') list = list.filter((c) => c.status !== 'archived');
  list = [...list].sort((a, b) => (plays[b.id] || 0) - (plays[a.id] || 0) || (a.start < b.start ? -1 : 1));
  const bestPrice = Math.max(0, ...list.map((c) => c.priceEur || 0));
  const filters = [['all', 'Visos'], ['live', 'Rodomos'], ['plan', 'Suplanuotos'], ['reserved', 'Rezervuotos'], ['paused', 'Pristabdytos'], ['done', 'Pasibaigusios'], ['cancel', 'Atšauktos']];
  return (
    <>
      <h1>Kampanijos</h1>
      <p className="sub">Surikiuota pagal parodymus per 7 dienas.</p>
      <div className="filters">{filters.map(([k, l]) => <button key={k} className={'pill' + (f === k ? ' on' : '')} onClick={() => setF(k)}>{l}</button>)}</div>
      <div className="card">
        <div className="row head camp-row"><div className="rank">#</div><div>Klipas</div><div>Būsena</div><div>Parodymai (7 d.)</div><div style={{ textAlign: 'right' }}>Kaina</div></div>
        {!list.length && <p className="mut" style={{ padding: '14px 4px' }}>Nėra kampanijų.</p>}
        <div className="list">
          {list.map((c, i) => {
            const pk = state.packages[c.package] || {};
            const p = plays[c.id] || 0;
            return (
              <div key={c.id} className="row click camp-row" onClick={() => openCamp(c)}>
                <div className="rank">{i + 1}</div>
                <div><div className="t1">{c.name || c.client}</div><div className="t2">{c.name && c.name !== c.client ? c.client + ' · ' : ''}{pk.label} · {c.start} – {c.end}{c.slots && c.slots.length ? ` · vieta ${c.slots.map((s) => s + 1).join('+')}` : ''}</div></div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{campTags(c, state).map(([cls, t]) => <span key={t} className={'chip ' + cls}>{t}</span>)}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr', gap: 10, alignItems: 'center' }}><div className={'num' + (p && p === maxPlays ? ' best' : '')}>{p.toLocaleString('lt-LT')}</div><div className="bar"><i style={{ width: (p / maxPlays) * 100 + '%' }} /></div></div>
                <div className={'num' + (c.priceEur && c.priceEur === bestPrice ? ' best' : '')}>{eur(c.priceEur)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

export function CampaignModal({ state, init, onClose, onSaved }) {
  const isNew = !!init.isNew;
  const [f, setF] = useState(() => ({
    client: init.client || '', name: init.name || '', package: init.package || 'standartas',
    start: init.start && init.start >= state.today ? init.start : init.start || state.today,
    end: init.end || '', creativeId: init.creativeId || '', priceEur: init.priceEur ?? '',
    viaAgency: !!init.viaAgency, contact: init.contact || '', notes: init.notes || '', status: init.status || '',
    slots: init.slots || null
  }));
  const [avail, setAvail] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pk = state.packages[f.package] || {};
  const end = f.end || addDays(f.start, pk.unit === 'd.' ? 0 : 6);
  const days = Math.round((new Date(end + 'T12:00:00Z') - new Date(f.start + 'T12:00:00Z')) / 86400000) + 1;
  const suggested = pk.price ? (pk.unit === 'd.' ? pk.price * days : Math.round(pk.price * days / 7)) : 0;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  useEffect(() => {
    if (!isNew) return;
    setAvail(null);
    const t = setTimeout(() => api(`availability?package=${f.package}&start=${f.start}&end=${end}`).then(setAvail).catch(() => setAvail(null)), 250);
    return () => clearTimeout(t);
  }, [f.package, f.start, end, isNew]);

  const slotFree = f.slots && avail ? avail.freeOptions.find((o) => o.slots[0] === f.slots[0]) : null;

  async function save() {
    setBusy(true); setErr('');
    try {
      const body = { client: f.client, name: f.name, package: f.package, start: f.start, end, creativeId: f.creativeId || null, priceEur: f.priceEur === '' ? suggested : Number(f.priceEur), viaAgency: f.viaAgency, contact: f.contact, notes: f.notes };
      if (isNew) {
        if (slotFree) { body.slots = slotFree.slots; body.parity = slotFree.parity; }
        await api('campaigns', { body });
        onSaved(f.creativeId ? 'Kampanija užsakyta ir bus rodoma.' : 'Vieta rezervuota. Įkelkite klipą, kad kampanija pradėtų rodytis.');
      } else {
        if (f.status) body.status = f.status;
        if (!body.creativeId) delete body.creativeId;
        await api('campaigns/' + init.id, { body });
        onSaved('Pakeitimai išsaugoti.');
      }
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function archive() {
    if (!(await ask('Archyvuoti kampaniją?\n\nJi nustos rodytis, o vieta atsilaisvins.', { ok: 'Archyvuoti' }))) return;
    setBusy(true);
    try { await api('campaigns/' + init.id + '/delete', { body: {} }); onSaved('Kampanija archyvuota.'); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function cancelOrder() {
    const portal = (state.creatives.find((c) => c.id === init.creativeId) || {}).portal;
    if (!(await ask('Atšaukti užsakymą?\n\nKampanija nustos rodytis' + (portal ? ', o kliento paskyroje bus rodoma „Atšaukta“.' : '.'), { ok: 'Atšaukti užsakymą', danger: true }))) return;
    setBusy(true);
    try { await api('campaigns/' + init.id + '/delete', { body: { cancel: true } }); onSaved('Užsakymas atšauktas.'); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const creatives = state.creatives.filter((c) => !c.disabled || c.id === init.creativeId);
  const ppw = Number(init.playsPerWeek) || Number((String(init.notes || '') + ' ' + String(init.name || '')).match(/(\d{3,5}) parod/)?.[1]) || 0;
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2 style={{ fontSize: 19 }}>{isNew ? 'Nauja kampanija' : init.client}</h2>
        {!isNew && <p className="t2" style={{ marginTop: -6 }}>{ppw ? 'Visas ekranas · ' + ppw.toLocaleString('lt-LT') + ' parodymų/sav.' : <>{(state.packages[init.package] || {}).label} · {init.slots && init.slots.length ? 'vieta ' + init.slots.map((s) => s + 1).join('+') + (init.parity !== 'all' ? (init.parity === 'even' ? ' (lyginiai ciklai)' : ' (nelyginiai ciklai)') : '') : 'visas ekranas'}</>}</p>}
        <div className="form">
          <label>Klientas<input value={f.client} onChange={set('client')} placeholder="pvz. Maxima" /></label>
          <label>Kampanijos pavadinimas<input value={f.name} onChange={set('name')} placeholder="neprivaloma" /></label>
          <label>Paketas
            <select value={f.package} onChange={set('package')} disabled={!isNew}>
              {ppw ? <option value={f.package}>Visas ekranas · {ppw.toLocaleString('lt-LT')} parodymų/sav.</option> : Object.entries(state.packages).map(([k, p]) => <option key={k} value={k}>{p.label}{p.price ? ` – ${p.price} €/${p.unit}` : ''}</option>)}
            </select>
          </label>
          <label>Klipas
            <select value={f.creativeId || ''} onChange={set('creativeId')}>
              <option value="">— dar nėra (tik rezervacija) —</option>
              {creatives.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.durationSec} s</option>)}
            </select>
          </label>
          <label>Pradžia<input type="date" value={f.start} onChange={set('start')} /></label>
          <label>Pabaiga<input type="date" value={end} min={f.start} onChange={set('end')} /></label>
          <label>Kaina be PVM, €<input type="number" value={f.priceEur} placeholder={String(suggested)} onChange={set('priceEur')} /></label>
          {!isNew ? (
            <label>Būsena
              <select value={f.status} onChange={set('status')}>
                {['active', 'reserved', 'paused', 'archived'].map((s) => <option key={s} value={s}>{STATUS_LT[s]}</option>)}
              </select>
            </label>
          ) : <label>Kontaktas<input value={f.contact} onChange={set('contact')} placeholder="vardas, tel., el. paštas" /></label>}
          {!isNew && <label className="full">Kontaktas<input value={f.contact} onChange={set('contact')} />{(() => { const pe = ((state.creatives.find((c) => c.id === init.creativeId) || {}).portal || {}).email; const m = pe || (String(f.contact).match(/[^\s,;]+@[^\s,;]+\.[^\s,;]+/) || [])[0]; return m ? <a href="#" onClick={(e) => { e.preventDefault(); openAccount(m); }} style={{ color: 'var(--acc)', fontSize: 13, fontWeight: 600, marginTop: 6, display: 'inline-block' }}>Atidaryti kliento paskyrą ↗</a> : null; })()}</label>}
          <label className="full">Pastabos<textarea rows={2} value={f.notes} onChange={set('notes')} /></label>
          <label className="check full"><input type="checkbox" checked={f.viaAgency} onChange={set('viaAgency')} />Užsakyta per agentūrą (taikomas {state.settings.agencyCommissionPct}% komisinis)</label>
          {isNew && (
            <div className="note full">
              {pk.note && <div className="mut" style={{ marginBottom: 4 }}>{pk.label}: {pk.note}. {days} d.{suggested ? ` · siūloma kaina ${eur(suggested)}` : ''}</div>}
              {!avail ? 'Tikrinama, ar laisva…' : avail.freeCount ? <span className="ok">Laisva. {f.slots ? (slotFree ? `Vieta ${f.slots[0] + 1} laisva.` : `Vieta ${f.slots[0] + 1} užimta – parinksime kitą.`) : `Laisvų vietų: ${avail.freeCount}.`}</span> : <span className="bad">Šiam laikotarpiui laisvų vietų nėra.</span>}
            </div>
          )}
        </div>
        {err && <div className="err">{err}</div>}
        <div className="actions">
          {!isNew && init.status !== 'archived' && <button className="btn danger" onClick={cancelOrder} disabled={busy}>Atšaukti užsakymą</button>}
          {!isNew && init.status !== 'archived' && <button className="btn" onClick={archive} disabled={busy} style={{ marginRight: 'auto' }}>Archyvuoti</button>}
          {(isNew || init.status === 'archived') && <span style={{ marginRight: 'auto' }} />}
          <button className="btn" onClick={onClose}>Uždaryti</button>
          <button className="btn pri" onClick={save} disabled={busy || !f.client || (isNew && avail && !avail.freeCount)}>{busy ? 'Saugoma…' : isNew ? (f.creativeId ? 'Užsakyti' : 'Rezervuoti') : 'Išsaugoti'}</button>
        </div>
      </div>
    </div>
  );
}
