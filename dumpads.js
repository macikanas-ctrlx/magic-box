const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,2000));
 const info=await p.evaluate(()=>{
   try{
     const t=today;
     const onair=(db.ads||[]).filter(a=>typeof over==='function'?over(a,t,t):true);
     const sample=(db.ads||[]).slice(0,10).map(a=>({name:(a.name||'').slice(0,16),type:a.type,state:a.state,hasSlots:!!(a.slots&&a.slots.length),slotsN:a.slots?a.slots.length:null,sec:a.sec,start:a.start,end:a.end,clip:!!a.clip}));
     let m=null; try{m=mix(t);}catch(e){m={err:String(e)}}
     return {today:t, totalAds:(db.ads||[]).length, onairN:onair.length, anyWithSlots:(db.ads||[]).some(a=>a.slots&&a.slots.length), sample, mix:m&&{p:m.p,u:m.u,available:m.available,left:m.left,adsN:m.ads?m.ads.length:null}};
   }catch(e){return {err:String(e)}}
 });
 console.log(JSON.stringify(info,null,1));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
