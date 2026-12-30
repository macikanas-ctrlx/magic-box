import { useEffect, useState } from 'react';
import { api } from './_ui';

// Atsiperkamumas: investment, running costs, revenue and payback of the screen.
const eur = (n) => (n == null ? '–' : Math.round(n).toLocaleString('lt-LT') + ' €');
const MON = ['saus.', 'vas.', 'kov.', 'bal.', 'geg.', 'birž.', 'liep.', 'rugp.', 'rugs.', 'spal.', 'lapkr.', 'gruod.'];
const mname = (m) => MON[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(2, 4);

function Field({ label, k, cfg, set, unit = '€', step = '1' }) {
  return (
    <label style={{ display: 'block', fontSize: 13 }}>
      <span className="t2" style={{ fontSize: 12 }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
        <input type="number" min="0" step={step} value={cfg[k] ?? ''} onChange={(e) => set(k, e.target.value)} style={{ width: '100%', background: 'var(--panel2)', border: '1px solid var(--line2)', borderRadius: 8, padding: '8px 10px', color: 'var(--text)', font: 'inherit' }} />
        <span className="t2" style={{ minWidth: 40 }}>{unit}</span>
      </div>
    </label>
  );
}

export function Roi({ say }) {
  const [d, setD] = useState(null);
  const [cfg, setCfg] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => { try { const r = await api('roi'); setD(r); setCfg((c) => c || r.cfg); setErr(''); } catch (e) { setErr(e.message); } };
  useEffect(() => { load(); }, []);
  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }));
  const save = async () => { setBusy(true); try { const c = await api('roi', { body: cfg }); setCfg(c); await load(); if (say) say('Atsiperkamumo duomenys išsaugoti.'); } catch (e) { setErr(e.message); } setBusy(false); };
  const rows = (d && d.rows) || [];
  const maxAbs = Math.max(1, ...rows.map((r) => Math.max(r.revenue, r.cost)));
  const empty = d && !d.investment;
  return (
    <>
      <h1>Atsiperkamumas</h1>
      <p className="sub">Kiek kainavo ekranas, kiek kainuoja jį išlaikyti, kiek jis uždirba ir kada atsipirks. Pajamos skaičiuojamos be PVM: išrašytos sąskaitos ir tiesiogiai parduotos kampanijos.</p>
      {err && <p className="err">{err}</p>}
      {!d ? <p className="mut">Kraunama…</p> : (
        <>
          {empty && <p className="t2" style={{ color: 'var(--warn)' }}>Įveskite įrangos kainą ir kitas išlaidas apačioje – tada matysite, kada ekranas atsipirks.</p>}
          <div className="grid g4">
            <div className="card kpi"><div className="l">Investicija</div><div className="v">{eur(d.investment)}</div><div className="s">Įranga, montavimas ir kita</div></div>
            <div className="card kpi"><div className="l">Pajamos per mėn.</div><div className="v">{eur(d.avgRevenue)}</div><div className="s">Vidurkis per 3 mėn. · iš viso {eur(d.totalRevenue)}</div></div>
            <div className="card kpi"><div className="l">Išlaidos per mėn.</div><div className="v">{eur(d.costMonth)}</div><div className="s">Elektra {eur(d.electricity)} · kita {eur(d.fixed)}</div></div>
            <div className="card kpi"><div className="l">Grynasis pelnas per mėn.</div><div className="v" style={{ color: d.avgNet >= 0 ? 'var(--ok)' : 'var(--bad)' }}>{eur(d.avgNet)}</div><div className="s">{d.roiYearPct != null ? 'Metinė grąža ~' + d.roiYearPct + '%' : 'Pajamos minus išlaidos'}</div></div>
          </div>

          <div className="card" style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <div className="t1">Atsipirkimas</div>
              <div className="t2">{!d.investment ? 'Įveskite investiciją' : d.paybackMonths === 0 ? 'Jau atsipirko' : d.paybackDate ? 'Prognozė: ' + mname(d.paybackDate) + ' · po ~' + d.paybackMonths + ' mėn.' : 'Kol pelnas neigiamas, atsipirkimo datos nėra'}</div>
            </div>
            <div className="bar" style={{ marginTop: 12, height: 10 }}><i style={{ width: d.progressPct + '%' }} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 13 }}><span className="t2">Susigrąžinta {eur(Math.max(0, d.recovered))} ({d.progressPct}%)</span><span className="t2">Liko {eur(d.remaining)}</span></div>
          </div>

          <div className="card" style={{ marginTop: 14 }}>
            <div className="t1">Pajamos ir išlaidos pagal mėnesius</div>
            <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: 12 }} className="t2"><span><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: 'var(--accent)', marginRight: 6 }} />Pajamos</span><span><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: '#8a7f70', marginRight: 6 }} />Išlaidos</span></div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 140, marginTop: 12 }}>
              {rows.map((r) => (
                <div key={r.month} style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 3, height: '100%' }} title={mname(r.month) + ' · pajamos ' + eur(r.revenue) + ' · išlaidos ' + eur(r.cost) + ' · pelnas ' + eur(r.net)}>
                  <div style={{ flex: 1, height: (r.revenue / maxAbs) * 100 + '%', minHeight: 2, background: 'var(--accent)', borderRadius: '4px 4px 0 0' }} />
                  <div style={{ flex: 1, height: (r.cost / maxAbs) * 100 + '%', minHeight: 2, background: '#8a7f70', borderRadius: '4px 4px 0 0' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>{rows.map((r) => <div key={r.month} className="t2" style={{ flex: 1, textAlign: 'center', fontSize: 11 }}>{mname(r.month)}</div>)}</div>
            <div className="list" style={{ marginTop: 14 }}>
              <div className="row" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr', fontWeight: 500 }}><div className="t2">Mėnuo</div><div className="t2 num">Pajamos</div><div className="t2 num">Išlaidos</div><div className="t2 num">Pelnas</div><div className="t2 num">Iš viso nuo pradžios</div></div>
              {rows.slice().reverse().map((r) => (
                <div key={r.month} className="row" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr' }}>
                  <div className="t1">{mname(r.month)}</div><div className="num">{eur(r.revenue)}</div><div className="num">{eur(r.cost)}</div>
                  <div className="num" style={{ color: r.net >= 0 ? 'var(--ok)' : 'var(--bad)' }}>{eur(r.net)}</div><div className="num">{eur(r.cumulative)}</div>
                </div>
              ))}
            </div>
          </div>

          {cfg && (
            <div className="card" style={{ marginTop: 14 }}>
              <div className="t1">Duomenys skaičiavimui</div>
              <div className="t2" style={{ marginTop: 4 }}>Elektra skaičiuojama automatiškai: galia × darbo valandos ({d.hours} val./d.) × vidutinis ryškumas ({d.avgBright}%) × kaina. Dabar ~{d.kwhMonth.toLocaleString('lt-LT')} kWh per mėn.</div>
              <div className="t2" style={{ marginTop: 14, fontWeight: 600, color: 'var(--text)' }}>Vienkartinės išlaidos</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 14, marginTop: 8 }}>
                <Field label="Ekranas ir įranga" k="equipment" cfg={cfg} set={set} />
                <Field label="Montavimas" k="install" cfg={cfg} set={set} />
                <Field label="Kita (leidimai, projektas)" k="otherOneOff" cfg={cfg} set={set} />
                <label style={{ display: 'block', fontSize: 13 }}><span className="t2" style={{ fontSize: 12 }}>Veikia nuo</span><input type="date" value={cfg.startDate} onChange={(e) => set('startDate', e.target.value)} style={{ width: '100%', marginTop: 4, background: 'var(--panel2)', border: '1px solid var(--line2)', borderRadius: 8, padding: '8px 10px', color: 'var(--text)', font: 'inherit' }} /></label>
              </div>
              <div className="t2" style={{ marginTop: 18, fontWeight: 600, color: 'var(--text)' }}>Kas mėnesį</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 14, marginTop: 8 }}>
                <Field label="Ekrano galia, kai 100%" k="powerKw" cfg={cfg} set={set} unit="kW" step="0.1" />
                <Field label="Elektros kaina" k="kwhPrice" cfg={cfg} set={set} unit="€/kWh" step="0.01" />
                <Field label="Internetas" k="internet" cfg={cfg} set={set} />
                <Field label="Nuoma / vietos mokestis" k="rent" cfg={cfg} set={set} />
                <Field label="Priežiūra" k="maintenance" cfg={cfg} set={set} />
                <Field label="Draudimas" k="insurance" cfg={cfg} set={set} />
                <Field label="Kita" k="other" cfg={cfg} set={set} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}><button className="btn pri" onClick={save} disabled={busy}>Išsaugoti</button></div>
            </div>
          )}
        </>
      )}
    </>
  );
}
