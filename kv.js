const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#nav button')].find(n=>(n.textContent||'').trim()==='Kainų monitorius');b&&b.click();});
 await new Promise(r=>setTimeout(r,1200));
 const r=await p.evaluate(()=>({h:document.documentElement.scrollHeight,folds:[...document.querySelectorAll('#view .fold9 summary')].map(s=>s.textContent.trim())}));
 console.log('Kainų monitorius: height='+r.h+'px  folds='+JSON.stringify(r.folds));
 await p.screenshot({path:'shots/kainos-folded.png',fullPage:true});
 // check Ataskaitos eterio format
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#nav button')].find(n=>(n.textContent||'').trim()==='Ataskaitos');b&&b.click();});
 await new Promise(r=>setTimeout(r,1100));
 const e=await p.evaluate(()=>{const els=[...document.querySelectorAll('#view .stat5')];const m=els.find(x=>/Eterio laikas/.test(x.textContent));return m?m.textContent.replace(/\s+/g,' ').trim():'?';});
 console.log('Ataskaitos Eterio laikas stat: '+e);
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
