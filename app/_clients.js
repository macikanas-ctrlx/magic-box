import { useMemo, useState } from 'react';
import { api, fmtDate } from './_ui';

// Klientai: everyone who ordered through the portal, with a button to open their account as they see it.
const ST = { perziurima: ['Laukia patvirtinimo', 'plan'], patvirtinta: ['Patvirtinta', 'paid'], atmesta: ['Grąžinta taisyti', ''], atsaukta: ['Atšaukta', ''] };
function stOf(cr) { const p = cr.portal || {}; return p.cancelled ? 'atsaukta' : p.rejected ? 'atmesta' : !cr.disabled ? 'patvirtinta' : 'perziurima'; }

export async function openAccount(email, say) {
  const w = window.open('about:blank', '_blank');
  try { const r = await api('account-link?email=' + encodeURIComponent(email)); if (w) w.location = r.url; else location.href = r.url; }
  catch (e) { if (w) w.close(); if (say) say(e.message); }
}

export function Clients({ state, say }) {
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const m = new Map();
    for (const cr of state.creatives || []) {
      const p = cr.portal; if (!p || !p.email) continue;
      const e = String(p.email).trim().toLowerCase();
      const r = m.get(e) || { email: e, client: cr.client || p.client || '', orders: 0, last: '', paid: 0, st: {} };
      r.orders++; if (p.payment && p.payment.status === 'paid') r.paid++;
      const at = cr.createdAt || p.start || ''; if (at > r.last) { r.last = at; r.client = cr.client || r.client; }
      const s = stOf(cr); r.st[s] = (r.st[s] || 0) + 1;
      m.set(e, r);
    }
    return [...m.values()].sort((a, b) => (b.last > a.last ? 1 : -1));
  }, [state]);
  const t = q.trim().toLowerCase();
  const list = t ? rows.filter((r) => (r.client + ' ' + r.email).toLowerCase().includes(t)) : rows;
  const maxO = Math.max(1, ...rows.map((r) => r.orders));
  return (
    <>
      <h1>Klientai</h1>
      <p className="sub">Visi, kurie užsakė per portalą. „Atidaryti paskyrą“ parodo jų paskyrą lygiai taip, kaip mato klientas.</p>
      <div className="filters"><input placeholder="Ieškoti kliento ar el. pašto" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 320, maxWidth: '100%', background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 999, padding: '9px 16px', color: 'var(--txt)', font: 'inherit', fontSize: 14, outline: 'none' }} /></div>
      <div className="card">
        {!list.length ? <p className="mut">Klientų dar nėra.</p> : (
          <div className="list">
            {list.map((r, i) => (
              <div key={r.email} className="row" style={{ gridTemplateColumns: '32px minmax(0,1.6fr) 1fr minmax(0,1.4fr) auto', alignItems: 'center' }}>
                <div className="rank">{i + 1}</div>
                <div style={{ minWidth: 0 }}><div className="t1">{r.client || r.email}</div><div className="t2">{r.email}{r.last ? ' · ' + fmtDate(String(r.last).slice(0, 10)) : ''}</div></div>
                <div><div className="t1 num">{r.orders} {r.orders === 1 ? 'užsakymas' : 'užsakymai'}</div><div style={{ height: 4, background: 'var(--line)', borderRadius: 3, marginTop: 5 }}><div style={{ width: (r.orders / maxO) * 100 + '%', height: 4, background: 'var(--acc)', borderRadius: 3 }} /></div></div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{Object.entries(r.st).map(([k, n]) => <span key={k} className={'chip ' + ST[k][1]}>{ST[k][0]}{n > 1 ? ' · ' + n : ''}</span>)}</div>
                <button className="btn" onClick={() => openAccount(r.email, say)}>Atidaryti paskyrą ↗</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
