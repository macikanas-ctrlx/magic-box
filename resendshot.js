const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Komunikacija');x&&x.click();});
 await new Promise(r=>setTimeout(r,1200));
 const el=await p.$('.mailCard');
 if(el) await el.screenshot({path:'shots/resend-card.png'}); else await p.screenshot({path:'shots/resend-card.png'});
 console.log('ok');
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
