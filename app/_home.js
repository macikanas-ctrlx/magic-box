import { useEffect, useRef, useState } from 'react';
import { STATUS_LT, api, color, eur, fmtDate, addDays, ago } from './_ui';

/* Vienas grojimo taškas – iš to, ką grotuvas praneša (nowPlaying.at).
Juo remiasi peržiūra, indikatorius ir juosta, todėl visi trys sutampa. */
function playhead(rows, total, np, live) {
if (!rows.length || !np) return { idx: -1, pos: 0, seek: 0 };
const a = rows.findIndex((r) => r.creative === np.creative);
if (a < 0) return { idx: -1, pos: 0, seek: 0 };
const start = np.at ? new Date(np.at).getTime() : Date.now();
let pos = live ? (((rows[a].at + (Date.now() - start) / 1000) % total) + total) % total : rows[a].at;
let idx = rows.findIndex((r) => pos >= r.at && pos < r.at + r.seconds);
if (idx < 0) idx = a;
return { idx, pos, seek: pos - rows[idx].at };
}

/* ---------------- Home ---------------- */
export function Home({ state, openCamp }) {
const [st, setSt] = useState(null);
const [today, setToday] = useState(null);
const [urls, setUrls] = useState(null);
useEffect(() => {
api('status').then(setSt).catch(() => {});
api('report?from=' + addDays(state.today, -29) + '&to=' + state.today).then(setToday).catch(() => {});
api('player-url').then(setUrls).catch(() => {});
const t = setInterval(() => api('status').then(setSt).catch(() => {}), 30000);
return () => clearInterval(t);
}, [state.today]);
const camps = state.campaigns.filter((c) => c.status !== 'archived');
const revenue = camps.filter((c) => c.end >= state.today && c.start <= addDays(state.today, 30)).reduce((a, c) => a + (c.priceEur || 0), 0);
const loop = st && st.currentLoop ? st.currentLoop : [];
const total = loop.reduce((a, i) => a + i.seconds, 0) || 1;
let _acc = 0;
const rows = loop.map((i) => { const r = { ...i, at: _acc }; _acc += i.seconds; return r; });
const crByName = Object.fromEntries(state.creatives.map((c) => [c.name, c]));
const live = !!(st && st.player && st.player.online);
const np = st && st.player ? st.player.nowPlaying : null;
return (
<>
<h1>Apžvalga</h1>
<p className="sub">{state.settings.screenName} · {state.settings.address} · {st ? st.now : ''}</p>
<div className="grid g4">
<div className="card kpi">
<div className="l">Grotuvas</div>
<div className="v" style={{ fontSize: 22 }}>{st ? (st.player.online ? <span className="ok"><span className="dot" style={{ background: 'var(--ok)' }} />Veikia</span> : <span className="bad"><span className="dot" style={{ background: 'var(--bad)' }} />Neprisijungęs</span>) : '…'}</div>
<div className="s">Paskutinis ryšys: {st ? ago(st.player.lastSeenMinutesAgo) : '…'}</div>
</div>
<div className="card kpi">
<div className="l">Šios savaitės užimtumas <span className="dim" style={{ fontWeight: 400 }}>· bendras</span></div>
<div className="v">{st ? Math.min(100, st.thisWeek.fillPct + (st.thisWeek.freeFillPct || 0)) : '–'}%</div>
<div className="bar" style={{ marginTop: 10, display: 'flex', gap: 2, background: 'var(--line)' }}><i style={{ width: (st ? st.thisWeek.fillPct : 0) + '%', borderRadius: 3 }} /><i style={{ width: (st ? st.thisWeek.freeFillPct || 0 : 0) + '%', background: '#8a7f70', borderRadius: 3 }} /></div>
{st && <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', rowGap: 4, marginTop: 10, fontSize: 13 }}>
<span className="s" style={{ margin: 0 }}><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: 'var(--accent)', marginRight: 7 }} />Parduodama reklama</span><b className="num">{st.thisWeek.fillPct}%</b>
<span className="s" style={{ margin: 0 }}><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: '#8a7f70', marginRight: 7 }} />Nemokama reklama</span><b className="num">{st.thisWeek.freeFillPct || 0}%</b>
<span className="s" style={{ margin: 0 }}><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: 'var(--line)', marginRight: 7 }} />Laisva mokamoms · ~{(st.thisWeek.freePlaysWeek || 0).toLocaleString('lt-LT')} parod./sav.</span><b className="num">{100 - st.thisWeek.fillPct}%</b>
</div>}
</div>
<div className="card kpi">
<div className="l">Parodymai <span className="dim" style={{ fontWeight: 400 }}>· šiandien</span></div>
<div className="v">{today ? (today.days[today.days.length - 1]?.plays || 0).toLocaleString('lt-LT') : '–'}</div>
{today && (() => {
const sm = Math.max(1, ...today.days.map((d) => d.plays));
return <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 28, margin: '8px 0 4px' }} title="Parodymai per 30 d.">
{today.days.map((d) => <div key={d.date} style={{ flex: 1, height: Math.max(2, (d.plays / sm) * 28), background: d === today.days[today.days.length - 1] ? '#4ade80' : 'var(--line2)', borderRadius: 2 }} />)}
</div>;
})()}
<div className="s">30 d. · iš viso {today ? today.totalPlays.toLocaleString('lt-LT') : '–'}</div>
</div>
<div className="card kpi">
<div className="l">Užsakymai (30 d.)</div>
<div className="v">{eur(revenue)}</div>
<div className="s">{camps.filter((c) => c.status === 'active').length} rodomos · {camps.filter((c) => c.status === 'reserved').length} rezervuotos</div>
</div>
</div>

<div className="card" style={{ marginTop: 14 }}>
<h2>Gyva peržiūra <span className="dim" style={{ fontWeight: 400 }}>· taip ekranas atrodo dabar</span></h2>
<PlayerPreview rows={rows} total={total} nowPlaying={np} live={live} crByName={crByName} />
</div>

<div className="grid g2" style={{ marginTop: 14 }}>
<div className="card">
<h2>Ką ekranas rodo dabar <span className="dim" style={{ fontWeight: 400 }}>· vienas ciklas</span></h2>
{!st ? <p className="mut">Kraunama…</p> : !st.screenOpenNow ? <p className="mut">Ekranas dabar išjungtas (rodo {String(state.settings.openHour).padStart(2, '0')}:00–{String(state.settings.closeHour).padStart(2, '0')}:00).</p> : rows.length === 0 ? <p className="mut">Ciklas tuščias – nėra nei kampanijų, nei vidinio turinio. Įkelkite klipą skiltyje „Klipai“.</p> : <LoopList rows={rows} total={total} campaigns={state.campaigns} crByName={crByName} openCamp={openCamp} playerOnline={live} nowPlaying={np} />}
</div>
<div className="grid" style={{ alignContent: 'start' }}>
<div className="card">
<h2>Reikia dėmesio</h2>
{st && !st.endingWithin7Days.length && !st.reservedWithoutClip.length && st.player.online && <p className="mut">Viskas tvarkoje.</p>}
{st && !st.player.online && <p className="bad" style={{ margin: '0 0 8px' }}>Grotuvas neatsiliepia. Patikrinkite, ar ekrano programoje įdėta grotuvo nuoroda.</p>}            {st && st.reservedWithoutClip.map((c) => <p key={c.id} style={{ margin: '0 0 8px' }}><span className="warn">Trūksta klipo:</span> {c.client} (nuo {c.start})</p>)}
{st && st.endingWithin7Days.map((c) => <p key={c.id} style={{ margin: '0 0 8px' }}><span className="acc">Baigiasi {c.end}:</span> {c.client} – laikas pasiūlyti pratęsimą</p>)}
</div>
</div>
</div>
</>
);
}

function LoopList({ rows, total, campaigns, crByName, openCamp, playerOnline, nowPlaying }) {
const fill = useRef(null);
const [activeIdx, setActiveIdx] = useState(-1);
useEffect(() => {
let raf;
const tick = () => {
const ph = playhead(rows, total, nowPlaying, playerOnline);
if (fill.current) fill.current.style.width = (ph.pos / (total || 1)) * 100 + '%';
setActiveIdx((p) => (p === ph.idx ? p : ph.idx));
raf = requestAnimationFrame(tick);
};
raf = requestAnimationFrame(tick);
return () => cancelAnimationFrame(raf);
}, [total, rows, nowPlaying, playerOnline]);
return (
<>
<div style={{ position: 'relative', height: 10, borderRadius: 6, overflow: 'hidden', marginBottom: 14, background: 'var(--line2)' }}>
<div style={{ position: 'absolute', inset: 0, display: 'flex', gap: 2, opacity: 0.22 }}>
{rows.map((i, k) => {
const c = campaigns.find((x) => x.id === i.campaignId);
return <div key={k} title={i.creative} style={{ flex: i.seconds / total, background: c ? color(c.client) : 'var(--line2)' }} />;
})}
</div>
<div ref={fill} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '0%', background: 'linear-gradient(90deg,#4ade80,#86efac)', boxShadow: '0 0 10px rgba(134,239,172,.45)', borderRadius: 6, pointerEvents: 'none' }} />
</div>
<div className="mut" style={{ fontSize: 11, margin: '-6px 0 12px' }}>Grotuvo laikas {playerOnline ? '· tiesiogiai' : '· pagal laikrodį (grotuvas neprisijungęs)'}</div>
<div className="list">
{rows.map((i, k) => {
const c = campaigns.find((x) => x.id === i.campaignId);
const cr = crByName[i.creative];
const on = k === activeIdx;
return (
<div className={'row' + (c ? ' click' : '')} key={k} style={{ gridTemplateColumns: '16px 46px 150px 1fr 60px' }} onClick={() => c && openCamp(c)}>
<div style={{ display: 'grid', placeItems: 'center' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: on ? '#4ade80' : 'var(--line2)', boxShadow: on ? '0 0 8px 1px rgba(74,222,128,.85)' : 'none', transition: 'background .2s, box-shadow .2s' }} /></div>
<div className="rank">{Math.floor(i.at / 60)}:{String(i.at % 60).padStart(2, '0')}</div>
<div className="thumb" style={{ width: 150 }}>{cr && cr.kind === 'video' ? <video src={cr.url + '#t=2'} muted preload="metadata" onMouseOver={(e) => e.target.play()} onMouseOut={(e) => e.target.pause()} /> : cr && cr.kind === 'image' ? <img src={cr.url} alt="" /> : <span>web</span>}</div>
<div><div className="t1">{c ? c.client : 'Vidinis turinys'}</div><div className="t2">{i.creative}</div></div>
<div className="num">{i.seconds} s</div>
</div>
);
})}
</div>
</>
);
}

function PlayerPreview({ rows, total, nowPlaying, live, crByName }) {
const vref = useRef(null);
const [idx, setIdx] = useState(-1);
const idxRef = useRef(-1);
useEffect(() => {
let raf;
const tick = () => {
const ph = playhead(rows, total, nowPlaying, live);
if (ph.idx !== idxRef.current) { idxRef.current = ph.idx; setIdx(ph.idx); }
raf = requestAnimationFrame(tick);
};
raf = requestAnimationFrame(tick);
return () => cancelAnimationFrame(raf);
}, [rows, total, nowPlaying, live]);
const cur = idx >= 0 ? rows[idx] : null;
const cr = cur ? crByName[cur.creative] : null;
useEffect(() => {
const v = vref.current;
if (!v || !cr || cr.kind !== 'video') return;
const seek = () => { const ph = playhead(rows, total, nowPlaying, live); try { v.currentTime = Math.max(0, ph.seek || 0); } catch (e) {} if (live) v.play().catch(() => {}); };
if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, { once: true });
}, [idx]);
return (
<div className="preview" style={{ width: '100%', aspectRatio: '3 / 1', overflow: 'hidden', borderRadius: 8, background: '#000' }}>
{cr && cr.kind === 'video' ? <video key={idx} ref={vref} src={cr.url} muted playsInline autoPlay={live} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
: cr && cr.kind === 'image' ? <img src={cr.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
: <div className="mut" style={{ display: 'grid', placeItems: 'center', height: '100%' }}>{cr ? 'web turinys' : '—'}</div>}
</div>
);
}

/* ---------------- Calendar ---------------- */
// Slot view of the dynamic policy: paid ads take the 10 s slots they need per 2-min cycle on average.
export function Calendar({ state, openCamp }) {
const monday = addDays(state.today, 1 - ((new Date(state.today + 'T12:00:00Z').getUTCDay() + 6) % 7 + 1));
const [start, setStart] = useState(monday);
const [weeks, setWeeks] = useState(null);
useEffect(() => { api('occupancy?weeks=8&start=' + start).then((r) => setWeeks(r.weeks)).catch(() => {}); }, [start, state.version]);
const byId = Object.fromEntries(state.campaigns.map((c) => [c.id, c]));
const n = 12; // 2-min cycle shown as 12 × 10 s
// Each week: paid ads stacked by priority, each takes the 10 s slots it needs on average per cycle.
const cols = (weeks || []).map((w) => {
  const blocks = []; let used = 0;
  (w.paid || []).forEach((p) => {
    const k = Math.max(1, Math.round((p.secPerLoop || 10) / 10));
    const take = Math.min(k, n - used); if (take <= 0) return;
    blocks.push({ p, from: used, k: take }); used += take;
  });
  // free / internal content fills the remaining slots, coloured like the rest
  const free = w.free || []; let shown = 0;
  for (const f of free) {
    const k = Math.max(1, Math.round((f.clipSec || 10) / 10));
    if (used + k > n) break;
    blocks.push({ p: f, from: used, k, free: true }); used += k; shown++;
  }
  return { w, blocks, used: used, paidUsed: blocks.filter((b) => !b.free).reduce((a, b) => a + b.k, 0), hidden: free.length - shown };
});
const every = (p) => { const r = (p.secPerLoop || 0) / 10; if (r >= 0.95) return 'kas ciklą'; return 'kas ' + Math.round(1 / Math.max(0.05, r)) + '-ą ciklą'; };
return (
<>
<h1>Kalendorius</h1>
<p className="sub">2 min. ciklas = 12 vietų po 10 s. Mokamos reklamos užima tiek vietų, kiek reikia jų parodymams. Nemokamos užpildo likusias vietas ir jas užleidžia, kai ateina mokamos. Spauskite laisvą langelį, kad užsakytumėte.</p>
<div className="filters">
<button className="pill" onClick={() => setStart(addDays(start, -28))}>← 4 sav.</button>
<button className="pill" onClick={() => setStart(monday)}>Ši savaitė</button>
<button className="pill" onClick={() => setStart(addDays(start, 28))}>4 sav. →</button>
</div>
<div className="card cal">
{!weeks ? <p className="mut">Kraunama…</p> : (
<table>
<thead>
<tr><th />{cols.map(({ w, paidUsed, used }) => <th key={w.start}>{fmtDate(w.start)} – {fmtDate(w.end)}<div className="fill">{w.takeovers.length ? 'Visas ekranas' : <><span style={{ color: 'var(--accent)', display: 'block' }}>Parduota {Math.round(paidUsed / n * 100)}%</span><span style={{ display: 'block' }}>Nemokama {Math.round((used - paidUsed) / n * 100)}%</span></>}</div></th>)}</tr>
</thead>
<tbody>
<tr>
<th className="slotlbl">Visas</th>
{cols.map(({ w }) => (
<td key={w.start} className={w.takeovers.length ? 'full' : ''} onClick={() => w.takeovers.length ? openCamp(byId[w.takeovers[0].id]) : openCamp({ isNew: true, package: 'renginys', start: w.start })}>
<div className="cell">{w.takeovers.map((t) => <div key={t.id} style={{ background: color(t.client) }}><span style={{ fontWeight: 700, display: 'block', lineHeight: 1.15 }}>{byId[t.id]?.name || t.client}</span><span style={{ display: 'block', fontSize: 11, fontWeight: 500, opacity: 0.7, lineHeight: 1.15 }}>{t.client} · {fmtDate(t.start)}</span></div>)}</div>
</td>
))}
</tr>
{Array.from({ length: n }, (_, slot) => (
<tr key={slot}>
<th className="slotlbl">{slot + 1}</th>
{cols.map(({ w, blocks, hidden }) => {
  const b = blocks.find((x) => slot >= x.from && slot < x.from + x.k);
  if (b && slot !== b.from) return null;
  if (b) {
    const c = byId[b.p.id];
    return (
      <td key={w.start} rowSpan={b.k} className="full" onClick={() => openCamp(c)}>
        <div className="cell" style={b.k > 1 ? { height: '100%' } : undefined}>
          <div className={b.p.status === 'reserved' ? 'res' : ''} style={{ background: color(b.p.client), opacity: b.p.status === 'paused' ? 0.45 : 1, height: b.k > 1 ? '100%' : undefined }} title={b.p.client}>
            <span style={{ fontWeight: 700, display: 'block', lineHeight: 1.15 }}>{c?.name || b.p.client}</span>
            <span style={{ display: 'block', fontSize: 11, fontWeight: 500, opacity: 0.7, lineHeight: 1.15 }}>{b.free ? b.p.client : b.p.client + ' · ' + (b.p.playsPerWeek || 0).toLocaleString('lt-LT') + '/sav. · ' + every(b.p)}</span>
            {b.k > 1 ? <span style={{ display: 'block', fontSize: 11, fontWeight: 500, opacity: 0.7, lineHeight: 1.15 }}>{b.k} slotai · {b.k * 10} s</span> : null}
            {b.free && hidden > 0 && b === blocks[blocks.length - 1] ? <span style={{ display: 'block', fontSize: 11, fontWeight: 500, opacity: 0.7, lineHeight: 1.15 }}>+{hidden} kitos paeiliui</span> : null}
          </div>
        </div>
      </td>
    );
  }
  return <td key={w.start} onClick={() => openCamp({ isNew: true, start: w.start })}><div className="cell" /></td>;
})}
</tr>
))}

</tbody>
</table>
)}
</div>
<p className="t2" style={{ marginTop: 10 }}>Kai nemokamų daugiau nei laisvų vietų, jos rodomos paeiliui – kuo daugiau mokamų, tuo rečiau. Dryžuoti langeliai – rezervacijos be klipo.</p>
</>
);
}
