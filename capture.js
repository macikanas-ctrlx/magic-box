const puppeteer = require('puppeteer');
const BASE = 'https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9';
const labels = ["Apžvalga","Kalendorius","Kampanijos","Klipai","Kainų monitorius","Klientai / CRM","Finansai","Ataskaitos","Komunikacija","Politinė reklama","Ekrano valdymas","Nustatymai"];
const slug = s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
(async () => {
  const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
  const page = await browser.newPage();
  await page.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text());});
  await page.goto(BASE, {waitUntil:'networkidle2', timeout:60000});
  await new Promise(r=>setTimeout(r,2000));
  for(let i=0;i<labels.length;i++){
    const lab=labels[i];
    const clicked = await page.evaluate((lab)=>{
      const btns=[...document.querySelectorAll('#nav button, #nav a')];
      const b=btns.find(x=>(x.textContent||'').trim()===lab);
      if(b){b.click();return true;} return false;
    }, lab);
    await new Promise(r=>setTimeout(r,1400));
    const fn='shots/'+String(i+1).padStart(2,'0')+'-'+slug(lab)+'.png';
    await page.screenshot({path:fn, fullPage:true});
    // measure horizontal overflow
    const ov = await page.evaluate(()=>{
      const de=document.documentElement;
      return {sw:de.scrollWidth, cw:de.clientWidth, over: de.scrollWidth>de.clientWidth+1};
    });
    console.log((clicked?'OK ':'MISS ')+fn+'  overflowX='+ov.over+' (sw='+ov.sw+'/cw='+ov.cw+')');
  }
  if(errs.length){console.log('--- JS ERRORS ---'); [...new Set(errs)].slice(0,15).forEach(e=>console.log(e));}
  else console.log('--- no JS errors ---');
  await browser.close();
})().catch(e=>{console.error('ERR', e.message); process.exit(1);});
