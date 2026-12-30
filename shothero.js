const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();await p.setViewport({width:1440,height:820,deviceScaleFactor:1.5});
 await p.goto(URL,{waitUntil:'networkidle0',timeout:60000});
 await new Promise(r=>setTimeout(r,1500));
 await p.screenshot({path:'/tmp/shot_hero.png'});
 console.log('done');await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
