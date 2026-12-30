const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
// build 24h forecast starting 07:00; operating 07..22 inclusive (<23) get 50, off hours get 20 (the "floor" bug input)
function hh(h){return (h<10?'0'+h:''+h);}
const fc=[];for(let i=0;i<24;i++){const h=(7+i)%24;const on=(h>=7&&h<23);fc.push({time:'2026-12-27T'+hh(h)+':00',pct:on?50:20});}
const hist=[];for(let h=2;h<=9;h++){const on=(h>=7&&h<23);hist.push({t:'2026-12-27T'+hh(h)+':00',pct:on?(h===9?35:25):20});}
const BR={current:{temperature_2m:1,apparent_temperature:-3,cloud_cover:100,shortwave_radiation:6,wind_speed_10m:16.6,relative_humidity_2m:85},forecast:fc,daily:{sunrise:['2026-12-27T08:45'],sunset:['2026-12-27T16:04']},target:56,lux:720,savingPct:56,cfg:{mode:'auto'}};
const STATE={ok:true,settings:{openHour:7,closeHour:23,slotSec:10},ads:[],clips:[]};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();const j=o=>req.respond({status:200,contentType:'application/json',body:JSON.stringify(o)});
   if(u.includes('/api/admin/state'))return j(STATE);
   if(u.includes('/api/admin/brightness-history'))return j({points:hist});
   if(u.includes('/api/admin/brightness'))return j(BR);
   if(u.includes('/api/admin/report'))return j({rows:[]});
   if(u.includes('/api/admin/status'))return j({ok:true});
   if(u.includes('/api/admin/invoices'))return j({invoices:[],totals:{},groups:{}});
   if(u.includes('/api/admin/political'))return j({cfg:{},weeks:[],orders:[]});
   if(u.includes('/api/tuya/status'))return j({configured:true,power:{on:false,online:true,detail:[]},schedule:{},lastAction:null,kompas:{}});
   return req.continue();});
 await p.goto(URL,{waitUntil:'networkidle0',timeout:60000});
 await new Promise(r=>setTimeout(r,1500));
 const res=await p.evaluate(()=>{
   var html=light();
   var re=/title="(\d{2}) · (\d+) %"/g,m,bad=[],on=[],off0=0;
   while((m=re.exec(html))){var h=+m[1],v=+m[2];var isOn=(h>=7&&h<23);
     if(!isOn){ if(v!==0) bad.push(h+'='+v); else off0++; }
     else on.push(h+'='+v);}
   return {bad,off0,onSample:on.slice(0,6),total:(html.match(/title="/g)||[]).length};
 });
 console.log('off-hours with non-zero (should be empty):',JSON.stringify(res.bad));
 console.log('off-hours correctly 0:',res.off0,'| operating sample:',JSON.stringify(res.onSample),'| total bars:',res.total);
 console.log(res.bad.length===0 && res.off0>0 ? 'GREEN ✓ off-hours render 0' : 'RED ✗');
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
