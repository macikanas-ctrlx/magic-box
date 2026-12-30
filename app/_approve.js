import { Fragment, useState } from 'react';
import { api, ask } from './_ui';
import { polInfo } from './_political';

const POS = { visas: 'Visas ekranas', priekinis: 'Priekinis', soninis: 'Šoninis' };
const PAY = { paid: ['Apmokėta', '#52a878', 'rgba(82,168,120,.14)'], pending: ['Laukia apmokėjimo', '#E0974A', 'rgba(224,151,74,.14)'], awaiting_invoice: ['Laukia apmokėjimo', '#E0974A', 'rgba(224,151,74,.14)'], free: ['Nemokama', '#52a878', 'rgba(82,168,120,.14)'] };
const KIND = { political: ['Politinė reklama', '#8fb3e8', 'rgba(143,179,232,.12)'], municipality: ['Savivaldybė · nemokama', '#4fa8a0', 'rgba(79,168,160,.12)'] };
const hoursTxt = (h) => (Array.isArray(h) ? h.map((x) => (x && typeof x === 'object' ? (x.from || '') + '–' + (x.to || '') : String(x))).join(', ') : h && typeof h === 'object' ? (h.from || '') + '–' + (h.to || '') : String(h || ''));

export function pendingOf(state) {
  return (state.creatives || []).filter((c) => c.portal && c.disabled && !c.portal.rejected && !c.portal.cancelled);
}

function ltDate(iso) { if (!iso) return '—'; const p = String(iso).slice(0, 10).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }

// Ad preview with the screen's safe zones drawn on top (frame + corner line at 720 px).
function Preview({ c, zones }) {
  const w = (c.portal && c.portal.position) === 'priekinis' ? 1440 : (c.portal && c.portal.position) === 'soninis' ? 720 : 2160;
  return (
    <div style={{ position: 'relative', aspectRatio: `${w} / 720`, background: '#000', borderRadius: 8, overflow: 'hidden' }}>
      {c.kind === 'video'
        ? <video src={c.url} muted loop autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }} />
        : <img src={c.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }} />}
      {zones && <>
        {[{ top: 0, left: 0, right: 0, height: '3.333%' }, { bottom: 0, left: 0, right: 0, height: '3.333%' }, { top: 0, bottom: 0, left: 0, width: (24 / w * 100) + '%' }, { top: 0, bottom: 0, right: 0, width: (24 / w * 100) + '%' }].map((st, i) => <div key={i} style={{ position: 'absolute', background: 'rgba(255,255,255,.35)', pointerEvents: 'none', ...st }} />)}
        {w === 2160 && <div style={{ position: 'absolute', top: 0, bottom: 0, left: 'calc(33.333% - 1px)', width: 2, background: 'rgba(20,20,24,.6)', pointerEvents: 'none' }} />}
      </>}
    </div>
  );
}

export function Approvals({ state, reload, say }) {
  const [busy, setBusy] = useState('');
  const [zones, setZones] = useState(true);
  const [menu, setMenu] = useState('');
  const list = pendingOf(state).sort((a, b) => String(a.portal.start || '').localeCompare(String(b.portal.start || '')));

  async function approve(c) {
    setBusy(c.id);
    try { await api('creatives/' + c.id, { body: { disabled: false } }); say('Patvirtinta – klientui išsiųstas laiškas.'); await reload(); }
    catch (e) { say(e.message); }
    setBusy('');
  }
  async function reject(c) {
    const note = prompt('Ką klientas turi pataisyti? (bus išsiųsta klientui)');
    if (!note || !note.trim()) return;
    setBusy(c.id);
    try { await api('creatives/' + c.id, { body: { reject: true, rejectNote: note.trim() } }); say('Grąžinta taisyti – klientui išsiųstas laiškas.'); await reload(); }
    catch (e) { say(e.message); }
    setBusy('');
  }

  async function cancel(c) {
    const paid = c.portal && c.portal.payment && c.portal.payment.status === 'paid';
    if (!(await ask('Atšaukti užsakymą „' + (c.client || '') + '“?\n\nJis dings iš sąrašo, klientui laiškas nesiunčiamas.' + (paid ? ' Užsakymas apmokėtas – pinigus grąžinkite per Stripe.' : ''), { ok: 'Atšaukti užsakymą', danger: true }))) return;
    setBusy(c.id);
    try { await api('creatives/' + c.id, { body: { cancel: true } }); say('Užsakymas atšauktas.'); await reload(); }
    catch (e) { say(e.message); }
    setBusy('');
  }
  async function remove(c) {
    if (!(await ask('Ištrinti „' + (c.client || '') + '“ visam laikui?\n\nFailas ir užsakymas dings iš sistemos.', { ok: 'Ištrinti', danger: true }))) return;
    setBusy(c.id);
    try { await api('creatives/' + c.id + '/delete', { body: {} }); say('Ištrinta.'); await reload(); }
    catch (e) { say(e.message); }
    setBusy('');
  }
  return (
    <>
      <h1>Tvirtinimas</h1>
      <p className="sub">Klientų įkeltos reklamos, laukiančios patvirtinimo. Patvirtinus reklama įtraukiama į grafiką, o klientas gauna laišką.</p>
      {!list.length ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Viskas patvirtinta</div>
          <div className="t2" style={{ marginTop: 4 }}>Naujų reklamų tvirtinti nėra.</div>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
            <button className={'pill' + (zones ? ' on' : '')} onClick={() => setZones(!zones)}>Saugios zonos</button>
          </div>
          <div className="grid" style={{ gap: 14 }}>
            {list.map((c) => {
              const p = c.portal || {}, pay = p.payment || {};
              const [pl, pc, pb] = PAY[pay.status || (p.kind === 'municipality' ? 'free' : '')] || [pay.status || '—', '#6b7280', '#f3f4f6'];
              const sizeOk = !c.width || (c.width === (p.position === 'priekinis' ? 1440 : p.position === 'soninis' ? 720 : 2160) && c.height === 720);
              return (
                <div className="card" key={c.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.7fr) minmax(240px,1fr)', gap: 18, alignItems: 'start' }}>
                  <div style={{ minWidth: 0 }}><Preview c={c} zones={zones} /></div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', position: 'relative' }}>
                      <div className="t1" style={{ fontSize: 16 }}>{c.client || '—'}</div>
                      <span style={{ background: pb, color: pc, fontWeight: 600, fontSize: 12, padding: '3px 10px', borderRadius: 999 }}>{pl}</span>
                      {KIND[p.kind] && <span style={{ background: KIND[p.kind][2], color: KIND[p.kind][1], fontWeight: 600, fontSize: 12, padding: '3px 10px', borderRadius: 999 }}>{KIND[p.kind][0]}</span>}
                      <button aria-label="Daugiau" onClick={() => setMenu(menu === c.id ? '' : c.id)} style={{ marginLeft: 'auto', width: 30, height: 30, borderRadius: 8, border: '1px solid var(--line2)', background: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>⋯</button>
                      {menu === c.id && (
                        <div style={{ position: 'absolute', right: 0, top: 36, zIndex: 5, minWidth: 190, background: 'var(--panel2)', border: '1px solid var(--line2)', borderRadius: 10, padding: 6, boxShadow: '0 8px 24px rgba(0,0,0,.4)' }}>
                          <button className="mitem" onClick={() => { setMenu(''); cancel(c); }}>Atšaukti užsakymą</button>
                          <button className="mitem" style={{ color: 'var(--bad)' }} onClick={() => { setMenu(''); remove(c); }}>Ištrinti</button>
                        </div>
                      )}
                    </div>
                    <div className="t2" style={{ marginTop: 2 }}>{p.email}{p.phone ? ' · ' + p.phone : ''}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px', marginTop: 14, fontSize: 13 }}>
                      <span className="t2">Vieta</span><span>{POS[p.position] || p.position}</span>
                      {p.kind === 'political' ? (
                        <>
                          <span className="t2">Paketai</span><span>{(p.packs || 1) + ' × ' + (p.packPlays || 300) + ' = ' + (Number(p.playsPerWeek) || (p.packs || 1) * (p.packPlays || 300)).toLocaleString('lt-LT') + ' parodymų / sav.'}</span>
                          {polInfo(p.political).filter(([k]) => k === 'Užsakovas' || k === 'Mokėtojas' || k === 'Finansavimo šaltinis').map(([k, v]) => <Fragment key={k}><span className="t2">{k}</span><span style={{ overflowWrap: 'anywhere' }}>{v || '—'}</span></Fragment>)}
                        </>
                      ) : p.kind === 'municipality' ? (
                        <>
                          {p.title ? <><span className="t2">Pavadinimas</span><span style={{ overflowWrap: 'anywhere' }}>{p.title}</span></> : null}
                          <span className="t2">Parodymai</span><span>{(Number(p.playsPerWeek) || 0).toLocaleString('lt-LT')} / sav.</span>
                          {p.hours && hoursTxt(p.hours) ? <><span className="t2">Valandos</span><span>{hoursTxt(p.hours)}</span></> : null}
                        </>
                      ) : (
                        <><span className="t2">Paketas</span><span>{p.tier ? p.tier + ' parodymų / sav.' : '—'}</span></>
                      )}
                      <span className="t2">Datos</span><span>{ltDate(p.start)} – {ltDate(p.end)}</span>
                      <span className="t2">Failas</span><span>{c.kind === 'video' ? 'Video' : 'Paveikslėlis'}{c.width ? ` · ${c.width}×${c.height}` : ''}{c.kind === 'video' ? ` · ${c.durationSec} s` : ''}{!sizeOk && <b style={{ color: 'var(--bad)' }}> · netinkamas dydis</b>}</span>
                      {p.notes ? <><span className="t2">Pastabos</span><span>{p.notes}</span></> : null}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
                      <button className="btn pri" disabled={busy === c.id} onClick={() => approve(c)} style={{ flex: 1 }}>Patvirtinti</button>
                      <button className="btn" disabled={busy === c.id} onClick={() => reject(c)} style={{ flex: 1 }}>Grąžinti taisyti</button>
                    </div>
                    <a className="t2" href={c.url} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: 10 }}>Atidaryti failą ↗</a>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
