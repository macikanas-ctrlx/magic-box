const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000});
 await new Promise(r=>setTimeout(r,1800));
 // open hamburger drawer
 await p.evaluate(()=>{const h=document.querySelector('#mobile5,[onclick*="menu"],.top button');h&&h.click();});
 await new Promise(r=>setTimeout(r,700));
 await p.screenshot({path:'shots/final-nav.png'});
 // klipai
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Klipai');x&&x.click();});
 await new Promise(r=>setTimeout(r,1000));
 await p.screenshot({path:'shots/final-klipai.png'});
 console.log('captured');
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
