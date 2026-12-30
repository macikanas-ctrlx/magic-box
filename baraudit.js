const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const labels=["Apžvalga","Kalendorius","Kampanijos","Klipai","Kainų monitorius","Klientai / CRM","Finansai","Ataskaitos","Komunikacija","Politinė reklama","Ekrano valdymas","Nustatymai"];
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900,deviceScaleFactor:1});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 const seen={};
 for(const lab of labels){
   await p.evaluate(l=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()===l);x&&x.click();},lab);
   await new Promise(r=>setTimeout(r,900));
   const bars=await p.evaluate(()=>{
     const out=[];
     document.querySelectorAll('#view .meter, #view .legbar9, #view .segbar8').forEach(el=>{
       const cs=getComputedStyle(el);
       out.push(el.className.split(' ')[0]+'|h='+Math.round(parseFloat(cs.height))+'|bg='+cs.backgroundColor+'|r='+cs.borderTopLeftRadius);
     });
     return [...new Set(out)];
   });
   if(bars.length){bars.forEach(x=>seen[x]=(seen[x]||0)+1);console.log(lab+': '+bars.join('  '));}
 }
 console.log('--- DISTINCT bar styles across app ---');
 Object.keys(seen).forEach(k=>console.log('  '+k));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
