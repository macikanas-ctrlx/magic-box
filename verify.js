const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000});
 await new Promise(r=>setTimeout(r,2000));
 // 1) nav section headers: text-transform + text
 const nav=await p.evaluate(()=>{
   const els=[...document.querySelectorAll('#nav .section5, #nav small')];
   return els.map(e=>({t:(e.textContent||'').trim().slice(0,24),tt:getComputedStyle(e).textTransform}));
 });
 // 2) klipai file button
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Klipai');x&&x.click();});
 await new Promise(r=>setTimeout(r,1200));
 const file=await p.evaluate(()=>{
   const lbl=document.querySelector('#view .filebtn5');
   const inp=document.querySelector('#view input[type=file]');
   const inpVisible = inp ? (inp.getBoundingClientRect().width>5 && getComputedStyle(inp).position!=='absolute') : null;
   return {hasLabel:!!lbl, labelText:lbl?lbl.textContent.trim():null, inputHidden: inp? getComputedStyle(inp).position : 'noinput', inputVisible:inpVisible};
 });
 await p.screenshot({path:'shots/verify-klipai.png',fullPage:true});
 console.log('NAV headers:', JSON.stringify(nav));
 console.log('FILE btn:', JSON.stringify(file));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
