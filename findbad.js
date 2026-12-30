const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const sel='#view .meter, #view .meter div, #view .legbar9, #view .legbar9 i, #view .spark5 i, #view .bars i, #view .seg8, #view .rplot i, #view .band, #view .planbar span';
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Ataskaitos');x&&x.click();});
 await new Promise(r=>setTimeout(r,1200));
 const r=await p.evaluate((sel)=>{const out=[];document.querySelectorAll(sel).forEach(e=>{const cs=getComputedStyle(e);if(cs.borderTopLeftRadius!=='0px'){out.push({tag:e.tagName,cls:e.getAttribute('class')||'(none)',parent:(e.parentElement&&e.parentElement.getAttribute('class'))||'',r:cs.borderTopLeftRadius,h:Math.round(parseFloat(cs.height))});}});return out;},sel);
 console.log(JSON.stringify(r,null,1));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
