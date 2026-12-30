const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const labels=["Apžvalga","Kalendorius","Kampanijos","Klipai","Kainų monitorius","Klientai / CRM","Finansai","Ataskaitos","Komunikacija","Politinė reklama","Ekrano valdymas","Nustatymai"];
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 for(const lab of labels){
   await p.evaluate(l=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()===l);x&&x.click();},lab);
   await new Promise(r=>setTimeout(r,900));
   const r=await p.evaluate(()=>{
     const nb=document.getElementById('newButton');
     const vis=nb?(!nb.hidden && nb.getBoundingClientRect().width>2):null;
     const rhead=[...document.querySelectorAll('#view .rhead')].some(e=>e.getBoundingClientRect().height>2);
     return {cta: nb?(vis?('"'+nb.textContent.trim()+'"'):'hidden'):'none', rheadVisible:rhead};
   });
   console.log(lab.padEnd(18)+' CTA='+r.cta+(r.rheadVisible?'  ⚠ RHEAD VISIBLE':''));
 }
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
