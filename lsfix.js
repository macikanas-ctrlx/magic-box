const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9';
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 // 1) land on origin
 await p.goto(BASE+'?cb='+Date.now(),{waitUntil:'domcontentloaded',timeout:60000});
 // 2) inject STALE v8 + malformed v9 to simulate his broken state
 await p.evaluate(()=>{try{localStorage.setItem('alytus-local-v8',JSON.stringify({locations:['Alytus'],stores:[{}]}));localStorage.setItem('alytus-local-v9',JSON.stringify({locations:['Alytus'],stores:[{}]}));}catch(e){}});
 // 3) reload with the stale data present
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto(BASE+'?cb='+Date.now(),{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,1800));
 const info=await p.evaluate(()=>({nav:document.querySelectorAll('#nav button').length,viewLen:(document.querySelector('#view')?document.querySelector('#view').innerText.length:-1)}));
 console.log('with stale localStorage -> navButtons:',info.nav,'| viewLen:',info.viewLen);
 console.log('pageerrors:',errs.slice(0,3));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
