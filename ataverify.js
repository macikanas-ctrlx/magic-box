const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
// Mocked authed admin data
const STATE={campaigns:[
 {id:'C1',client:'UAB Testas',name:'Testas vasara',package:'1800',start:'2026-12-01',end:'2026-12-31',plays:9999,priceEur:540,slots:[0,1,2],creativeId:'cr1',status:'active'},
 {id:'C2',client:'Alytaus savivaldybė',name:'Miesto info',package:'free',start:'2026-12-10',end:'2026-12-20',plays:0,priceEur:0,slots:[3],creativeId:'cr2',status:'active'}
],creatives:[{id:'cr1',name:'testas.mp4',url:'https://x/t.mp4',kind:'video',sec:10,client:'UAB Testas'}],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-26'};
const REPORT={from:'2026-09-25',to:'2026-12-26',totalPlays:4821,days:[],campaigns:[
 {campaignId:'C1',plays:4567,sec:45670,client:'UAB Testas',name:'Testas vasara',package:'1800'},
 {campaignId:'C2',plays:254,sec:2540,client:'Alytaus savivaldybė',name:'Miesto info',package:'free'}
]};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{
  const u=req.url();
  if(u.includes('/api/admin/state')) return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/report')) return req.respond({status:200,contentType:'application/json',body:JSON.stringify(REPORT)});
  req.continue();
 });
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Ataskaitos');x&&x.click();});
 await new Promise(r=>setTimeout(r,1400));
 const txt=await p.evaluate(()=>document.querySelector('#view').innerText);
 const hasTotal=/4\s?821|4821/.test(txt.replace(/\s/g,''))|| /4821/.test(txt.replace(/[^\d]/g,''));
 const flat=txt.replace(/[\u00a0\s]/g,'');
 console.log('contains 4821 (real total plays):', flat.includes('4821'));
 console.log('contains 4567 (C1 delivered):', flat.includes('4567'));
 console.log('contains 254 (C2 delivered):', flat.includes('254'));
 console.log('does NOT show planned 9999:', !flat.includes('9999'));
 console.log('--- sample ---'); console.log(txt.slice(0,260));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
