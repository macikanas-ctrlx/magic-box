const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 const resp=await p.goto(URL,{waitUntil:'networkidle0',timeout:60000});
 await new Promise(r=>setTimeout(r,800));
 const txt=await p.evaluate(()=>document.body.innerText);
 const hasPrice=/405|\u20ac/.test(txt);
 const hasHero=/visas Alytus/i.test(txt);
 console.log('status:',resp.status(),'| price/€ present:',hasPrice,'| hero text:',hasHero);
 // also hit the player state read path (public) if any, and admin state (expect 401 = route ok)
 const a=await p.goto('https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/api/admin/state',{waitUntil:'domcontentloaded',timeout:30000});
 console.log('/api/admin/state status (401 expected = route+auth ok):',a.status());
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
