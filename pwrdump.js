const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[],creatives:[],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-27'};
function statusBody(){return {configured:true,power:{on:false,online:true,detail:Array.from({length:15},(_,i)=>({name:(i+1)+'-x',on:false})),stale:false,at:'2026-12-27T08:00'},schedule:{onHour:6,onMinute:30,offHour:0,offMinute:0},lastAction:{on:false,via:'kompas'},kompas:{fresh:true,mode:'lan',relayCount:15}};}
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/tuya/status'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(statusBody())});
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[],points:[],totalPlays:0,days:[],invoices:[],weeks:[],orders:[]})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>/Ekrano valdymas|Ry\u0161kumas/.test((b.textContent||'').trim()));x&&x.click();});
 await new Promise(r=>setTimeout(r,700));
 const tabs=await p.evaluate(()=>[...document.querySelectorAll('#view .tabs9 button, #view .segment button')].map(b=>b.textContent.trim()));
 console.log('tabs available:',JSON.stringify(tabs));
 await p.evaluate(()=>{const t=[...document.querySelectorAll('#view .tabs9 button, #view button')].find(b=>/Maitinim/.test(b.textContent||''));t&&t.click();});
 await new Promise(r=>setTimeout(r,900));
 const txt=await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'(none)');
 console.log('=== Maitinimas view ==='); console.log(txt.slice(0,500));
 const btns=await p.evaluate(()=>[...document.querySelectorAll('#view button')].map(b=>b.textContent.trim()).filter(Boolean));
 console.log('buttons:',JSON.stringify(btns));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
