const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/api/cron/power?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 const r=await p.goto(URL,{waitUntil:'domcontentloaded',timeout:90000});
 const t=await p.evaluate(()=>document.body.innerText);
 console.log('status',r.status(),'body:',t.slice(0,200));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
