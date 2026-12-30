const puppeteer=require('puppeteer');
const URL='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9?cb='+Date.now();
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:900});
 const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR: '+e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text());});
 await p.goto(URL,{waitUntil:'networkidle2',timeout:60000}); await new Promise(r=>setTimeout(r,2000));
 const info=await p.evaluate(()=>({navCount:document.querySelectorAll('#nav button').length, viewLen:(document.querySelector('#view')?document.querySelector('#view').innerText.length:-1), flag:(document.querySelector('#dataflag9')?document.querySelector('#dataflag9').innerText:'')}));
 console.log('navButtons:',info.navCount,'| viewLen:',info.viewLen,'| flag:',info.flag);
 console.log('errors:'); errs.slice(0,8).forEach(e=>console.log(' ',e));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
