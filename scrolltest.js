const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9';
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000});
 await new Promise(r=>setTimeout(r,1500));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Kalendorius');x&&x.click();});
 await new Promise(r=>setTimeout(r,1000));
 for(const sub of['Kampanijų juostos','12 vietų']){
   await p.evaluate(s=>{const x=[...document.querySelectorAll('#view button,#view a')].find(b=>(b.textContent||'').trim()===s);x&&x.click();},sub);
   await new Promise(r=>setTimeout(r,900));
   const r=await p.evaluate(()=>{
     const lists=[...document.querySelectorAll('#view .list')];
     return lists.map(l=>{const cs=getComputedStyle(l);return{
       overflowX:cs.overflowX, sw:l.scrollWidth, cw:l.clientWidth,
       scrollable:(cs.overflowX==='auto'||cs.overflowX==='scroll')&&l.scrollWidth>l.clientWidth+1,
       clips:(cs.overflowX==='hidden'||cs.overflowX==='clip')&&l.scrollWidth>l.clientWidth+1
     };});
   });
   console.log(sub+': '+JSON.stringify(r));
 }
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
