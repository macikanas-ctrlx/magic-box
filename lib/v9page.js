// Shared V9 admin page handler. Served at /admin (canonical) and /tinklas/admin/v9.
// On the public domain require admin login (reuses ae_session / ADMIN_PASSWORD); the
// obscure preview URL stays open for review (real admin API still requires isAdmin()).
import { isAdmin } from './auth';
import { V9_B64 } from './adminV9Data';

const HTML = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };

const BANNER = '';

const LOGIN = `<!doctype html><html lang="lt"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Prisijungimas · Magic Box</title>
<style>:root{color-scheme:dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0d0c;color:#f5f2eb;font:16px/1.45 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}form{background:#191816;border:1px solid #34312d;border-radius:16px;padding:28px;width:min(92%,360px)}.b{display:flex;align-items:center;gap:11px;font-weight:700;font-size:20px;letter-spacing:-.03em;margin-bottom:18px}.b i{width:18px;height:18px;background:#e8592b;border-radius:4px;transform:skewY(-7deg)}label{display:block;color:#bcb6ab;font-size:14px}input{width:100%;box-sizing:border-box;margin-top:7px;padding:11px;background:#0e0d0c;border:1px solid #474037;border-radius:9px;color:#faf8f3;font:inherit;min-height:46px}button{width:100%;margin-top:16px;padding:12px;background:#ff783e;color:#21130b;border:0;border-radius:9px;font:600 15px/1 inherit;min-height:46px;cursor:pointer}.e{color:#cf5a4c;font-size:14px;margin-top:10px;min-height:18px}</style>
<form id="f"><div class="b"><i></i>Magic Box · Administravimas</div><label>Slaptažodis<input id="p" type="password" autofocus autocomplete="current-password"></label><div class="e" id="e"></div><button>Prisijungti</button></form>
<script>document.getElementById('f').addEventListener('submit',async function(ev){ev.preventDefault();var e=document.getElementById('e');e.textContent='';var r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:document.getElementById('p').value})});if(r.ok){location.reload();}else{e.textContent='Neteisingas slaptažodis';}});</script>
</html>`;

const LIVE_HOSTS = new Set(['3dalytus.lt', 'www.3dalytus.lt']);

export async function serveV9(req) {
  const host = (req.headers.get('host') || '').toLowerCase();
  if (LIVE_HOSTS.has(host) && !(await isAdmin())) return new Response(LOGIN, { status: 401, headers: HTML });
  let html = Buffer.from(V9_B64, 'base64').toString('utf-8');
  html = html.includes('</html>') ? html.replace('</html>', BANNER + '</html>') : html + BANNER;
  return new Response(html, { status: 200, headers: HTML });
}
