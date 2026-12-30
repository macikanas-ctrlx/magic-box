export const dynamic = 'force-dynamic';

// Client self-serve account. Login by email (magic link), then the client's own orders:
// dates, status, payment, plays, invoices, the ad mapped on the screen photo, and file change.
export async function GET() {
  const apple = !!(process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID && process.env.APPLE_PRIVATE_KEY);
  const html = HTML.replace('__GOOGLE__', process.env.GOOGLE_CLIENT_ID ? '1' : '').replace('__APPLE__', apple ? '1' : '');
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

const HTML = `<!doctype html>
<html lang="lt"><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icon.png" type="image/png"><link rel="apple-touch-icon" href="/apple-icon.png"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mano paskyra · Magic Box</title>
<meta name="robots" content="noindex">
<style>
:root{--bg:#0e0d0c;--card:#151310;--field:#1c1915;--line:#332f29;--txt:#f5f2eb;--mut:#bcb6ab;--acc:#e8592b;--sel:#271914;--ok:#52a878;--bad:#cf5a4c;--warn:#e0974a;--r:16px;--r-sm:10px;--pill:999px}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--bg);color:var(--txt);font:15px/1.55 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
*{scrollbar-width:thin;scrollbar-color:#3a332b transparent}::-webkit-scrollbar{width:9px}::-webkit-scrollbar-thumb{background:#2e2923;border-radius:999px;border:2px solid var(--bg)}
a{color:var(--acc)}
.wrap{max-width:720px;margin:0 auto;padding:40px 20px}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:26px}
.gbtn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:12px 16px;border-radius:999px;background:#fff;color:#1f1f1f;font-weight:600;text-decoration:none;margin-bottom:14px}
.gbtn:hover{background:#f1f1f1}
.abtn{background:#000;color:#fff;border:1px solid #333}.abtn:hover{background:#111}
.or{color:var(--mut);font-size:13px;text-align:center;margin:0 0 12px}
.brand{font-weight:700;display:flex;align-items:center;gap:9px}.brand i{width:12px;height:12px;border-radius:3px;background:var(--acc);display:inline-block}
h1{font-size:22px;margin:0 0 4px}.sub{color:var(--mut);font-size:14px;margin:0 0 22px}
.mut{color:var(--mut)}
.box{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:20px}
input[type=email]{width:100%;background:#100f0d;border:1px solid var(--line);color:var(--txt);border-radius:8px;padding:12px 14px;font:inherit;outline:none}
input[type=email]:focus{border-color:var(--acc)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0;border-radius:999px;background:var(--acc);color:#fff;font:600 14px Inter,system-ui,sans-serif;padding:11px 20px;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn:disabled{opacity:.55;cursor:default}
.btn.ghost{background:transparent;color:var(--txt);border:1px solid var(--line)}.btn.ghost:hover{border-color:#3c352b}
.btn.sm{padding:7px 14px;font-size:13px}
.row2{display:flex;gap:10px;margin-top:12px}.row2 input{flex:1}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:18px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:14px 16px}
.stat .n{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}.stat .l{color:var(--mut);font-size:13px}
.ord{background:var(--card);border:1px solid var(--line);border-radius:8px;overflow:hidden;margin-bottom:16px}
.media{display:grid;grid-template-columns:1fr;background:#000}
.media img,.media video{width:100%;display:block}
.hero{aspect-ratio:1452/908;object-fit:cover}
.thumb{aspect-ratio:3/1;object-fit:contain}
.tabs{display:flex;gap:6px;padding:10px 16px 0}
.tab{border:1px solid var(--line);background:transparent;color:var(--mut);border-radius:999px;padding:5px 12px;font:500 13px Inter,system-ui,sans-serif;cursor:pointer}
.tab.on{color:var(--txt);border-color:#3c352b;background:#1c1915}
.body{padding:16px}
.head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.name{font-size:17px;font-weight:700}.spec{color:var(--mut);font-size:13px;margin-top:2px}
.badges{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.badge{display:inline-block;white-space:nowrap;background:#2a2016;color:var(--warn);border:1px solid var(--warn);border-radius:999px;padding:3px 11px;font-size:12px;font-weight:600}
.badge.ok{background:#0f261c;color:var(--ok);border-color:var(--ok)}.badge.bad{background:#2a1515;color:var(--bad);border-color:var(--bad)}
.badge.n{background:#1c1915;color:var(--mut);border-color:var(--line)}
.sum{margin-top:14px;border-top:1px solid var(--line)}
.sum .r{display:grid;grid-template-columns:130px 1fr;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:14px}
.sum .r:first-child{border-top:0}.sum .r .k{color:var(--mut)}.sum .r .v{font-weight:600;word-break:break-word}
.inv{display:flex;flex-direction:column;gap:4px}.inv a{font-weight:600;text-decoration:none}
.acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.pv{margin-top:14px;padding:16px;border:1px solid var(--line);border-radius:8px;background:#100f0d}
.pv .lbl{color:var(--mut);font-size:13px}
.pv .big{font-size:32px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin-top:2px}.pv .big span{font-size:15px;color:var(--mut);font-weight:600}
.pv .bar{display:flex;height:12px;border-radius:999px;overflow:hidden;background:#2a2620;margin-top:12px}.pv .bar i{display:block;background:var(--ok)}
.pv .bl{display:flex;justify-content:space-between;font-size:12px;margin-top:7px;color:var(--mut)}.pv .bl b{color:var(--ok)}
.pv .ch{display:flex;align-items:flex-end;gap:3px;height:90px;margin-top:18px;border-bottom:1px solid var(--line)}
.pv .ch div{flex:1;min-width:3px;background:var(--ok);border-radius:3px 3px 0 0;opacity:.85}.pv .ch div:hover{opacity:1}
.pv .ch div.z{background:#2a2620;height:2px!important}
.pv .cx{display:flex;justify-content:space-between;font-size:11px;color:var(--mut);margin-top:5px}
.note{margin-top:12px;padding:12px;border-radius:8px;background:#1c1513;border:1px solid var(--acc);font-size:14px}
.prog{height:6px;border-radius:999px;background:#211d19;overflow:hidden;margin-top:12px;display:none}.prog.show{display:block}
.prog i{display:block;height:100%;width:0;background:var(--acc);transition:width .2s}
.msg{font-size:13px;margin-top:8px}.err{color:var(--bad)}.okt{color:var(--ok)}
.empty{text-align:center;padding:36px 20px}
@media(max-width:560px){.stats{grid-template-columns:1fr 1fr 1fr}.stat .n{font-size:18px}.sum .r{grid-template-columns:110px 1fr}.head{flex-direction:column}.badges{justify-content:flex-start}}
</style></head>
<body><div class="wrap">
<div class="top"><a class="brand" href="/" style="color:inherit;text-decoration:none" title="3dalytus.lt"><i></i>Magic Box</a><div id="who"></div></div>
<div id="app"><p class="mut">Kraunama…</p></div>
</div>
<script type="module">
import { upload } from 'https://esm.sh/@vercel/blob@1.1.1/client';
const $ = (id) => document.getElementById(id);
const app = $('app');
const SIZES = { visas: [2160, 720], priekinis: [1440, 720], soninis: [720, 720] };
function esc(s){return String(s==null?'':s).replace(/[<>&"]/g,(c)=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));}
function nice(iso){if(!iso)return '';const p=String(iso).slice(0,10).split('-');return p[2]+'.'+p[1]+'.'+p[0];}
function r(k,v){return '<div class="r"><div class="k">'+k+'</div><div class="v">'+v+'</div></div>';}
function eur(n){return n==null?'—':Number(n).toLocaleString('lt-LT')+' €';}

// token: from the link, then kept for this browser session; clean it out of the address bar
const qs = new URLSearchParams(location.search);
let token = qs.get('token');
const ADMIN_VIEW = qs.get('view') === 'admin';
// admin preview: keep the token only in this tab, never replace the browser's own login
try { if (token && !ADMIN_VIEW) { localStorage.setItem('a3d_t', token); history.replaceState(null, '', location.pathname); } else if (!token) token = localStorage.getItem('a3d_t'); } catch (e) {}
if (ADMIN_VIEW) { const b = document.createElement('div'); b.style.cssText = 'position:sticky;top:0;z-index:50;background:#E8592B;color:#fff;font:600 13px/1.4 Inter,system-ui,sans-serif;padding:8px 14px;text-align:center'; b.textContent = 'Peržiūra administratoriui – matote tai, ką mato klientas. Nieko nekeiskite šiame lange.'; document.body.prepend(b); }

function loginView(note){
  $('who').innerHTML = '';
  const qs = new URLSearchParams(location.search), er = qs.get('err');
  if (er && !note) note = er === 'noorders' ? 'Su šiuo paštu užsakymų dar nėra. Pateikite pirmą užsakymą arba prisijunkite el. paštu, kurį nurodėte užsakydami.' : 'Nepavyko prisijungti. Bandykite dar kartą arba gaukite nuorodą el. paštu.';
  if (er) history.replaceState(null, '', location.pathname);
  const g = '__GOOGLE__' ? '<a class="gbtn" href="/api/portal/account/google"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Prisijungti su Google</a>' : '';
  const ap = '__APPLE__' ? '<a class="gbtn abtn" href="/api/portal/account/apple"><svg width="16" height="18" viewBox="0 0 814 1000"><path fill="#fff" d="M788 340c-6 4-108 62-108 190 0 148 130 200 134 202-1 3-21 72-69 142-43 62-88 124-156 124s-86-40-165-40c-77 0-104 41-167 41s-106-57-156-127C42 790 0 668 0 552 0 366 121 267 240 267c63 0 116 42 156 42 38 0 97-44 169-44 27 0 126 2 192 75zM555 165c31-37 53-88 53-139 0-7-1-14-2-20-50 2-110 34-146 76-28 32-55 83-55 135 0 8 1 16 2 18 3 1 9 2 14 2 45 0 101-30 134-72z"/></svg>Prisijungti su Apple</a>' : '';
  const sep = (g || ap) ? '<div class="or">arba el. paštu</div>' : '';
  app.innerHTML = '<h1>Mano paskyra</h1><p class="sub">Prisijunkite su Google, Apple arba įrašykite el. paštą, kurį nurodėte užsakydami – atsiųsime prisijungimo nuorodą.</p>'
   + '<div class="box">' + g + ap + sep + '<form id="lf"><input type="email" id="em" placeholder="jusu@imone.lt" required autocomplete="email">'
   + '<div class="row2" style="margin-top:12px"><button class="btn" id="lb" type="submit">Gauti nuorodą</button></div></form>'
   + '<div class="msg" id="lm">'+(note?'<span class="err">'+esc(note)+'</span>':'')+'</div></div>';
  $('lf').onsubmit = async (e) => {
    e.preventDefault(); const b=$('lb'); b.disabled=true; b.textContent='Siunčiam…';
    try {
      const res = await fetch('/api/portal/account/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:$('em').value})}).then(x=>x.json());
      $('lm').innerHTML = res.error ? '<span class="err">'+esc(res.error)+'</span>' : '<span class="okt">'+esc(res.message)+'</span>';
    } catch (err) { $('lm').innerHTML='<span class="err">Nepavyko. Bandykite dar kartą.</span>'; }
    b.disabled=false; b.textContent='Gauti nuorodą';
  };
}
function logout(){ try{localStorage.removeItem('a3d_t');}catch(e){} token=null; loginView(); }

function statusBadge(o){
  if(o.status==='patvirtinta'){ const today=new Date().toISOString().slice(0,10); if(o.end && o.end<today) return '<span class="badge n">Baigta</span>'; if(o.start && o.start>today) return '<span class="badge ok">Patvirtinta</span>'; return '<span class="badge ok">Rodoma</span>'; }
  if(o.status==='atsaukta') return '<span class="badge">Atšaukta</span>';
  if(o.status==='atmesta') return '<span class="badge bad">Reikia pataisymų</span>';
  return '<span class="badge">Laukia patvirtinimo</span>';
}
function payBadge(p){
  if(!p) return '';
  if(p.status==='paid') return '<span class="badge ok">Apmokėta</span>';
  if(p.status==='awaiting_invoice') return '<span class="badge">Laukia sąskaitos</span>';
  return '<span class="badge">Laukia apmokėjimo</span>';
}
function payText(p){
  if(!p) return '—';
  const s = p.status==='paid' ? 'apmokėta' : p.status==='awaiting_invoice' ? 'laukia sąskaitos' : 'laukia apmokėjimo';
  return eur(p.totalEur)+' · '+(p.method==='card'?'kortele':'pagal sąskaitą')+', '+s;
}

function playsBlock(o){
  const ds = o.daily||[]; if(!ds.length && !o.plays) return '';
  const shown = ds.length ? ds.reduce((a,x)=>a+x.n,0) : (o.plays||0), plan = o.planned||0;
  const pct = plan ? Math.min(100, Math.round(shown/plan*100)) : 0;
  const n = (x)=>Number(x||0).toLocaleString('lt-LT');
  let h = '<div class="pv"><div class="lbl">Parodymai</div><div class="big">'+n(shown)+(plan?' <span>/ '+n(plan)+'</span>':'')+'</div>';
  if(plan) h += '<div class="bar"><i style="width:'+pct+'%"></i></div><div class="bl"><b>'+pct+' % parodyta</b><span>'+(plan>shown?'liko '+n(plan-shown):'planas įvykdytas')+'</span></div>';
  if(ds.length>1){
    const mx = Math.max(1, ...ds.map(x=>x.n));
    h += '<div class="lbl" style="margin-top:16px">Parodymai per dieną</div><div class="ch">'+ds.map(x=>'<div class="'+(x.n?'':'z')+'" style="height:'+Math.max(2,Math.round(x.n/mx*100))+'%" title="'+nice(x.d)+': '+n(x.n)+'"></div>').join('')+'</div>';
    h += '<div class="cx"><span>'+nice(ds[0].d)+'</span><span>daugiausia '+n(mx)+' per dieną</span><span>'+nice(ds[ds.length-1].d)+'</span></div>';
  }
  return h + '</div>';
}

function orderCard(o){
  const dates = o.start ? (nice(o.start)+(o.end&&o.end!==o.start?' – '+nice(o.end):'')) : 'Suderinsime';
  const isImg = o.kind!=='video' && o.url;
  const heroSrc = isImg ? '/api/portal/account/hero?id='+encodeURIComponent(o.id)+'&token='+encodeURIComponent(token) : '';
  const file = o.url ? (o.kind==='video' ? '<video class="thumb" src="'+esc(o.url)+'" muted autoplay loop playsinline></video>' : '<img class="thumb" src="'+esc(o.url)+'" alt="">') : '';
  let media = '<div class="media" id="m_'+o.id+'">'+(isImg ? '<img class="hero" src="'+heroSrc+'" alt="Jūsų reklama ekrane" onerror="this.remove()">' : file)+'</div>';
  if (isImg) media += '<div class="tabs"><button class="tab on" data-v="hero" data-id="'+o.id+'">Ant ekrano</button><button class="tab" data-v="file" data-id="'+o.id+'">Failas</button></div>';
  const inv = (o.invoices||[]).length ? '<div class="inv">'+o.invoices.map(i=>i.url?'<a href="'+esc(i.url)+'" target="_blank" rel="noopener">'+esc(i.number)+' · '+nice(i.date)+' · '+eur(i.gross)+'</a>':'<span>'+esc(i.number)+'</span>').join('')+'</div>' : '<span class="mut">Dar nėra</span>';
  let h = '<div class="ord" data-id="'+o.id+'">'+media+'<div class="body">';
  h += '<div class="head"><div><div class="name">'+esc(o.positionLabel||'Visas ekranas')+(o.tier?' · '+o.tier+' parod./sav.':'')+'</div><div class="spec">'+esc(dates)+'</div></div><div class="badges">'+statusBadge(o)+payBadge(o.payment)+'</div></div>';
  h += '<div class="sum">'+r('Rodymo datos',esc(dates))+r('Apmokėjimas',esc(payText(o.payment)))+r('Sąskaitos',inv)+r('Užsakyta',o.submittedAt?nice(o.submittedAt):'—')+'</div>';
  h += playsBlock(o);
  if(o.status==='atmesta' && o.decisionNote) h += '<div class="note">'+esc(o.decisionNote)+'</div>';
  h += '<div class="acts"><button class="btn sm" data-change="'+o.id+'" data-pos="'+esc(o.position)+'">Keisti failą</button>'+(o.track?'<a class="btn sm ghost" href="/portalas/busena?t='+encodeURIComponent(o.track)+'">Būsena</a>':'')+'</div>';
  h += '<input type="file" accept="video/mp4,image/jpeg,image/png" id="f_'+o.id+'" hidden><div class="prog" id="p_'+o.id+'"><i></i></div><div class="msg" id="g_'+o.id+'"></div>';
  h += '</div></div>';
  return { h, o };
}

function render(d){
  $('who').innerHTML = '<button class="btn sm ghost" id="lo">Atsijungti</button>'; $('lo').onclick = logout;
  const os = d.orders||[];
  if(!os.length){ app.innerHTML='<div class="box empty"><h1>Užsakymų dar nėra</h1><p class="sub">Šiuo el. paštu nieko neradome.</p><a class="btn" href="/portalas">Užsakyti reklamą</a></div>'; return; }
  const plays = os.reduce((a,o)=>a+(o.plays||0),0);
  const active = os.filter(o=>o.status==='patvirtinta' && (!o.end || o.end>=new Date().toISOString().slice(0,10))).length;
  const spent = os.reduce((a,o)=>a+(o.payment&&o.payment.status==='paid'?(o.payment.totalEur||0):0),0);
  let h = '<h1>'+(d.client?esc(d.client):'Mano paskyra')+'</h1><p class="sub">'+esc(d.email)+'</p>';
  h += '<div class="stats"><div class="stat"><div class="n">'+active+'</div><div class="l">Aktyvūs užsakymai</div></div><div class="stat"><div class="n">'+plays.toLocaleString('lt-LT')+'</div><div class="l">Parodymai per 90 d.</div></div><div class="stat"><div class="n">'+eur(spent)+'</div><div class="l">Apmokėta</div></div></div>';
  h += os.map(o=>orderCard(o).h).join('');
  h += '<div class="acts" style="margin-top:4px"><a class="btn ghost" href="/portalas">Naujas užsakymas</a></div>';
  app.innerHTML = h;
  const byId = Object.fromEntries(os.map(o=>[o.id,o]));
  app.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{
    const o=byId[t.dataset.id]; const m=$('m_'+o.id);
    t.parentNode.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===t));
    m.innerHTML = t.dataset.v==='hero' ? '<img class="hero" src="/api/portal/account/hero?id='+encodeURIComponent(o.id)+'&token='+encodeURIComponent(token)+'" alt="">' : '<img class="thumb" src="'+esc(o.url)+'" alt="">';
  });
  app.querySelectorAll('[data-change]').forEach(b=>b.onclick=()=>$('f_'+b.dataset.change).click());
  os.forEach(o=>{ $('f_'+o.id).onchange=(e)=>changeFile(o, e.target.files[0]); });
}

function dims(f){
  return new Promise((res)=>{
    const u=URL.createObjectURL(f);
    if(f.type.startsWith('image/')){ const i=new Image(); i.onload=()=>{res({w:i.naturalWidth,h:i.naturalHeight,d:10});URL.revokeObjectURL(u);}; i.onerror=()=>res(null); i.src=u; }
    else { const v=document.createElement('video'); v.preload='metadata'; v.onloadedmetadata=()=>{res({w:v.videoWidth,h:v.videoHeight,d:Math.round(v.duration)||10});URL.revokeObjectURL(u);}; v.onerror=()=>res(null); v.src=u; }
  });
}
async function changeFile(o, f){
  if(!f) return;
  const g=$('g_'+o.id), p=$('p_'+o.id), bar=p.querySelector('i');
  const [W,H]=SIZES[o.position]||SIZES.visas;
  g.innerHTML='';
  if(!/^(video\\/mp4|image\\/jpeg|image\\/png)$/.test(f.type)){ g.innerHTML='<span class="err">Tinka MP4, JPG arba PNG.</span>'; return; }
  if(f.size>100*1048576){ g.innerHTML='<span class="err">Failas per didelis – iki 100 MB.</span>'; return; }
  const dm=await dims(f);
  if(!dm||dm.w!==W||dm.h!==H){ g.innerHTML='<span class="err">Reikia '+W+' × '+H+' px'+(dm?', o jūsų '+dm.w+' × '+dm.h+'.':'.')+'</span>'; return; }
  if(!confirm('Pakeisti failą? Naują failą peržiūrėsime per 1 darbo dieną, iki tol šis užsakymas nebus rodomas.')) return;
  p.classList.add('show'); bar.style.width='6%'; g.textContent='Keliam failą…';
  try{
    const name=('portal/'+(o.id)+'_'+f.name).replace(/[^a-zA-Z0-9._/-]+/g,'_').slice(0,120);
    const up=await upload(name,f,{access:'public',handleUploadUrl:'/api/portal/upload',multipart:f.size>20*1048576,onUploadProgress:(e)=>{const pct=Math.max(6,Math.round(e.percentage!=null?e.percentage:(e.loaded/(e.total||1))*100));bar.style.width=pct+'%';g.textContent='Keliam failą… '+pct+'%';}});
    bar.style.width='100%'; g.textContent='Išsaugom…';
    const res=await fetch('/api/portal/account/change-file',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token,id:o.id,url:up.url,width:dm.w,height:dm.h,sizeBytes:f.size,durationSec:dm.d})}).then(x=>x.json());
    if(res.error) throw new Error(res.error);
    g.innerHTML='<span class="okt">Failas pakeistas. Peržiūrėsime ir parašysime.</span>';
    setTimeout(load,1200);
  }catch(err){ g.innerHTML='<span class="err">'+esc(err.message||'Nepavyko įkelti')+'</span>'; p.classList.remove('show'); }
}

async function load(){
  if(!token) return loginView();
  try{
    const res=await fetch('/api/portal/account?token='+encodeURIComponent(token));
    const d=await res.json();
    if(res.status===401||d.error){ try{localStorage.removeItem('a3d_t');}catch(e){} token=null; return loginView(d.error); }
    render(d);
  }catch(e){ app.innerHTML='<p class="err">Nepavyko įkelti. Bandykite vėliau.</p>'; }
}
load();
</script>
</body></html>`;
