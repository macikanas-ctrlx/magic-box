export const dynamic = 'force-dynamic';

export async function GET() {
  return new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

const HTML = `<!doctype html>
<html lang="lt"><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icon.png" type="image/png"><link rel="apple-touch-icon" href="/apple-icon.png"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Užsakymo būsena · Magic Box</title>
<style>
:root{--bg:#0e0d0c;--card:#151310;--field:#1c1915;--line:#332f29;--txt:#f5f2eb;--mut:#bcb6ab;--acc:#e8592b;--sel:#271914;--ok:#52a878;--bad:#cf5a4c;--warn:#e0974a;--r:16px;--r-sm:10px;--pill:999px}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--bg);color:var(--txt);font:15px/1.55 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
*{scrollbar-width:thin;scrollbar-color:#3a332b transparent}::-webkit-scrollbar{width:9px}::-webkit-scrollbar-thumb{background:#2e2923;border-radius:999px;border:2px solid var(--bg)}
a{color:var(--acc)}
.wrap{max-width:560px;margin:0 auto;padding:40px 20px}
.brand{font-weight:700;display:flex;align-items:center;gap:9px;margin-bottom:26px}.brand i{width:12px;height:12px;border-radius:3px;background:var(--acc);display:inline-block}
h1{font-size:22px;margin:0 0 4px}.sub{color:var(--mut);font-size:14px;margin:0 0 22px}
.mut{color:var(--mut)}
.prod{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;margin-bottom:16px}
.prod-thumb{aspect-ratio:3/1;background:#000}
.prod-thumb img,.prod-thumb video{width:100%;height:100%;object-fit:contain;display:block}
.prod-body{padding:16px}
.prod-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
.prod-name{font-size:18px;font-weight:700}
.prod-spec{color:var(--mut);font-size:13px;margin-top:2px}
.badge{display:inline-block;white-space:nowrap;background:#2a2016;color:var(--warn);border:1px solid var(--warn);border-radius:999px;padding:3px 11px;font-size:12px;font-weight:600}
.badge.ok{background:#0f261c;color:var(--ok);border-color:var(--ok)}.badge.bad{background:#2a1515;color:var(--bad);border-color:var(--bad)}
.sum{margin-top:14px;border-top:1px solid var(--line)}
.sum .row{display:grid;grid-template-columns:120px 1fr;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:14px}
.sum .row:first-child{border-top:0}.sum .row .k{color:var(--mut)}.sum .row .v{font-weight:600;word-break:break-word}
.track{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:8px 18px}
.step{display:grid;grid-template-columns:28px 1fr;gap:12px;align-items:start;padding:12px 0}
.dot{width:22px;height:22px;border-radius:50%;border:2px solid #3c352b;display:grid;place-items:center;font-size:12px;color:var(--mut)}
.step.done .dot{background:var(--ok);border-color:var(--ok);color:#06281b}
.step.now .dot{background:var(--acc);border-color:var(--acc);color:#fff}
.step.bad .dot{background:var(--bad);border-color:var(--bad);color:#fff}
.step .t{font-weight:600}.step .d{color:var(--mut);font-size:13px}
.note{margin-top:14px;padding:12px;border-radius:10px;background:#1c1513;border:1px solid var(--acc);font-size:14px}
.err{color:var(--bad)}
</style></head>
<body><div class="wrap">
<a class="brand" href="/" style="color:inherit;text-decoration:none" title="3dalytus.lt"><i></i>Magic Box</a>
<div id="card"><p class="mut">Kraunama…</p></div>
</div>
<script>
var qs0 = new URLSearchParams(location.search); if (qs0.get('session_id')) { location.replace('/portalas' + location.search); }
var t = qs0.get('t');
var card = document.getElementById('card');
var PKG = { visas:{name:'Visas ekranas · L forma',spec:'2160 × 720 px · visas L formos ekranas',price:'540 € / sav.'}, priekinis:{name:'Visas ekranas · L forma',spec:'2160 × 720 px',price:'540 € / sav.'}, soninis:{name:'Visas ekranas · L forma',spec:'2160 × 720 px',price:'540 € / sav.'} };
function esc(s){return String(s||'').replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c];});}
function nice(iso){if(!iso)return '';var p=String(iso).slice(0,10).split('-');return p[2]+'.'+p[1]+'.'+p[0];}
function row(k,v){return '<div class="row"><div class="k">'+k+'</div><div class="v">'+v+'</div></div>';}
function render(d){
  if(d.error){ card.innerHTML = '<h1>Užsakymas nerastas</h1><p class="mut">Patikrinkite nuorodą arba parašykite mums.</p>'; return; }
  var S = d.status;
  var pk = PKG[d.position] || { name:d.position, spec:'' };
  var dates = d.start ? (nice(d.start) + (d.end && d.end!==d.start ? ' – ' + nice(d.end) : '')) : 'Suderinsime su jumis';
  var badge = S==='patvirtinta' ? '<span class="badge ok">Patvirtinta</span>' : S==='atmesta' ? '<span class="badge bad">Reikia pataisymų</span>' : '<span class="badge">Laukia patvirtinimo</span>';
  var thumb = d.url ? (d.kind==='video' ? '<video src="'+esc(d.url)+'" muted autoplay loop playsinline></video>' : '<img src="'+esc(d.url)+'" alt="">') : '';
  var title = S==='patvirtinta' ? 'Reklama patvirtinta' : S==='atmesta' ? 'Reikia pataisymų' : 'Peržiūrime jūsų užsakymą';
  var html = '<h1>'+title+'</h1><p class="sub">Užsakymo būsena atnaujinama automatiškai.</p>';
  // product card
  html += '<div class="prod"><div class="prod-thumb">'+thumb+'</div><div class="prod-body">';
  html += '<div class="prod-top"><div class="prod-name">'+esc(pk.name)+'</div>'+badge+'</div>';
  html += '<div class="prod-spec">'+esc(pk.spec)+' · Magic Box</div>';
  html += '<div class="sum">';
  html += row('Įmonė', esc(d.client));
  html += row('Paketo kaina', esc(pk.price || '—'));
  html += row('Rodymo datos', esc(dates));
  html += row('Užsakymo data', d.submittedAt ? nice(d.submittedAt) : '—');
  html += '</div></div></div>';
  // tracker
  function step(key,ttl,desc){
    var cls='';
    if(S==='atmesta'){ cls = key==='gauta' ? 'done' : key==='sprendimas' ? 'bad' : 'now'; }
    else if(S==='patvirtinta'){ cls='done'; }
    else { cls = key==='gauta' ? 'done' : key==='perziura' ? 'now' : ''; }
    var icon = cls==='done'?'✓':cls==='bad'?'✕':cls==='now'?'•':'';
    return '<div class="step '+cls+'"><div class="dot">'+icon+'</div><div><div class="t">'+ttl+'</div><div class="d">'+desc+'</div></div></div>';
  }
  html += '<div class="track">';
  html += step('gauta','Užsakymą gavome','Jūsų reklama sistemoje.');
  html += step('perziura','Peržiūra','Patikriname turinį ir datas (iki 1 darbo dienos).');
  html += step('sprendimas', S==='atmesta'?'Reikia pataisymų':'Patvirtinta ir paleista', S==='patvirtinta'?'Reklama rodoma pagal grafiką.':'Gausite atsakymą el. paštu.');
  html += '</div>';
  if(S==='atmesta'){ html += '<div class="note">'+(d.note?esc(d.note):'Susisiekime dėl pataisymų – parašykite mums el. paštu.')+'</div>'; }
  card.innerHTML = html;
}
if(!t){ card.innerHTML = '<h1>Trūksta kodo</h1><p class="mut">Atidarykite nuorodą, kurią gavote pateikę reklamą.</p>'; }
else {
  function load(){ fetch('/api/portal/status?t='+encodeURIComponent(t)).then(function(r){return r.json();}).then(render).catch(function(){ card.innerHTML='<p class="err">Nepavyko įkelti. Bandykite vėliau.</p>'; }); }
  load(); setInterval(load, 60000);
}
</script>
</body></html>`;
