const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9';
const labels=["Apžvalga","Kalendorius","Kampanijos","Klipai","Kainų monitorius","Klientai / CRM","Finansai","Ataskaitos","Komunikacija","Politinė reklama","Ekrano valdymas","Nustatymai"];
const check=()=>{ // runs in page
 const de=document.documentElement;
 const over=de.scrollWidth>de.clientWidth+1?('OVERFLOWx sw'+de.scrollWidth):'';
 const ell=[],caps=new Set();
 for(const el of document.querySelectorAll('#view *, #view')){
   const cs=getComputedStyle(el),t=(el.textContent||'').trim();
   if(cs.textOverflow==='ellipsis'&&el.scrollWidth>el.clientWidth+1&&t)ell.push(t.slice(0,24));
   if(cs.textTransform==='uppercase'&&t&&el.children.length===0&&t.length<40)caps.add(t.slice(0,24));
   // element wider than viewport
 }
 // any element exceeding viewport width
 let wide=0;
 for(const el of document.querySelectorAll('#view *')){ if(el.getBoundingClientRect().right>de.clientWidth+2)wide++; }
 return {over,ell:[...new Set(ell)].slice(0,8),caps:[...caps].slice(0,8),wide};
};
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000});
 await new Promise(r=>setTimeout(r,1500));
 for(const lab of labels){
   await p.evaluate(l=>{const x=[...document.querySelectorAll('#nav button,#nav a')].find(b=>(b.textContent||'').trim()===l);if(x)x.click();},lab);
   await new Promise(r=>setTimeout(r,1100));
   const r=await p.evaluate(check);
   console.log(lab.padEnd(18)+' | wide='+r.wide+(r.over?' '+r.over:'')+(r.caps.length?' CAPS='+r.caps.join(','):'')+(r.ell.length?' ELLIP='+r.ell.join(','):''));
   // calendar subtabs
   if(lab==='Kalendorius'){
     for(const sub of['Kampanijų juostos','12 vietų']){
       const ok=await p.evaluate(s=>{const x=[...document.querySelectorAll('#view button,#view a')].find(b=>(b.textContent||'').trim()===s);if(x){x.click();return true}return false;},sub);
       await new Promise(r=>setTimeout(r,900));
       const r2=await p.evaluate(check);
       console.log(('  ↳ '+sub).padEnd(18)+' | '+(ok?'wide='+r2.wide:'NOTFOUND')+(r2.over?' '+r2.over:'')+(r2.caps.length?' CAPS='+r2.caps.join(','):'')+(r2.ell.length?' ELLIP='+r2.ell.join(','):''));
     }
   }
 }
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
