const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1180,height:900,deviceScaleFactor:1.4});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Kalendorius');x&&x.click();});
 await new Promise(r=>setTimeout(r,1000));
 await p.evaluate(()=>window.scrollTo(0,0));
 await p.screenshot({path:'shots/cal-tabs.png',clip:{x:0,y:0,width:1180,height:620}});
 console.log('ok');
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
