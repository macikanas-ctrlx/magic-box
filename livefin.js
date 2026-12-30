(async()=>{
 const checks=[['homepage','https://3dalytus.lt/'],['/admin','https://3dalytus.lt/admin'],['/admin-senas','https://3dalytus.lt/admin-senas'],['/tinklas/admin','https://3dalytus.lt/tinklas/admin'],['v9','https://3dalytus.lt/tinklas/admin/v9']];
 for(const [l,u] of checks){
  try{const r=await fetch(u,{redirect:'manual'});const loc=r.headers.get('location')||'';let body='';if(r.status>=200&&r.status<400)body=(await r.text()).slice(0,2500);
   console.log(l,'->',r.status,loc?('→'+loc):'',/Administravimas|Prisijungim/.test(body)?'[LOGIN]':'',/NetworkAdmin|Visas tinklas|tinklasDemo/.test(body)?'[OLD PANEL]':'');}catch(e){console.log(l,'ERR',e.message);}
 }
})();
