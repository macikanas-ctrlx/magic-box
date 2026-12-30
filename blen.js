const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 async function go(l){await p.evaluate(x=>{const b=[...document.querySelectorAll('#nav button')].find(n=>(n.textContent||'').trim()===x);b&&b.click();},l);await new Promise(r=>setTimeout(r,1200));}
 await go('Komunikacija');
 let h1=await p.evaluate(()=>document.documentElement.scrollHeight);
 let pager=await p.evaluate(()=>{const b=[...document.querySelectorAll('#view button')].find(x=>/Rodyti daugiau/.test(x.textContent));return b?b.textContent.trim():'NONE';});
 console.log('Komunikacija: pageHeight='+h1+'px  pager='+JSON.stringify(pager));
 await go('Politinė reklama');
 let h2=await p.evaluate(()=>document.documentElement.scrollHeight);
 console.log('Politinė: pageHeight='+h2+'px');
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
