const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 const r=await p.evaluate(()=>{const h=document.querySelector('#view h1,h1');return {h1:h?getComputedStyle(h).fontSize:null};});
 console.log('h1 size='+JSON.stringify(r));
 await p.screenshot({path:'shots/header-compact.png'});
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
