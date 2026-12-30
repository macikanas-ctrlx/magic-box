const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
async function check(vp,label){
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport(vp);
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1600));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Komunikacija');x&&x.click();});
 await new Promise(r=>setTimeout(r,1200));
 const r=await p.evaluate(()=>{
  const fills=[...document.querySelectorAll('.mailStat u')].map(e=>getComputedStyle(e).backgroundColor);
  const tracks=[...document.querySelectorAll('.mailStat i')].map(e=>({r:getComputedStyle(e).borderTopLeftRadius,h:getComputedStyle(e).height,bg:getComputedStyle(e).backgroundColor}));
  const leg=[...document.querySelectorAll('.legend5 i')].map(e=>getComputedStyle(e).borderTopLeftRadius);
  return {fills,tracks,leg};
 });
 const uniqFills=[...new Set(r.fills)];
 const badTrack=r.tracks.filter(t=>t.r!=='0px');
 console.log(label,'| mailStat u fills:',JSON.stringify(uniqFills),'(count',r.fills.length+')');
 console.log(label,'| track radius all 0:',badTrack.length===0,'| heights:',[...new Set(r.tracks.map(t=>t.h))],'| track bg:',[...new Set(r.tracks.map(t=>t.bg))]);
 console.log(label,'| legend5 radius:',[...new Set(r.leg)]);
 await b.close();
 return uniqFills.length<=1 && badTrack.length===0;
}
(async()=>{
 const d=await check({width:1280,height:900},'DESKTOP');
 const m=await check({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true},'MOBILE');
 console.log(d&&m?'\nGREEN: Resend bars unified + flat, desktop+mobile ✓':'\nNOT GREEN');
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
