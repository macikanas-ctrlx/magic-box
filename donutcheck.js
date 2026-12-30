const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,2200));
 // read rendered donut: central value + legend rows
 const r=await p.evaluate(()=>{
   const out={};
   const dial=document.querySelector('.air5 .dial5 strong[data-v], .dial5 strong');
   out.center = dial?dial.textContent.trim():null;
   const rows=[...document.querySelectorAll('.airleg9 .legrow9, .legrow9')].map(x=>x.textContent.replace(/\s+/g,' ').trim());
   out.legend=rows;
   return out;
 });
 console.log(JSON.stringify(r,null,1));
 // screenshot just the overview top region
 await p.screenshot({path:'shots/donut-fixed.png',fullPage:true});
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
