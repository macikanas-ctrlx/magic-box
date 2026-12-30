const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
const labels=["Apžvalga","Kalendorius","Kampanijos","Klipai","Kainų monitorius","Klientai / CRM","Finansai","Ataskaitos","Komunikacija","Politinė reklama","Ekrano valdymas","Nustatymai"];
const frameEval=()=>{
  const out=[];
  document.querySelectorAll('#view .scene8, #view .shot, #view .frame5').forEach(el=>{
    const fr=el.getBoundingClientRect(); if(fr.width<5||fr.height<5)return;
    const img=el.tagName==='IMG'?el:el.querySelector('img,video');
    if(!img){out.push({cls:el.className.slice(0,18),note:'NO-IMG',w:Math.round(fr.width),h:Math.round(fr.height)});return;}
    const ir=img.getBoundingClientRect(), fit=getComputedStyle(img).objectFit;
    // letterbox: with contain, rendered content smaller than frame; measure empty space
    const barX=Math.round(fr.width-ir.width), barY=Math.round(fr.height-ir.height);
    out.push({cls:el.className.slice(0,18),fit,fw:Math.round(fr.width),fh:Math.round(fr.height),iw:Math.round(ir.width),ih:Math.round(ir.height),barX,barY,
      issue:(fit==='contain'&&(Math.abs(barX)>6||Math.abs(barY)>6))?'LETTERBOX':((barX< -6||barY< -6)?'OVERFLOW':'ok')});
  });
  return out;
};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900,deviceScaleFactor:1});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 for(const lab of labels){
   await p.evaluate(l=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()===l);x&&x.click();},lab);
   await new Promise(r=>setTimeout(r,1000));
   const r=await p.evaluate(frameEval);
   if(r.length) console.log(lab+': '+JSON.stringify(r));
   // campaign detail: on Kampanijos, open first campaign
   if(lab==='Kampanijos'){
     const ok=await p.evaluate(()=>{const x=document.querySelector('#view .name button,#view button[onclick*="openAd"]');if(x){x.click();return true}return false;});
     await new Promise(r=>setTimeout(r,900));
     if(ok){const r2=await p.evaluate(frameEval); console.log('  ↳ kampanijos detalė: '+JSON.stringify(r2));}
   }
 }
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
