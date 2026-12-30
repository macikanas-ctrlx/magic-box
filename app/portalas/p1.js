export const CSS = String.raw`<!doctype html>
<html lang="lt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icon.png" type="image/png"><link rel="apple-touch-icon" href="/apple-icon.png">
<title>Užsakyti reklamą LED ekrane Alytuje – kainos | Magic Box</title>
<meta name="description" content="Pasirinkite transliacijų paketą, įkelkite failą ir apmokėkite kortele. Reklama 69 m² 3D LED ekrane Alytuje – kainą ir vaizdą ant pastato matote iškart.">
<link rel="canonical" href="https://3dalytus.lt/portalas">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding:22px;color-scheme:dark;-webkit-text-size-adjust:100%}
body{--bg:#0e0d0c;--panel:#151310;--o:#e8592b;--t:#f5f2eb;--m:#bcb6ab;--line:#332f29;--ok:#52a878;--bad:#cf5a4c;--r:16px;--r-sm:10px;--pill:999px;
margin:0;background:var(--bg);color:var(--t);font:16px/1.5 Inter,system-ui,-apple-system,Segoe UI,sans-serif;overflow-x:hidden}
a,button{font:inherit;text-decoration:none;color:inherit;cursor:pointer;background:none;padding:0;border:0}
button:focus-visible,a:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #ffab84;outline-offset:2px}
a:hover,button:hover{color:#ffab84}
*{scrollbar-width:thin;scrollbar-color:#3a332b transparent}
::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-thumb{background:#2e2923;border-radius:var(--pill);border:2px solid var(--bg)}
.wrap{width:min(92%,1220px);margin:auto}
.flex{display:flex;align-items:center;justify-content:space-between;gap:14px}
header{height:60px;display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid var(--line);padding:0 clamp(16px,4vw,28px)}
.logo{display:flex;align-items:center;gap:11px;font-size:19px;font-weight:800;letter-spacing:-.5px}
.logo:before{content:'';width:15px;height:15px;border-radius:25%;transform:rotate(10deg);background:var(--o)}
.account{font-weight:700;font-size:14px;border:1px solid #49443d;background:var(--panel);padding:9px 20px;border-radius:var(--pill)}
/* headings */
.heading{padding:24px 0 16px}
.cap{display:flex;align-items:center;gap:11px;font-size:13px;font-weight:700;color:#e8592b;letter-spacing:.12em;text-transform:uppercase}
.cap:before{content:'';width:26px;height:2px;background:var(--o)}
.heading h1{font-size:clamp(30px,4.6vw,46px);letter-spacing:-.03em;line-height:1.05;margin:12px 0 0}
.heading a,.legend a,#portal details summary,.foot a,#final a,#done a.ghost{color:#e8592b;font-size:15px}
/* mode switch (komercine / politine) */
.modes{display:flex;gap:5px;border:1px solid var(--line);border-radius:14px;padding:5px;background:var(--panel);width:max-content;max-width:100%;margin:16px 0 18px}
.modes a{padding:12px 24px;border-radius:var(--r-sm);font-weight:600;color:#c5bfb6;font-size:15px}
.modes [aria-current=page]{background:var(--o);color:#2a1206}
.year{font-size:11px;letter-spacing:.04em;border-radius:6px;color:#fff;background:#b33d1a;display:inline-block;padding:3px 7px;font-weight:bold;vertical-align:middle;margin-left:6px}
/* layout */
.grid{display:grid;grid-template-columns:1.28fr 1fr;gap:20px;align-items:start}
.left,aside{display:grid;gap:18px;min-width:0}
aside{position:sticky;top:12px;grid-row:1/3;grid-column:2;max-height:calc(100dvh - 24px);overflow:auto}
.box{background:var(--panel);border:1px solid var(--line);padding:22px;border-radius:var(--r);min-width:0}
.box h3{display:flex;align-items:center;gap:8px;letter-spacing:-.2px;font-size:17px;font-weight:700;line-height:1.25;margin:0}
.box h3 .lk{margin-left:auto}
.lk{background:none;border:0;padding:0;color:var(--o);font-size:13px;font-weight:600;text-decoration:none;letter-spacing:0}.lk:hover{text-decoration:underline;color:#e8592b}
.lk.mut{color:var(--m);font-weight:500}
.hint{color:var(--m);font-size:13px;margin:-2px 0 12px}
.box p,.box small{font-size:14px;color:var(--m);line-height:1.5}
.box p{margin:16px 0 10px}
/* package cards + radio dot */
.options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 18px}
.card{padding:16px;background:#1c1915;border-radius:var(--r-sm);text-align:left;border:1px solid var(--line);position:relative;display:block;transition:transform .35s cubic-bezier(.2,.75,.25,1),border-color .35s,background .35s,box-shadow .35s}
@media(hover:hover) and (pointer:fine){.card:not([aria-pressed=true]):hover{transform:translateY(-3px);border-color:#3a2a20;box-shadow:0 16px 30px -16px rgba(0,0,0,.75),0 6px 14px -10px rgba(0,0,0,.5)}}
.card[aria-pressed=true]{border-color:var(--o);background:#271914}
.card strong{display:block;font-size:clamp(21px,2vw,28px);letter-spacing:-.04em}
.card small{display:block;font-size:13px;color:var(--m);text-align:left}
.card b{display:block;border-top:1px solid var(--line);padding-top:10px;margin-top:10px;font-size:17px;color:var(--t)}
.card[aria-pressed=true] small.on,.card[aria-pressed=true] .pb{color:#e8592b}
.card .d{height:16px;display:flex;align-items:flex-end;gap:2px;margin-bottom:10px}.card .d span{width:4px;border-radius:1px;background:#3a352e}.card .d span.on{background:var(--o)}
.card .dot{position:absolute;inset:14px 12px auto auto;border:2px solid #716c65;background:none;width:18px;height:18px;border-radius:50%;transition:border-color .2s,background .2s}
.card[aria-pressed=true] .dot{background:var(--o);border-color:var(--o);box-shadow:inset 0 0 0 3px #271914}
/* duration / toggle segmented control (one unified style) */
.choose{padding:16px 0;border-top:1px solid var(--line);font-size:16px;display:flex;align-items:center;justify-content:space-between;gap:14px}
#dur,.switch{display:flex;gap:4px;padding:4px;background:#0e0d0c;border:1px solid var(--line);border-radius:var(--r-sm);width:max-content;max-width:100%}
#dur button,.switch button{min-height:44px;font-size:14px;border-radius:8px;padding:0 15px;color:var(--m);font-weight:600}
#dur button[aria-pressed=true],.switch button[aria-pressed=true]{background:#3a2a21;color:#e8592b}
/* calendar */
#cal{padding:10px 14px 14px;background:#100f0e;border-radius:14px;border:1px solid var(--line)}
#cal .flex button{font-size:24px;width:44px;height:42px;border-radius:9px}
#cal .flex button:disabled{opacity:.35}
#cal b{font-size:16px;text-transform:capitalize}
#days{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;column-gap:0;row-gap:4px}
#days span{font-size:13px;color:#aca69e;padding:5px 0}
#days button{min-height:44px;font-size:15px;border-radius:6px}
#days button:disabled{opacity:.3;cursor:default}
#days .in,#days .end{border:0;border-radius:0;margin:0;width:100%;background:#49291c;color:#fff;opacity:1}
#days .end{background:var(--o);font-weight:700}
#days .first{border-radius:8px 0 0 8px}#days .last{border-radius:0 8px 8px 0}
.result{margin-top:14px;font-size:15px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.avail{margin-top:10px;font-size:14px;min-height:18px}
/* upload — same drop zone + checks as politine */
.drop{position:relative;border:1.5px dashed #716c65;border-radius:var(--r-sm);padding:26px 16px;text-align:center;color:var(--m);cursor:pointer;background:#1c1915;transition:border-color .15s,background .15s}
.drop:hover{border-color:#8a8276;color:var(--t)}.drop.on{border-color:var(--o);background:#2a1a12;color:var(--t)}
.drop .dz-ic{width:28px;height:28px;color:var(--o);margin:0 auto 8px;display:block}
.drop .dz-t{color:var(--t);font-weight:600;font-size:14px}.drop .dz-s{font-size:12px;margin-top:3px}
.drop.has{display:flex;align-items:center;gap:12px;text-align:left;padding:12px;border-style:solid;border-color:var(--line);background:var(--panel)}
.drop.has .fthumb{width:96px;height:32px;border-radius:5px;overflow:hidden;background:#000;flex:none}
.drop.has .fthumb img,.drop.has .fthumb video{width:100%;height:100%;object-fit:cover;display:block}
.drop.has .fmeta{min-width:0;flex:1}.drop.has .fmeta b{display:block;color:var(--t);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.drop.has .fmeta span{font-size:12px;color:var(--m)}
.drop.has .fswap{flex:none;color:var(--o);font-size:12px;font-weight:600}
.checks{margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;font-size:13px;color:var(--m)}.checks:empty{display:none}
.ck{display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}
.ck .ico{font-size:12px;font-weight:700;color:var(--m)}
.ck.ok .lbl2{color:var(--t)}
.ck.warn{color:#e0974a}.ck.warn .ico{color:#e0974a}
.ck.bad{color:var(--bad);font-weight:600}.ck.bad .ico{color:var(--bad)}
.err{color:var(--bad);font-size:12px;margin-top:4px;display:none}.err.show{display:block}
.prog{margin-top:12px;height:8px;border-radius:var(--pill);background:#241f1a;overflow:hidden;display:none}
.prog.show{display:block}
.prog i{display:block;height:100%;width:0;background:var(--o);transition:width .25s}
.progSt{margin-top:7px;font-size:13px;color:var(--m);min-height:16px}
.progSt:empty{display:none;margin:0}
/* preview panel (shot) */
.shot .art{position:relative;aspect-ratio:1.97;margin:16px 0 12px;border-radius:12px;overflow:hidden;background:#000}
.shot .art img{width:100%;height:100%;object-fit:cover;display:block}
.shot .art .sk{position:absolute;inset:0;display:grid;place-items:center;color:var(--m);font-size:13px;background:#14110e}
.shot .art .sk.off{display:none}
#stripe{display:grid;grid-template-columns:1fr 2fr;aspect-ratio:3;margin:16px 0 4px;position:relative;background:#100f0e;isolation:isolate;border-radius:var(--r-sm);overflow:hidden;border:1px solid var(--line)}
#stripe>div{display:grid;place-items:center;font-size:13px;color:var(--m)}
#stripe:before{content:'';position:absolute;inset:3.3% 1.1%;border:1px dashed #6b645b}
#stripe:after{content:'';position:absolute;inset:0 auto 0 30%;width:6.6667%;background:rgba(232,89,43,.26);border-inline:1.5px solid var(--o)}
#stripe canvas{width:100%;height:100%;position:absolute;inset:0;z-index:-1;object-fit:cover}
#stripe.loaded>div{visibility:hidden}
.legend{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;color:var(--m)}
.legend small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* summary — same as politine .sum */
.sum .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.sum .hd h3{margin:0;font-size:15px;font-weight:600}
.priceline{display:flex;align-items:baseline;gap:8px}.priceline b{font-size:27px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.priceline span{color:var(--m);font-size:14px}
.eq{color:var(--o);font-size:13px;margin-top:2px}
.rows{margin-top:12px;border-top:1px solid var(--line)}
.rows .row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line);font-size:13px}.rows .row:first-child{border-top:0}
.rows .row span{color:var(--m)}.rows .row b{font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
.tot{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border-top:1px solid var(--line);padding-top:12px;margin-top:4px}.tot span{font-size:14px}.tot b{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}
/* quote + bill */
.billrow{display:flex;align-items:center;justify-content:space-between;font-size:15px;color:var(--m);margin-top:12px;gap:10px}
.billrow b{color:var(--t);text-align:right;font-weight:600}
.billrow.total{border-top:1px solid var(--line);padding-top:12px;margin-top:14px}
.billrow.total b{font-size:24px;letter-spacing:-.5px}
.quote .btn,.billing .btn{width:100%;margin-top:16px}
.quote>small{display:block;text-align:center;margin-top:12px;font-size:13px;color:var(--m)}
/* buttons */
.btn{display:inline-flex;justify-content:center;align-items:center;gap:10px;border:1px solid #575451;border-radius:var(--r-sm);font-weight:700;letter-spacing:-.01em;background:#191817;color:#fff;padding:0 20px;font-size:16px;min-height:52px}
.btn:hover{color:#fff}
.btn.fill{background:var(--o);border-color:var(--o);color:#2a1206}
.btn.fill:hover{background:#ff6a3a}
.btn:disabled{opacity:.45;cursor:not-allowed}
/* billing form */
.billing .switch{margin:18px 0}
/* buyer-type toggle — same as politine .who */
.who{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border:1px solid var(--line);border-radius:12px;background:#141210;margin:18px 0}
.who button{border:0;background:transparent;color:var(--m);font-weight:600;font-size:14px;padding:9px;border-radius:9px;line-height:1.25}
.who button[aria-pressed=true],.who button.on{background:#2a2520;color:var(--t)}
.who button:hover{color:var(--t)}
.inputs{display:grid;grid-template-columns:1fr 1fr;gap:14px}
label{min-width:0;font-size:14px;color:var(--m);display:block}
label.wide{grid-column:1/-1}
label>span{display:block}
input,textarea,select{width:100%;margin-top:6px;min-height:44px;background:#0e0d0c;border:1px solid #403a35;border-radius:var(--r-sm);padding:10px;font:inherit;color:#fff}
textarea{min-height:64px;resize:vertical}
input:focus,textarea:focus,select:focus{border-color:var(--o);outline:none;box-shadow:0 0 0 3px rgba(232,89,43,.16)}
input.bad,input.bad:focus{border-color:var(--bad);box-shadow:0 0 0 3px rgba(207,90,76,.18)}
input:-webkit-autofill,input:-webkit-autofill:focus{-webkit-text-fill-color:#fff;-webkit-box-shadow:0 0 0 40px #0e0d0c inset,0 0 0 3px rgba(232,89,43,.16);caret-color:#fff}
.box details{padding:14px 0 0;border:none}
.box details summary{cursor:pointer;list-style:none;font-weight:600;font-size:15px;color:#e8592b;display:flex;gap:8px}
.box details summary::-webkit-details-marker{display:none}
.box details summary:after{content:'+';color:var(--o)}
.box details[open] summary:after{content:'−'}
.agree{display:flex;gap:10px;margin:16px 0;align-items:flex-start;color:var(--t);font-size:14px;line-height:1.4}
.agree input{flex-shrink:0;width:18px;height:18px;min-height:18px;margin:2px 0 0;accent-color:var(--o)}
#final{border-top:1px solid var(--line);margin-top:20px;padding-top:20px;display:grid;gap:4px}
#final h3{font-size:18px}
#final .who{color:var(--m);font-size:14px;margin:0 0 6px}
.msg{font-size:14px;margin-top:10px}
.msg .need{color:var(--m)}.msg.bad{color:var(--bad)}.msg.ok{color:var(--ok)}
.promo{display:flex;gap:8px;align-items:flex-end;margin-top:14px}
.promo label{flex:1}
.promo button{min-height:44px;border:1px solid var(--line);border-radius:var(--r-sm);padding:0 16px;color:#e8592b;font-weight:600}
/* done screen */
#done{display:none}
#done.show{display:block}
#portal.paying .grid,#portal.paying .modes,#portal.paying #backLink,#portal.paying .foot{display:none}
.badge{display:inline-block;font-size:12px;font-weight:700;padding:4px 11px;border-radius:var(--pill);background:#2a2620;color:var(--m);letter-spacing:.02em}
.badge.ok{background:#12301f;color:var(--ok)}
.done-acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.done-acts .btn{width:auto;flex:1;min-width:160px}
.foot{display:flex;align-items:center;gap:16px 22px;flex-wrap:wrap;margin-top:44px;padding:26px 0 72px;border-top:1px solid var(--line);font-size:14px}
.foot .logo{margin-right:auto}
.foot a:not(.logo):hover{color:#ffab84}
.hide,[hidden]{display:none!important}
/* dialogs */
dialog{background:var(--panel);color:var(--t);border:1px solid var(--line);border-radius:14px;padding:12px}
dialog::backdrop{background:rgba(0,0,0,.72)}
dialog .dh{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
dialog .dh span{font-size:13px;color:var(--m)}
dialog .x{background:none;border:0;color:var(--m);font-size:22px;line-height:1;padding:0 4px;cursor:pointer}
dialog .x:hover{color:var(--t)}
#zoom{width:min(95%,1100px);max-width:1100px;border:1px solid var(--line)}
#zoom img{width:100%;display:block;border-radius:9px;background:var(--bg)}
.shot .ex{position:absolute;top:12px;right:12px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;background:rgba(14,13,12,.62);border:1px solid var(--line);border-radius:9px;color:var(--t);cursor:pointer}
.shot .ex:hover{background:rgba(14,13,12,.85)}
.art{cursor:zoom-in}
/* address autocomplete (Postit.lt) */
.acbox{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:30;background:#1c1915;border:1px solid var(--line);border-radius:var(--r-sm);overflow:hidden auto;max-height:260px;box-shadow:0 18px 40px -16px rgba(0,0,0,.8)}
.acit{display:block;width:100%;text-align:left;padding:10px 12px;background:none;border:0;border-bottom:1px solid var(--line);color:var(--t);font-size:14px;cursor:pointer;min-height:44px}
.acit:last-child{border-bottom:0}
.acit span{display:block;color:var(--m);font-size:12px;margin-top:1px}
.acit:hover,.acit.on{background:#271914;color:var(--t)}
.acattr{display:block;margin-top:5px;font-size:11px}.acattr a{color:var(--m)}.acattr a:hover{color:#ffab84}
/* ---- responsive ---- */
@media(min-width:901px) and (max-height:760px){aside{position:static;max-height:none}.box{padding:18px}}
@media(max-width:900px){
.grid,.left,aside{display:contents}
#portal{display:flex;flex-direction:column;gap:14px}
.wrap{width:92%}
aside{position:static}
#plan{order:1}.quote{order:2}#upload{order:3}.shot{order:4}.billing{order:5}.foot{order:6}
.box{padding:16px}
.box h3{font-size:19px}
.choose{display:block}
#dur{width:100%;margin-top:10px}#dur button{flex:1;padding:0 2px}
#days button{min-height:46px}
.inputs{grid-template-columns:1fr}
.shot .switch{width:100%}.shot .switch button{flex:1}
.done-acts .btn{flex:1 1 100%}
}
@media(max-width:600px){
header{height:56px}
.heading{flex-direction:column;align-items:flex-start;gap:8px;padding:20px 0 14px}
.heading h1{font-size:clamp(26px,8vw,34px)}
#backLink{padding:0}
.modes{width:100%;margin:14px 0 16px}
.modes a{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;text-align:center;min-height:52px;padding:10px 8px;font-size:14px}
.options{grid-template-columns:1fr 1fr;gap:8px}
.card{padding:14px 14px}.card strong{font-size:22px}.card small{font-size:12px}.card b{font-size:16px}
.card .dot{inset:12px 10px auto auto;width:16px;height:16px}
.result{font-size:14px}
.billrow.total b{font-size:21px}
}
@media(max-width:430px){
.options{grid-template-columns:1fr}
.card{padding:14px 16px}.card strong{font-size:24px}
}
</style>
</head>`;
