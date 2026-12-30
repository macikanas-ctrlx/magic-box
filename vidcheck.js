const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader']});
 const p=await b.newPage();await p.setViewport({width:1200,height:800});
 const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await p.goto(URL,{waitUntil:'networkidle0',timeout:60000});
 await new Promise(r=>setTimeout(r,4000));
 const st=await p.evaluate(()=>{var v=document.querySelector('.hero .bgv'),p=document.querySelector('.heroposter');return v?{paused:v.paused,ct:+v.currentTime.toFixed(2),ready:v.readyState,posterGone:p?p.classList.contains('gone'):'noposter',src:v.currentSrc.split('/').pop()}:'novideo';});
 console.log('video state:',JSON.stringify(st));
 console.log('console errors:',errs.slice(0,3));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
