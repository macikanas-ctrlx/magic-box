(async()=>{
 const checks=[['homepage','https://3dalytus.lt/'],['admin','https://3dalytus.lt/tinklas/admin'],['v9','https://3dalytus.lt/tinklas/admin/v9']];
 for(const [l,u] of checks){
  try{const r=await fetch(u,{redirect:'manual'});const loc=r.headers.get('location')||'';let body='';if(r.status>=200&&r.status<400)body=(await r.text()).slice(0,2000);
   console.log(l,'->',r.status,loc?('→'+loc):'',/Administravimas|Prisijungim/.test(body)?'[LOGIN]':'');}catch(e){console.log(l,'ERR',e.message);}
 }
 const r=await fetch('https://3dalytus.lt/tinklas/admin',{redirect:'follow'});const b=(await r.text()).slice(0,1500);
 console.log('admin followed ->',r.status,/Administravimas|Prisijungim/.test(b)?'[LOGIN WALL]':'',/Not found|404/.test(b)?'[404]':'');
})();
