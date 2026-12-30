const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[],creatives:[],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-26'};
const INV={invoices:[
 {number:'SF-2026-014',buyer:'UAB Vilkas',date:'2026-12-10',net:264.46,vat:55.54,gross:320.00,status:'paid',url:'https://x/sf14.pdf'},
 {number:'SF-2026-015',buyer:'MB Žara',date:'2026-12-18',net:132.23,vat:27.77,gross:160.00,status:'overdue',url:'https://x/sf15.pdf'}
],totals:{},groups:[]};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/invoices'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(INV)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[],points:[],totalPlays:0,days:[]})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 // Finansai section, then invoices sub-tab. Navigate to Finansai first.
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Finansai');x&&x.click();});
 await new Promise(r=>setTimeout(r,800));
 // click the 'Sąskaitos'/invoices tab if present
 await p.evaluate(()=>{const t=[...document.querySelectorAll('#view .tabs9 button, #view button')].find(b=>/S\u0105skait|S\u0105skaitos/.test(b.textContent||''));t&&t.click();});
 await new Promise(r=>setTimeout(r,800));
 const t=(await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'')).replace(/[\u00a0\s]/g,'');
 console.log('shows SF-2026-014:', t.includes('SF-2026-014'));
 console.log('shows buyer UAB Vilkas:', t.includes('UABVilkas'));
 console.log('shows overdue (Vėluoja):', t.includes('V\u0117luoja'));
 console.log('shows gross 320:', t.includes('320'));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
