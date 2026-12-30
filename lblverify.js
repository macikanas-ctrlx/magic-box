const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[{id:'C1',client:'UAB X',name:'X',package:'standartas',start:'2026-12-20',end:'2026-12-30',plays:10,priceEur:320,slots:[0],creativeId:'cr1',status:'active'}],creatives:[{id:'cr1',name:'x.mp4',url:'https://x/x.mp4',kind:'video',sec:10}],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-26'};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[],points:[],totalPlays:0,days:[],invoices:[]})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1500));
 async function nav(n){await p.evaluate(x=>{const b=[...document.querySelectorAll('#nav button')].find(e=>(e.textContent||'').trim()===x);b&&b.click();},n);await new Promise(r=>setTimeout(r,800));return (await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'(none)'));}
 const crm=await nav('Klientai / CRM');
 const crm2=crm==='(none)'?await nav('Klientai'):crm;
 console.log('CRM booted:',crm2!=='(none)','| CRM demo label:', /Demo · pardavim/.test(crm2));
 // campaigns still real (no breakage)
 const kamp=await nav('Kampanijos');
 console.log('Kampanijos still real (UAB X):', /UAB X|\bX\b/.test(kamp));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
