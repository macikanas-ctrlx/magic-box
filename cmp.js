const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:430,height:900,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Kainų monitorius');x&&x.click();});
 await new Promise(r=>setTimeout(r,1200));
 await p.screenshot({path:'shots/cmp-kainos.png',fullPage:true});
 console.log('ok');
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
