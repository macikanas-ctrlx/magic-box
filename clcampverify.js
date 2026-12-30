const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[{id:'C1',client:'UAB Žaibas',name:'Žaibo akcija',package:'standartas',start:'2026-12-01',end:'2026-12-31',plays:100,priceEur:320,slots:[0,1],creativeId:'cr1',status:'active'}],creatives:[{id:'cr1',name:'zaibas_reklama.mp4',url:'https://x/z.mp4',kind:'video',sec:10,client:'UAB Žaibas'},{id:'cr2',name:'bankas_statinis.jpg',url:'https://x/b.jpg',kind:'image',sec:10,client:'Bankas'}],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-26'};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[],points:[],totalPlays:0,days:[]})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 async function nav(name){await p.evaluate(n=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()===n);x&&x.click();},name);await new Promise(r=>setTimeout(r,900));return (await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'')).replace(/[\u00a0\s]/g,'');}
 const klipai=await nav('Klipai');
 console.log('Klipai shows real creative zaibas_reklama:', klipai.includes('zaibas_reklama'));
 console.log('Klipai shows real creative bankas_statinis:', klipai.includes('bankas_statinis'));
 const kamp=await nav('Kampanijos');
 console.log('Kampanijos shows real campaign Žaibo akcija:', kamp.includes('\u017daiboakcija')||kamp.includes('UAB\u017daibas'));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
