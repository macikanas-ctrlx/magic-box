const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,2000));
 const r=await p.evaluate(()=>{
   // find the Eterio paskirstymas card
   const arts=[...document.querySelectorAll('#view article')];
   const card=arts.find(a=>/Eterio paskirstymas/.test(a.textContent));
   const leg=document.querySelector('.airleg9');
   return {
     legExists: !!leg,
     legRows: leg?[...leg.querySelectorAll('.legrow9')].map(x=>x.textContent.replace(/\s+/g,' ').trim()):null,
     cardText: card?card.textContent.replace(/\s+/g,' ').trim().slice(0,200):'NO CARD'
   };
 });
 console.log(JSON.stringify(r,null,1));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
