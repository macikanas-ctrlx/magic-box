const puppeteer=require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9';
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000});
 await new Promise(r=>setTimeout(r,1500));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#nav button')].find(b=>(b.textContent||'').trim()==='Kalendorius');x&&x.click();});
 await new Promise(r=>setTimeout(r,1200));
 for(const [sub,fn] of [['Kampanijų juostos','shots/cal-juostos.png'],['12 vietų','shots/cal-12vietu.png']]){
   await p.evaluate(s=>{const x=[...document.querySelectorAll('#view button,#view a')].find(b=>(b.textContent||'').trim()===s);x&&x.click();},sub);
   await new Promise(r=>setTimeout(r,1000));
   await p.screenshot({path:fn,fullPage:true});
   // report the widest offending elements
   const info=await p.evaluate(()=>{
     const de=document.documentElement, out=[];
     for(const el of document.querySelectorAll('#view *')){
       const r=el.getBoundingClientRect();
       if(r.right>de.clientWidth+2 && r.width>60){
         out.push({tag:el.tagName,cls:(el.className||'').toString().slice(0,30),w:Math.round(r.width),right:Math.round(r.right)});
       }
     }
     // dedup by cls
     const seen=new Set(),u=[];
     for(const o of out){const k=o.tag+o.cls;if(!seen.has(k)){seen.add(k);u.push(o);}}
     return u.slice(0,12);
   });
   console.log('== '+sub+' =='); console.log(JSON.stringify(info,null,0));
 }
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
