const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
function hh(h){return (h<10?'0'+h:''+h);}
const fc=[];for(let i=0;i<24;i++){const h=(7+i)%24;const on=(h>=7&&h<23);fc.push({time:'2026-12-27T'+hh(h)+':00',pct:on?60:20});}
const BR={current:{temperature_2m:1,apparent_temperature:-3},forecast:fc,daily:{sunrise:['2026-12-27T08:45'],sunset:['2026-12-27T16:04']},target:56,lux:720,savingPct:56,cfg:{mode:'auto'}};
const STATE={ok:true,settings:{openHour:7,closeHour:23,slotSec:10},ads:[],clips:[]};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();await p.setViewport({width:1000,height:700,deviceScaleFactor:2});await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();const j=o=>req.respond({status:200,contentType:'application/json',body:JSON.stringify(o)});
   if(u.includes('/api/admin/state'))return j(STATE);
   if(u.includes('/api/admin/brightness-history'))return j({points:[]});
   if(u.includes('/api/admin/brightness'))return j(BR);
   if(u.includes('/api/admin/report'))return j({rows:[]});
   if(u.includes('/api/admin/status'))return j({ok:true});
   if(u.includes('/api/admin/invoices'))return j({invoices:[],totals:{},groups:{}});
   if(u.includes('/api/admin/political'))return j({cfg:{},weeks:[],orders:[]});
   if(u.includes('/api/tuya/status'))return j({configured:true,power:{on:false,detail:[]},schedule:{},kompas:{}});
   return req.continue();});
 await p.goto(URL,{waitUntil:'networkidle0',timeout:60000});
 await new Promise(r=>setTimeout(r,1500));
 const h=await p.evaluate(()=>{var v=document.getElementById('view');v.innerHTML='<div style="padding:24px;max-width:760px">'+box('Valdymas',['Pilna saulė 100','Prieblanda 25','Naktis 20'].map(function(t){var parts=t.split(' ');var lab=parts.slice(0,-1).join(' ');var val=parts[parts.length-1];return '<label>'+lab+'<b style="float:right">'+val+' %</b><input type="range" min="1" max="100" value="'+val+'"></label>';}).join('')+'<button class="btn primary">Išsaugoti ribas</button>',seg(['Automatinis','Rankinis'],0,'setMode'))+'</div>';if(window.fillRanges)fillRanges();return 1;});
 await new Promise(r=>setTimeout(r,300));
 await p.screenshot({path:'/tmp/shot_slider.png'});
 console.log('done');await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
