const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,2000));
 const r=await p.evaluate(()=>({ring:!!document.querySelector('.ring9'),segs:document.querySelectorAll('.ring9 circle').length,center:(document.querySelector('.dial5 strong')||{}).textContent}));
 console.log(JSON.stringify(r));
 const el=await p.$('.dial5');
 if(el) await el.screenshot({path:'shots/ring-closeup.png'});
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
