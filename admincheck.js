(async()=>{
 for(const [l,u] of [['/admin','https://3dalytus.lt/admin'],['/tinklas/admin','https://3dalytus.lt/tinklas/admin']]){
  const r=await fetch(u,{redirect:'manual'});
  const loc=r.headers.get('location')||'';
  let body='';if(r.status>=200&&r.status<400)body=(await r.text()).slice(0,1500);
  console.log(l,'->',r.status, loc?('→'+loc):'(serves directly)', /Administravimas|Prisijungim/.test(body)?'[LOGIN WALL]':'');
 }
})();
