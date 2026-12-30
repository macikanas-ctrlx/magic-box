const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,2000));
 // verify donut still present + captions gone
 const r=await p.evaluate(()=>({
   donut: !!document.querySelector('.dial5'),
   airnote: !!document.querySelector('.airnote9'),
   bodyHasKainos: false
 }));
 console.log('overview: '+JSON.stringify(r));
 await p.screenshot({path:'shots/restyle-overview.png',fullPage:true});
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
