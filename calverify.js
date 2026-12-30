const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[{id:'C1',client:'UAB Kalendorius Testas',name:'Gruodžio akcija',package:'standartas',start:'2026-12-22',end:'2026-12-28',plays:50,priceEur:320,slots:[0,1],creativeId:'cr1',status:'active'}],creatives:[{id:'cr1',name:'k.mp4',url:'https://x/k.mp4',kind:'video',sec:10}],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-26'};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[],points:[],totalPlays:0,days:[]})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Kalendorius');x&&x.click();});
 await new Promise(r=>setTimeout(r,1000));
 const t=(await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'')).replace(/[\u00a0\s]/g,'');
 console.log('Kalendorius shows real campaign:', t.includes('Gruod\u017eioakcija')||t.includes('UABKalendorius'));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
