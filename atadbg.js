const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[{id:'C1',client:'UAB Testas',name:'Testas vasara',package:'1800',start:'2026-12-01',end:'2026-12-31',plays:9999,priceEur:540,slots:[0,1,2],creativeId:'cr1',status:'active'}],creatives:[{id:'cr1',name:'t.mp4',url:'https://x/t.mp4',kind:'video',sec:10}],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-26'};
const REPORT={from:'2026-09-25',to:'2026-12-26',totalPlays:4821,days:[],campaigns:[{campaignId:'C1',plays:4567,sec:45670}]};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text());});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/report'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(REPORT)});
  req.continue();});
 const resp=await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1500));
 const info=await p.evaluate(()=>({view:!!document.querySelector('#view'),nav:document.querySelectorAll('#nav button').length,bodyLen:document.body?document.body.innerText.length:-1,ids:[...document.querySelectorAll('[id]')].map(e=>e.id).slice(0,12)}));
 console.log('status',resp.status(),'info',JSON.stringify(info));
 console.log('errs',errs.slice(0,6));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
