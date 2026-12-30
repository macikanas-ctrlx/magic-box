const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const STATE={campaigns:[],creatives:[],settings:{openHour:6,closeHour:22,power:true},packages:{},today:'2026-12-27'};
const POL={cfg:{packPrice:150,packPlays:300,sharePct:50,airFrom:'2027-01-04',airTo:'2027-03-06'},muni:{},weeks:[
 {monday:'2027-01-04',from:'2027-01-04',to:'2027-01-10',freePacks:40},
 {monday:'2027-01-11',from:'2027-01-11',to:'2027-01-17',freePacks:55}
],orders:[
 {id:'p1',client:'Partija ABC',email:'a@b.lt',packs:8,playsPerWeek:2400,start:'2027-01-04',end:'2027-01-24',pay:'paid',approved:true,rejected:false,cancelled:false},
 {id:'p2',client:'Kandidatas X',email:'x@y.lt',packs:3,playsPerWeek:900,start:'2027-01-11',end:'2027-01-17',pay:'pending',approved:false,rejected:false,cancelled:false}
],munOrders:[],offPeak:{}};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.setRequestInterception(true);
 p.on('request',req=>{const u=req.url();
  if(u.includes('/api/admin/state'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(STATE)});
  if(u.includes('/api/admin/political'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify(POL)});
  if(u.includes('/api/admin/'))return req.respond({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[],points:[],totalPlays:0,days:[],invoices:[]})});
  req.continue();});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>/Politin/.test((b.textContent||'').trim()));x&&x.click();});
 await new Promise(r=>setTimeout(r,1000));
 const t=(await p.evaluate(()=>document.querySelector('#view')?document.querySelector('#view').innerText:'(none)'));
 const f=t.replace(/[\u00a0\s]/g,'');
 console.log('booted:',t!=='(none)');
 console.log('real order Partija ABC:', f.includes('PartijaABC'));
 console.log('real order Kandidatas X:', f.includes('KandidatasX'));
 console.log('free packs 95 (40+55):', f.includes('95'));
 console.log('sold 11 (8+3):', f.includes('11'));
 console.log('status Apmokėta:', f.includes('Apmok\u0117ta'));
 console.log('window 2027-01-04:', f.includes('2027-01-04')||f.includes('01-04'));
 console.log('--- sample ---'); console.log(t.slice(0,220));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
