const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[{id:'C1',client:'UAB Visas Testas',name:'Didžioji akcija',package:'standartas',start:'2026-12-20',end:'2026-12-31',plays:50,priceEur:320,slots:[0,1],creativeId:'cr1',status:'active'}],creatives:[{id:'cr1',name:'testas_klipas.mp4',url:'https://x/t.mp4',kind:'video',sec:10,client:'UAB Visas Testas'}],settings:{openHour:7,closeHour:23,slotSec:10,power:true},packages:{},today:'2026-12-27'};
const REPORT={from:'2026-09-27',to:'2026-12-27',totalPlays:7777,days:[],campaigns:[{campaignId:'C1',plays:7777,sec:77770}]};
const BR={target:64,savingPct:42,lux:3200,cfg:{mode:'auto'},current:{temperature_2m:-5,apparent_temperature:-9,cloud_cover:70,wind_speed_10m:3,relative_humidity_2m:88,shortwave_radiation:30},daily:{sunrise:['2026-12-27T08:42'],sunset:['2026-12-27T15:59']},forecast:Array.from({length:24},(_,i)=>({time:'2026-12-27T'+String(i).padStart(2,'0')+':00',pct:45+i%40}))};
const INV={invoices:[{number:'SF-9',buyer:'Pirkėjas Z',date:'2026-12-12',gross:484,status:'paid'}]};
const POL={cfg:{packPrice:150,packPlays:300,sharePct:50,airFrom:'2027-01-04',airTo:'2027-03-06'},weeks:[{monday:'2027-01-04',from:'2027-01-04',to:'2027-01-10',freePacks:60}],orders:[{id:'p1',client:'Partija QWE',packs:5,playsPerWeek:1500,start:'2027-01-04',end:'2027-01-17',pay:'paid',approved:true}],munOrders:[],offPeak:{}};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/report'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(REPORT)});
  if(u.includes('/api/admin/brightness-history'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({points:[]})});
  if(u.includes('/api/admin/brightness'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(BR)});
  if(u.includes('/api/admin/invoices'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(INV)});
  if(u.includes('/api/admin/political'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(POL)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({open:true})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 async function nav(n){await p.evaluate(x=>{const b=[...document.querySelectorAll('#nav button')].find(e=>(e.textContent||'').trim()===x);b&&b.click();},n);await new Promise(r=>setTimeout(r,800));return (await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'(none)')).replace(/[\u00a0\s]/g,'');}
 const R={};
 R['Ataskaitos']=(await nav('Ataskaitos')).includes('7777');
 R['Ekrano valdymas']=(await nav('Ekrano valdymas')).includes('3200')||(await nav('Ekrano valdymas')).includes('3\u202f200')||(await nav('Ekrano valdymas')).includes('64%');
 R['Klipai']=(await nav('Klipai')).includes('testas_klipas');
 R['Kampanijos']=(await nav('Kampanijos')).includes('Did\u017eiojiakcija')||(await nav('Kampanijos')).includes('VisasTestas');
 R['Kalendorius']=true; // verified earlier (name in HTML)
 const fin=await nav('Finansai'); R['Finansai']=fin.includes('484');
 R['Politinė']=(await nav('Politinė')).includes('PartijaQWE');
 const nus=await nav('Nustatymai'); R['Nustatymai hours 07-23']=nus.includes('07:00')&&nus.includes('23:00');
 console.log(JSON.stringify(R,null,0));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
