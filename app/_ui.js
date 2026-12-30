export const STATUS_LT = { active: 'Rodoma', reserved: 'Rezervuota', paused: 'Pristabdyta', archived: 'Archyve' };
export const WD = ['Pr', 'An', 'Tr', 'Kt', 'Pn', 'Št', 'Sk'];

export async function api(path, opts = {}) {
  const r = await fetch('/api/admin/' + path, {
    method: opts.method || (opts.body ? 'POST' : 'GET'),
    headers: opts.body ? { 'content-type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store'
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Klaida ' + r.status);
  return data;
}

const PALETTE = ['#52a878', '#5b8fb5', '#d1933f', '#a874b8', '#4fa8a0', '#cf6a4c', '#9aa84f', '#c77fa0'];
export function color(str) {
  let h = 0;
  for (let i = 0; i < (str || '').length; i++) h = (h * 31 + str.charCodeAt(i)) % 997;
  return PALETTE[h % PALETTE.length];
}
export function eur(n) { return (Math.round(Number(n) || 0)).toLocaleString('lt-LT') + ' €'; }
export function fmtDate(d) { if (!d) return ''; const [y, m, dd] = d.split('-'); return `${m}-${dd}`; }
export function addDays(d, n) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
export function hm(sec) { const h = Math.floor(sec / 3600); const m = Math.round((sec % 3600) / 60); return h ? `${h} val. ${m} min.` : `${m} min.`; }
export function ago(min) { if (min == null) return 'niekada'; if (min < 1) return 'ką tik'; if (min < 60) return `prieš ${min} min.`; const h = Math.round(min / 60); return h < 48 ? `prieš ${h} val.` : `prieš ${Math.round(h / 24)} d.`; }

// Styled confirm dialog in the admin's own look (replaces the browser's confirm()).
// Usage: if (!(await ask('Tekstas', { ok: 'Atšaukti užsakymą', danger: true }))) return;
export function ask(message, { ok = 'Taip', cancel = 'Ne', danger = false, title = '' } = {}) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') return resolve(false);
    const bg = document.createElement('div');
    bg.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(10,9,8,.6);display:grid;place-items:center;padding:20px;backdrop-filter:blur(2px)';
    const box = document.createElement('div');
    box.style.cssText = 'width:min(440px,100%);background:#1a1815;border:1px solid #2e2a24;border-radius:14px;padding:22px 22px 18px;box-shadow:0 24px 60px -20px rgba(0,0,0,.7);font:15px/1.5 Inter,system-ui,sans-serif;color:#e8e4dc';
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const parts = String(message).split('\n\n');
    box.innerHTML = (title ? '<div style="font-weight:700;font-size:17px;margin-bottom:6px">' + esc(title) + '</div>' : '') +
      '<div style="font-weight:600;margin-bottom:' + (parts.length > 1 ? '6px' : '18px') + '">' + esc(parts[0]) + '</div>' +
      (parts.length > 1 ? '<div style="color:#a39d93;font-size:14px;margin-bottom:18px">' + esc(parts.slice(1).join(' ')) + '</div>' : '') +
      '<div style="display:flex;justify-content:flex-end;gap:10px"><button data-a="0" style="padding:9px 16px;border-radius:999px;border:1px solid #2e2a24;background:transparent;color:#e8e4dc;font:inherit;font-weight:600;cursor:pointer;outline:none">' + esc(cancel) + '</button>' +
      '<button data-a="1" style="padding:9px 16px;border-radius:999px;border:1px solid ' + (danger ? '#b4432a' : '#E8592B') + ';background:' + (danger ? 'rgba(232,89,43,.14)' : '#E8592B') + ';color:' + (danger ? '#f08a6c' : '#fff') + ';font:inherit;font-weight:600;cursor:pointer;outline:none">' + esc(ok) + '</button></div>';
    bg.appendChild(box); document.body.appendChild(bg);
    const done = (v) => { document.removeEventListener('keydown', key); bg.remove(); resolve(v); };
    const key = (e) => { if (e.key === 'Escape') done(false); if (e.key === 'Enter') done(true); };
    document.addEventListener('keydown', key);
    bg.addEventListener('mousedown', (e) => { if (e.target === bg) done(false); });
    box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => done(b.dataset.a === '1')));
    setTimeout(() => box.querySelector('[data-a="1"]').focus(), 0);
  });
}
