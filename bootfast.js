const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 await p.goto(URL,{waitUntil:'domcontentloaded',timeout:60000});
 // poll how fast nav appears
 let t0=Date.now(),navAt=-1;
 for(let i=0;i<60;i++){const n=await p.evaluate(()=>document.querySelectorAll('#nav button').length);if(n>0){navAt=Date.now()-t0;break;}await new Promise(r=>setTimeout(r,50));}
 await new Promise(r=>setTimeout(r,2500));
 const fin=await p.evaluate(()=>({nav:document.querySelectorAll('#nav button').length,viewLen:(document.querySelector('#view')?document.querySelector('#view').innerText.length:-1)}));
 console.log('nav appeared after ~'+navAt+'ms from DOMready | final nav:',fin.nav,'viewLen:',fin.viewLen);
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
