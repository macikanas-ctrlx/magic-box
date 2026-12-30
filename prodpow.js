const puppeteer=require('puppeteer');
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 // landing still ok
 const l=await p.goto('https://3dalytus.lt/?cb='+Date.now(),{waitUntil:'networkidle0',timeout:60000});
 const t=await p.evaluate(()=>document.body.innerText);
 console.log('landing:',l.status(),'€:',/405|\u20ac/.test(t));
 // real end-to-end: cron/power writes power to Neon (prod Tuya configured)
 const r=await p.goto('https://3dalytus.lt/api/cron/power?cb='+Date.now(),{waitUntil:'domcontentloaded',timeout:90000});
 console.log('cron/power:',r.status(),(await p.evaluate(()=>document.body.innerText)).slice(0,160));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
