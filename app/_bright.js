import { useEffect, useState } from 'react';
import { api } from './_ui';
import { WIcon, I } from './_wicons';

// Ryškumas: weather panel for Alytus + automatic LED brightness from outdoor light.
const hm = (iso) => (iso ? String(iso).slice(11, 16) : '–');
const hrs = (sec) => (sec == null ? '–' : Math.floor(sec / 3600) + ' h ' + Math.round((sec % 3600) / 60) + ' min');
const n1 = (v) => (v == null ? '–' : String(Math.round(v * 10) / 10).replace('.', ','));
const WMO = { 0: 'Giedra', 1: 'Daugiausia giedra', 2: 'Mažai debesuota', 3: 'Debesuota', 45: 'Rūkas', 48: 'Rūkas', 51: 'Dulksna', 53: 'Dulksna', 55: 'Dulksna', 61: 'Lietus', 63: 'Lietus', 65: 'Smarkus lietus', 66: 'Lijundra', 67: 'Lijundra', 71: 'Sniegas', 73: 'Sniegas', 75: 'Smarkus sniegas', 77: 'Sniego kruopos', 80: 'Liūtys', 81: 'Liūtys', 82: 'Smarkios liūtys', 85: 'Snygis', 86: 'Snygis', 95: 'Perkūnija', 96: 'Perkūnija', 99: 'Perkūnija' };

function Slider({ label, hint, value, onChange }) {
  return (
    <label style={{ display: 'block' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{label}</span><b className="num">{value}%</b></div>
      <input type="range" min="5" max="100" step="5" value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)', marginTop: 6 }} />
      {hint && <div className="t2" style={{ fontSize: 12 }}>{hint}</div>}
    </label>
  );
}


function Gauge({ pct, cfg }) {
  const R = 90, cx = 110, cy = 105, a = (p) => Math.PI * (1 - p / 100);
  const pt = (p, r = R) => [cx + r * Math.cos(a(p)), cy - r * Math.sin(a(p))];
  const arc = (p0, p1, r = R) => { const [x0, y0] = pt(p0, r), [x1, y1] = pt(p1, r); return `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`; };
  const [nx, ny] = pt(pct, R - 22);
  const marks = [[cfg.nightPct, 'Naktis'], [cfg.minPct, 'Prieblanda'], [cfg.maxPct, 'Saulė']];
  return (
    <svg viewBox="0 0 220 130" style={{ width: '100%', maxWidth: 300 }}>
      <path d={arc(0, 100)} stroke="var(--line)" strokeWidth="14" fill="none" strokeLinecap="round" />
      <path d={arc(0, Math.max(0.5, pct))} stroke="var(--accent)" strokeWidth="14" fill="none" strokeLinecap="round" style={{ transition: 'all .8s' }} />
      {marks.map(([p, l]) => { const [x, y] = pt(p, R + 12); return <circle key={l} cx={x} cy={y} r="2.5" fill="var(--muted)"><title>{l} {p}%</title></circle>; })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--text)" strokeWidth="3" strokeLinecap="round" style={{ transition: 'all .8s' }} />
      <circle cx={cx} cy={cy} r="6" fill="var(--text)" />
      <text x="20" y="126" fontSize="10" fill="var(--muted)">0%</text><text x="186" y="126" fontSize="10" fill="var(--muted)">100%</text>
    </svg>
  );
}

function History() {
  const [hours, setHours] = useState(24);
  const [pts, setPts] = useState(null);
  useEffect(() => { let on = true; const go = () => api('brightness-history?hours=' + hours).then((r) => on && setPts(r.points || [])).catch(() => on && setPts([])); go(); const t = setInterval(go, 5 * 60 * 1000); return () => { on = false; clearInterval(t); }; }, [hours]);
  const lt = (iso) => new Date(iso).toLocaleString('sv-SE', { timeZone: 'Europe/Vilnius' });
  const W = 900, Hh = 160, P = 28;
  const t0 = Date.now() - hours * 3600000, t1 = Date.now();
  const X = (t) => P + ((Date.parse(t) - t0) / (t1 - t0)) * (W - 2 * P);
  const Y = (p) => Hh - 18 - (p / 100) * (Hh - 34);
  const temps = (pts || []).map((p) => p.temp).filter((v) => v != null);
  const tmin = Math.min(...temps, 0), tmax = Math.max(...temps, 1);
  const YT = (v) => Hh - 18 - ((v - tmin) / Math.max(1, tmax - tmin)) * (Hh - 34);
  const line = (pts || []).map((p, i) => (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.pct).toFixed(1)).join(' ');
  const tline = (pts || []).filter((p) => p.temp != null).map((p, i) => (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + YT(p.temp).toFixed(1)).join(' ');
  // hourly rows (last point of each hour), newest first
  const byH = {}; (pts || []).forEach((p) => { byH[lt(p.t).slice(0, 13)] = p; });
  const rows = Object.entries(byH).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const ticks = []; for (let k = 0; k <= hours; k += hours > 24 ? 12 : 3) ticks.push(t1 - (hours - k) * 3600000);
  return (
    <div className="card" style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div className="t1">Ryškumo istorija</div>
        <div className="filters" style={{ margin: 0 }}>{[[12, '12 val.'], [24, '24 val.'], [72, '3 d.']].map(([h, l]) => <button key={h} className={'pill' + (hours === h ? ' on' : '')} onClick={() => setHours(h)}>{l}</button>)}</div>
      </div>
      {!pts ? <p className="mut">Kraunama…</p> : !pts.length ? <p className="t2" style={{ marginTop: 10 }}>Istorija pradės kauptis dabar – sistema įrašo tašką kas 10 minučių.</p> : (
        <>
          <div style={{ display: 'flex', gap: 14, marginTop: 8, fontSize: 12 }} className="t2"><span><i style={{ display: 'inline-block', width: 10, height: 3, background: 'var(--accent)', marginRight: 6, verticalAlign: 'middle' }} />Ryškumas</span><span><i style={{ display: 'inline-block', width: 10, height: 3, background: '#8a7f70', marginRight: 6, verticalAlign: 'middle' }} />Temperatūra</span></div>
          <div style={{ position: 'relative', marginTop: 6, paddingBottom: 18 }}>
            <svg viewBox={`0 0 ${W} ${Hh}`} style={{ width: '100%', height: 180, display: 'block' }} preserveAspectRatio="none">
              {[0, 50, 100].map((p) => <line key={p} x1={P} x2={W - P} y1={Y(p)} y2={Y(p)} stroke="var(--line)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
              {line && <path d={line + ` L${X(pts[pts.length - 1].t)} ${Y(0)} L${X(pts[0].t)} ${Y(0)} Z`} fill="rgba(232,89,43,.14)" />}
              {line && <path d={line} stroke="var(--accent)" strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke" />}
              {tline && <path d={tline} stroke="#8a7f70" strokeWidth="1.8" fill="none" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
            </svg>
            {[0, 50, 100].map((p) => <span key={p} style={{ position: 'absolute', left: 0, top: (Y(p) / Hh) * 180 - 7, fontSize: 10, color: 'var(--muted)' }}>{p}%</span>)}
            {ticks.map((t) => <span key={t} style={{ position: 'absolute', left: (X(new Date(t).toISOString()) / W) * 100 + '%', bottom: 0, transform: 'translateX(-50%)', fontSize: 10, color: 'var(--muted)', whiteSpace: 'nowrap' }}>{lt(new Date(t).toISOString()).slice(11, 16)}</span>)}
          </div>
          <div className="list" style={{ marginTop: 10, maxHeight: 360, overflowY: 'auto' }}>
            <div className="row" style={{ gridTemplateColumns: '90px 44px 1fr 1fr 1fr 1.6fr 1.2fr', fontWeight: 500 }}><div className="t2">Laikas</div><div /><div className="t2 num">Temp.</div><div className="t2 num">Debesys</div><div className="t2 num">Šviesa</div><div className="t2">Ryškumas</div><div className="t2">Būsena</div></div>
            {rows.map(([h, p]) => (
              <div key={h} className="row" style={{ gridTemplateColumns: '90px 44px 1fr 1fr 1fr 1.6fr 1.2fr', alignItems: 'center' }}>
                <div className="t1">{h.slice(5, 10).replace('-', '.')} {h.slice(11, 13)}:00</div>
                <WIcon code={p.code} day={!!p.isDay} size={28} />
                <div className="num">{p.temp == null ? '–' : n1(p.temp) + '°'}</div>
                <div className="num">{p.cloud == null ? '–' : p.cloud + '%'}</div>
                <div className="num">{(p.lux || 0).toLocaleString('lt-LT')} lx</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b className="num" style={{ minWidth: 38 }}>{p.pct}%</b><div className="bar" style={{ flex: 1 }}><i style={{ width: p.pct + '%' }} /></div></div>
                <div><span className={'chip ' + (p.applied ? 'paid' : 'plan')}>{p.applied ? 'Nustatyta ekrane' : 'Apskaičiuota'}</span></div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function Brightness({ say }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [cfg, setCfg] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = async () => { try { const r = await api('brightness'); setD(r); setCfg((c) => c || r.cfg); setErr(''); } catch (e) { setErr(e.message); } };
  useEffect(() => { load(); const t = setInterval(load, 60 * 1000); return () => clearInterval(t); }, []);
  const save = async () => { setBusy(true); try { const c = await api('brightness', { body: cfg }); setCfg(c); await load(); if (say) say('Ryškumo nustatymai išsaugoti.'); } catch (e) { setErr(e.message); } setBusy(false); };
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  const c = (d && d.current) || {}, dl = (d && d.daily) || {};
  const max = Math.max(1, ...((d && d.forecast) || []).map((f) => f.pct));
  return (
    <>
      <h1>Ryškumas</h1>
      <p className="sub">Orai prie ekrano ir automatinis LED ryškumas pagal lauko šviesą. Šviesesnis dieną, blankesnis vakare ir naktį – mažiau elektros, neakina vairuotojų.</p>
      {err && <p className="err">{err}</p>}
      {d && d.weatherError && <p className="t2" style={{ color: 'var(--warn)' }}>Orų duomenys laikinai nepasiekiami – ryškumas kol kas skaičiuojamas pagal saulės padėtį.</p>}
      {!d ? <p className="mut">Kraunama…</p> : (
        <>
          <div className="wx-hero card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <WIcon code={c.weather_code} day={!!c.is_day} size={92} />
              <div>
                <div className="t2">Alytus · dabar</div>
                <div style={{ font: '600 48px/1 var(--mono)', letterSpacing: -2 }}>{c.temperature_2m == null ? '–' : Math.round(c.temperature_2m)}°</div>
                <div style={{ fontSize: 15, marginTop: 4 }}>{WMO[c.weather_code] || '–'}</div>
                <div className="t2">Jaučiasi kaip {n1(c.apparent_temperature)}° · šiandien {n1(dl.temperature_2m_min && dl.temperature_2m_min[0])}° / {n1(dl.temperature_2m_max && dl.temperature_2m_max[0])}°</div>
              </div>
            </div>
            <div className="wx-tiles">
              <div className="wx-t">{I.cloud}<div><div className="t2">Debesuotumas</div><b>{c.cloud_cover ?? '–'}%</b></div></div>
              <div className="wx-t">{I.rain}<div><div className="t2">Krituliai</div><b>{n1(c.precipitation)} mm</b><div className="t2" style={{ fontSize: 11 }}>šiandien {n1(dl.precipitation_sum && dl.precipitation_sum[0])} mm · tikimybė {dl.precipitation_probability_max ? dl.precipitation_probability_max[0] : '–'}%</div></div></div>
              <div className="wx-t">{I.sun}<div><div className="t2">Saulėtumas</div><b>{Math.round(c.shortwave_radiation || 0)} W/m²</b><div className="t2" style={{ fontSize: 11 }}>saulėta {hrs(dl.sunshine_duration && dl.sunshine_duration[0])}</div></div></div>
              <div className="wx-t">{I.wind}<div><div className="t2">Vėjas</div><b>{c.wind_speed_10m == null ? '–' : Math.round(c.wind_speed_10m / 3.6 * 10) / 10 + ' m/s'}</b></div></div>
              <div className="wx-t">{I.hum}<div><div className="t2">Drėgmė</div><b>{c.relative_humidity_2m ?? '–'}%</b></div></div>
              <div className="wx-t">{I.rise}<div><div className="t2">Saulė</div><b>{hm(dl.sunrise && dl.sunrise[0])} – {hm(dl.sunset && dl.sunset[0])}</b></div></div>
            </div>
          </div>

          <div className="card" style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <div className="t1">Kas valandą</div>
              <div className="t2" style={{ fontSize: 12 }}>Ekranas veikia {String(d.openHour).padStart(2, '0')}–{String(d.closeHour === 24 ? 24 : d.closeHour).padStart(2, '0')}</div>
            </div>
            <div className="wx-hours">
              {d.forecast.map((f) => (
                <div key={f.time} className="wx-h" style={{ opacity: f.open ? 1 : 0.4 }}>
                  <div className="t2">{hm(f.time).slice(0, 2)}</div>
                  <WIcon code={f.code} day={f.isDay} size={34} />
                  <b>{f.temp == null ? '–' : Math.round(f.temp) + '°'}</b>
                  <div style={{ fontSize: 11, color: '#6f9ac2', minHeight: 14 }}>{f.precipProb ? f.precipProb + '%' : ''}</div>
                  <div className="wx-pct" title={f.open ? 'Ryškumas ' + f.pct + '%' : 'Ekranas išjungtas'}><i style={{ height: (f.open ? f.pct : 0) + '%' }} /></div>
                  <div style={{ fontSize: 11 }} className="t2">{f.open ? f.pct + '%' : 'Išj.'}</div>
                </div>
              ))}
            </div>
            <div className="t2" style={{ marginTop: 8 }}>Mėlyni skaičiai – kritulių tikimybė. Oranžiniai stulpeliai apačioje – koks bus ekrano ryškumas. Blankios valandos – ekranas tuo metu išjungtas.</div>
          </div>

          {dl.time && dl.time[1] && (
            <div className="card" style={{ marginTop: 14, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
              {dl.time.slice(0, 2).map((t, i) => (
                <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <WIcon code={dl.weather_code && dl.weather_code[i]} size={44} />
                  <div><div className="t1">{i === 0 ? 'Šiandien' : 'Rytoj'}</div><div className="t2">{n1(dl.temperature_2m_min[i])}° / {n1(dl.temperature_2m_max[i])}° · krituliai {n1(dl.precipitation_sum[i])} mm · saulėta {hrs(dl.sunshine_duration[i])}</div></div>
                </div>
              ))}
            </div>
          )}

          <div className="grid g2" style={{ marginTop: 14 }}>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 220px', maxWidth: 300 }}><Gauge pct={d.target} cfg={d.cfg} /></div>
              <div style={{ flex: '1 1 160px' }}>
                <div className="t2">Ryškumas dabar · {d.cfg.mode === 'manual' ? 'rankinis' : 'automatinis'}</div>
                <div style={{ font: '600 44px/1 var(--mono)', color: 'var(--accent)', letterSpacing: -1, marginTop: 4 }}>{d.target}%</div>
                {!d.curOpen && <div className="t2" style={{ marginTop: 6, color: 'var(--warn)' }}>Ekranas dabar išjungtas – laikomas nakties lygis</div>}
                <div className="t2" style={{ marginTop: 6 }}>Lauko šviesa ~{d.lux.toLocaleString('lt-LT')} lx</div>
                <div className="t2">{d.source === 'station' ? 'Martyno orų stotelė' : 'Pagal orų prognozę'} · atnaujinama kas minutę</div>
              </div>
            </div>
            <div className="card kpi">
              <div className="l">Elektros taupymas per parą</div>
              <div className="v">~{d.savingPct}%</div>
              <div className="s">Palyginti su ekranu, visą laiką šviečiančiu 100 %. LED sunaudoja elektros maždaug proporcingai ryškumui, tad tai apytikslis skaičius.</div>
            </div>
          </div>

          {cfg && (
            <div className="card" style={{ marginTop: 14 }}>
              <div className="t1">Valdymas</div>
              <div className="filters" style={{ marginTop: 10 }}>
                <button className={'pill' + (cfg.mode === 'auto' ? ' on' : '')} onClick={() => set('mode')('auto')}>Automatinis</button>
                <button className={'pill' + (cfg.mode === 'manual' ? ' on' : '')} onClick={() => set('mode')('manual')}>Rankinis</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 18, marginTop: 8 }}>
                {cfg.mode === 'auto' ? (
                  <>
                    <Slider label="Pilna saulė" hint="Ryškumas šviesiausią dieną" value={cfg.maxPct} onChange={set('maxPct')} />
                    <Slider label="Prieblanda" hint="Debesuota ar sutemus" value={cfg.minPct} onChange={set('minPct')} />
                    <Slider label="Naktis" hint="Kai saulė nusileidusi" value={cfg.nightPct} onChange={set('nightPct')} />
                  </>
                ) : <Slider label="Pastovus ryškumas" value={cfg.manualPct} onChange={set('manualPct')} />}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}><button className="btn pri" onClick={save} disabled={busy}>Išsaugoti</button></div>
            </div>
          )}

          <History />

          <div className="card" style={{ marginTop: 14 }}>
            <div className="t1">Prijungimo būsena</div>
            <div className="list" style={{ marginTop: 8 }}>
              <div className="row" style={{ gridTemplateColumns: '1fr auto' }}><div><div className="t1">Orų duomenys</div><div className="t2">{d.source === 'station' ? 'Martyno stotelė · atnaujinta ' + hm(d.station.at && new Date(d.station.at).toLocaleString('sv-SE', { timeZone: 'Europe/Vilnius' }).replace(' ', 'T')) : 'Open-Meteo prognozė Alytui. Stotelę prijungsime, kai žinosime jos modelį.'}</div></div><span className={'chip ' + (d.source === 'station' ? 'paid' : 'plan')}>{d.source === 'station' ? 'Stotelė' : 'Prognozė'}</span></div>
              <div className="row" style={{ gridTemplateColumns: '1fr auto' }}><div><div className="t1">Ryškumo nustatymas ekrane</div><div className="t2">{d.applied && d.applied.ok ? 'Nustatyta ekrane ' + d.applied.pct + '% · atnaujinta ' + new Date(d.applied.at).toLocaleTimeString('lt-LT', { timeZone: 'Europe/Vilnius', hour: '2-digit', minute: '2-digit' }) + (d.applied.device && d.applied.device.product ? ' · ' + d.applied.device.product : '') : d.applied && d.applied.error ? 'Nepavyko nustatyti ekrane: ' + d.applied.error : 'Sistema jau skaičiuoja ryškumą, bet ekranui jo dar neperduoda – dar negauta patvirtinimo iš Kompas kompiuterio programos (ryskumas.py).'}</div></div><span className={'chip ' + (d.applied && d.applied.ok ? 'paid' : d.applied && d.applied.error ? 'bad' : 'reserved')}>{d.applied && d.applied.ok ? 'Veikia' : d.applied && d.applied.error ? 'Klaida' : 'Dar neprijungta'}</span></div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
