const puppeteer=require('puppeteer');
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 const r=await p.goto('https://3dalytus.lt/api/cron/power?cb='+Date.now(),{waitUntil:'domcontentloaded',timeout:90000});
 console.log('cron/power:',r.status(),(await p.evaluate(()=>document.body.innerText)).slice(0,220));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
