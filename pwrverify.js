const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[],creatives:[],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-27'};
let screenOn=false; // start OFF
let toggleCalledWith=null;
function statusBody(){return {configured:true,power:{on:screenOn,online:true,detail:Array.from({length:15},(_,i)=>({name:(i+1)+'-x',on:screenOn})),stale:false,at:'2026-12-27T08:00'},schedule:{onHour:6,onMinute:30,offHour:0,offMinute:0},lastAction:{on:screenOn,via:'kompas'},kompas:{fresh:true,mode:'lan',relayCount:15}};}
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url(),m=req.method();
  if(u.includes('/api/tuya/toggle')){try{toggleCalledWith=JSON.parse(req.postData()||'{}');}catch(e){}screenOn=!!(toggleCalledWith&&toggleCalledWith.on);return req.respond({status:200,contentType:'application/json',body:JSON.stringify({ok:true,via:'kompas'})});}
  if(u.includes('/api/tuya/status'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(statusBody())});
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[],points:[],totalPlays:0,days:[],invoices:[],weeks:[],orders:[]})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 // go to Ekrano valdymas, then the Maitinimas tab (page 11)
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>/Ekrano valdymas|Ry\u0161kumas/.test((b.textContent||'').trim()));x&&x.click();});
 await new Promise(r=>setTimeout(r,700));
 await p.evaluate(()=>{const t=[...document.querySelectorAll('#view .tabs9 button, #view button')].find(b=>/Maitinim/.test(b.textContent||''));t&&t.click();});
 await new Promise(r=>setTimeout(r,900));
 let t=(await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'')).replace(/[\u00a0\s]/g,'');
 console.log('shows real state Išjungtas:', t.includes('I\u0161jungtas'));
 console.log('shows 15 relays (0/15):', t.includes('0/15')||t.includes('/15'));
 console.log('shows Kompas agentas prijungtas:', /Kompasagentasprijungtas/.test(t));
 console.log('shows schedule 06:30:', t.includes('06:30'));
 console.log('has Įjungti ekraną button:', t.includes('\u012ejungtiekran\u0105'));
 // click the toggle (Įjungti ekraną)
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#view button')].find(x=>/\u012ejungti ekran|Įjungti ekran/.test(x.textContent||''));b&&b.click();});
 await new Promise(r=>setTimeout(r,1400));
 t=(await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'')).replace(/[\u00a0\s]/g,'');
 console.log('toggle POSTed on=true:', toggleCalledWith&&toggleCalledWith.on===true);
 console.log('after toggle shows Įjungtas:', t.includes('\u012ejungtas')&&!t.includes('I\u0161jungtas'));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
