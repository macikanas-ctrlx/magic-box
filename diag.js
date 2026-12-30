const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 for(const lab of ['Ataskaitos','Komunikacija']){
   await p.evaluate(l=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()===l);x&&x.click();},lab);
   await new Promise(r=>setTimeout(r,900));
   const r=await p.evaluate(()=>{
     const nb=document.getElementById('newButton');
     return {page:page, type:typeof page, inList:[4,7,9,12,13,15].includes(page),
             nbHidden:nb?nb.hidden:'no-nb', nbHiddenAttr:nb?nb.getAttribute('hidden'):null,
             w:nb?Math.round(nb.getBoundingClientRect().width):null,
             disp:nb?getComputedStyle(nb).display:null};
   });
   console.log(lab+': '+JSON.stringify(r));
 }
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
