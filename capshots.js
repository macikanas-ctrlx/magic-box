const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
async function grab(p,label,fn){
  await p.evaluate(l=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()===l);x&&x.click();},label);
  await new Promise(r=>setTimeout(r,1300));
  // report framing of preview imgs
  const info=await p.evaluate(()=>{
    const out=[];
    for(const sel of ['.scene8','#arena8','.frame5','.shot']){
      document.querySelectorAll(sel).forEach(el=>{
        const r=el.getBoundingClientRect(); if(r.width<5)return;
        const img=el.tagName==='IMG'?el:el.querySelector('img');
        const cs=getComputedStyle(el);
        const o={sel,w:Math.round(r.width),h:Math.round(r.height),parentW:Math.round((el.parentElement?el.parentElement.getBoundingClientRect().width:0))};
        if(img){const ir=img.getBoundingClientRect();o.imgW=Math.round(ir.width);o.imgH=Math.round(ir.height);o.fit=getComputedStyle(img).objectFit;o.src=(img.getAttribute('src')||'').slice(0,42);}
        o.gap = o.parentW - o.w; // >2 means side gaps
        out.push(o);
      });
    }
    return out;
  });
  await p.screenshot({path:fn,fullPage:true});
  console.log('== '+label+' ('+fn+') =='); console.log(JSON.stringify(info,null,0));
}
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 // DESKTOP
 const d=await b.newPage(); await d.setViewport({width:1440,height:900,deviceScaleFactor:1});
 await d.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 await grab(d,'Apžvalga','shots/dsk-apzvalga.png');
 await grab(d,'Ekrano valdymas','shots/dsk-ekrano.png');
 await d.close();
 // MOBILE
 const m=await b.newPage(); await m.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await m.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 await grab(m,'Apžvalga','shots/mob-apzvalga2.png');
 await grab(m,'Ekrano valdymas','shots/mob-ekrano2.png');
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
