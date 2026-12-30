const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const labels=["Apžvalga","Kalendorius","Kampanijos","Klipai","Kainų monitorius","Klientai / CRM","Finansai","Ataskaitos","Komunikacija","Politinė reklama","Ekrano valdymas","Nustatymai"];
const sel='#view .meter, #view .meter div, #view .legbar9, #view .legbar9 i, #view .spark5 i, #view .bars i, #view .seg8, #view .rplot i, #view .band, #view .planbar span';
async function run(p,tag){
 const bad={};
 for(const lab of labels){
   await p.evaluate(l=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()===l);x&&x.click();},lab);
   // calendar subtabs for bands
   await new Promise(r=>setTimeout(r,800));
   if(lab==='Kalendorius'){await p.evaluate(()=>{const x=[...document.querySelectorAll('#view button,#view a')].find(b=>(b.textContent||'').trim()==='Kampanijų juostos');x&&x.click();});await new Promise(r=>setTimeout(r,700));}
   const r=await p.evaluate((sel)=>{const out={};document.querySelectorAll(sel).forEach(e=>{const r=getComputedStyle(e).borderTopLeftRadius;if(r!=='0px'){const k=e.className.split(' ')[0]+':'+r;out[k]=(out[k]||0)+1;}});return out;},sel);
   Object.keys(r).forEach(k=>bad[lab+' '+k]=(bad[lab+' '+k]||0)+r[k]);
 }
 const keys=Object.keys(bad);
 console.log(tag+': '+(keys.length?('NON-ZERO RADIUS -> '+keys.join(', ')):'all indicators flat (0px) ✓'));
}
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const d=await b.newPage(); await d.setViewport({width:1280,height:900,deviceScaleFactor:1});
 await d.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 await run(d,'DESKTOP'); await d.close();
 const m=await b.newPage(); await m.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await m.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 await run(m,'MOBILE'); await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
