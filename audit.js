const puppeteer = require('puppeteer');
const BASE='https://alytus-ekranas-git-v22-macikanas-8689s-projects.vercel.app/tinklas/admin/v9';
(async()=>{
 const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000});
 await new Promise(r=>setTimeout(r,2000));
 const rep=await p.evaluate(()=>{
   const out={caps:[],ellip:[],banner:null,bodyFont:getComputedStyle(document.body).fontFamily};
   // preview banner
   const all=[...document.querySelectorAll('body *')];
   for(const el of all){
     const cs=getComputedStyle(el);
     const t=(el.textContent||'').trim();
     // banner detection
     if(/PERŽI/i.test(t)&&t.length<120&&!out.banner&&el.children.length<3){
       out.banner={pos:cs.position,top:cs.top,z:cs.zIndex,transform:cs.textTransform,tag:el.tagName,cls:el.className,text:t.slice(0,80)};
     }
     // uppercase via CSS
     if(cs.textTransform==='uppercase'&&t&&t.length<40&&el.children.length===0){
       out.caps.push(t.slice(0,30)+' ['+el.className+']');
     }
     // truncation
     if(cs.textOverflow==='ellipsis'&&el.scrollWidth>el.clientWidth+1&&t){
       out.ellip.push(t.slice(0,30)+' (sw'+el.scrollWidth+'/cw'+el.clientWidth+')');
     }
     // literal ALL CAPS text (not css) for labels
   }
   out.caps=[...new Set(out.caps)].slice(0,20);
   out.ellip=[...new Set(out.ellip)].slice(0,20);
   return out;
 });
 console.log(JSON.stringify(rep,null,1));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
