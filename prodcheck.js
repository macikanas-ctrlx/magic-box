const puppeteer=require('puppeteer');
const URL='https://3dalytus.lt/?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 const resp=await p.goto(URL,{waitUntil:'networkidle0',timeout:60000});
 const txt=await p.evaluate(()=>document.body.innerText);
 console.log('3dalytus.lt status:',resp.status(),'| €/405:',/405|\u20ac/.test(txt),'| hero:',/visas Alytus/i.test(txt));
 const a=await p.goto('https://3dalytus.lt/api/admin/state',{waitUntil:'domcontentloaded',timeout:30000});
 console.log('/api/admin/state:',a.status(),'(401 = ok)');
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
