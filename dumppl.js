const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,2000));
 const info=await p.evaluate(()=>{
   try{
     const pl=playlist8();
     const bySeg=pl.map(s=>({name:(s.name||'').slice(0,14),sec:s.sec,clip:s.clip}));
     // sum by category via ad lookup
     const cat={}, byType={};
     let total=0;
     pl.forEach(s=>{ total+=s.sec; const a=(db.ads||[]).find(x=>x.name===s.name); const ty=a?a.type:'?'; byType[ty]=(byType[ty]||0)+s.sec; });
     return {segs:bySeg, total, byType};
   }catch(e){return {err:String(e)}}
 });
 console.log(JSON.stringify(info,null,1));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
