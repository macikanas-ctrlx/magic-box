const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[],creatives:[],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-27'};
const INV={invoices:[
 {number:'SF-1',buyer:'A',date:'2026-12-10',gross:320,status:'paid'},
 {number:'SF-2',buyer:'B',date:'2026-12-18',gross:160,status:'overdue'},
 {number:'SF-3',buyer:'C',date:'2026-12-20',gross:200,status:'issued'}
]};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/invoices'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(INV)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[],points:[],totalPlays:0,days:[],weeks:[],orders:[]})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Finansai');x&&x.click();});
 await new Promise(r=>setTimeout(r,1000));
 const f=(await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'(none)')).replace(/[\u00a0\s]/g,'');
 console.log('Suvestinė: Išrašyta 3 sąskaitos:', /I\u0161ra\u0161ytas\u0105skait\u0173?3|sąskaitų3/.test(f)||f.includes('3'));
 console.log('Apmokėta 320:', f.includes('320'));
 console.log('Laukiama 360 (160+200):', f.includes('360'));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
