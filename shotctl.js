const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={ok:true,settings:{openHour:7,closeHour:23,slotSec:10},ads:[],clips:[]};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();await p.setViewport({width:1000,height:760,deviceScaleFactor:2});await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();const j=o=>req.respond({status:200,contentType:'application/json',body:JSON.stringify(o)});
   if(u.includes('/api/admin/state'))return j(STATE);
   if(u.includes('/api/admin/brightness'))return j({forecast:[],current:{},daily:{}});
   if(u.includes('/api/')||u.includes('/api/tuya'))return j({ok:true,invoices:[],points:[],weeks:[],orders:[],power:{detail:[]}});
   return req.continue();});
 await p.goto(URL,{waitUntil:'networkidle0',timeout:60000});
 await new Promise(r=>setTimeout(r,1200));
 await p.evaluate(()=>{document.getElementById('view').innerHTML=
  '<div style="padding:24px;max-width:620px">'+
  box('Formos valdikliai (testas)','<form class="form" style="display:grid;gap:14px">'+
   '<label>Objektas<select style="width:100%"><option>Alytus · Naujoji g. 52</option><option>Antras</option></select></label>'+
   '<label>Kitas kontaktas<input type="date" value="2026-12-25" style="width:100%"></label>'+
   '<label>Kiekis<input type="number" value="12" style="width:100%"></label>'+
   '<label>Tekstas<input type="text" value="Įrašyk..." style="width:100%"></label>'+
   '<label style="display:flex;gap:10px;align-items:center"><input type="checkbox" checked> Sutinku</label>'+
   '<button class="btn primary">Išsaugoti</button></form>')+'</div>';});
 await new Promise(r=>setTimeout(r,300));
 await p.screenshot({path:'/tmp/shot_ctl.png'});
 console.log('done');await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
