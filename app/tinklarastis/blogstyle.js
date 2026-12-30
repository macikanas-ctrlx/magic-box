// Shared styles + header/footer for the blog, matching the landing page look.
export const BLOG_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
.bl{--bg:#0e0d0c;--card:#151310;--line:#2a2620;--txt:#dad6ce;--mut:#908a81;--acc:#E8592B;min-height:100svh;background:var(--bg);color:var(--txt);font:17px/1.7 Inter,system-ui,sans-serif;display:flex;flex-direction:column}
.bl a{color:inherit;text-decoration:none}
.bl-nav{max-width:1080px;width:100%;margin:0 auto;padding:40px 24px 22px;display:flex;align-items:center;gap:12px}
.bl-brand{font-weight:600;font-size:16px;display:flex;align-items:center;gap:9px}
.bl-brand i{width:13px;height:13px;border-radius:4px;background:var(--acc);display:inline-block;transform:rotate(12deg)}
.bl-sp{flex:1}
.bl-lnk{color:var(--mut);font-size:14px;font-weight:500}
.bl-lnk:hover,.bl-lnk.on{color:var(--txt)}
.bl-acc{color:var(--txt);font-size:14px;font-weight:600;border:1px solid var(--line);padding:8px 16px;border-radius:999px;background:var(--card)}
.bl-acc:hover{border-color:var(--acc)}
.bl-main{width:100%;max-width:760px;margin:0 auto;padding:24px 24px 72px;flex:1}
.bl-eyebrow{color:var(--acc);font-weight:600;font-size:14px;margin:0 0 12px}
.bl h1{font-weight:800;font-size:clamp(32px,5vw,46px);line-height:1.12;letter-spacing:-.02em;margin:0 0 14px;color:#f0ede7}
.bl-lead{color:var(--mut);font-size:18px;margin:0 0 34px;max-width:640px}
.bl-meta{color:var(--mut);font-size:14px;margin:0 0 28px}
.bl-list{display:flex;flex-direction:column;gap:14px}
.bl-card{display:block;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:22px 24px;transition:border-color .15s,transform .15s}
.bl-card:hover{border-color:#4a3f33;transform:translateY(-1px)}
.bl-card h2{font-size:20px;line-height:1.3;margin:0 0 6px;font-weight:700;color:#f0ede7}
.bl-card p{margin:0;color:var(--mut);font-size:15px;line-height:1.55}
.bl-card .m{font-size:13px;color:#6f6a62;margin-top:10px}
.bl-art{max-width:680px}
.bl-art h2{font-size:25px;line-height:1.3;margin:42px 0 12px;font-weight:700;color:#f0ede7;letter-spacing:-.01em}
.bl-art h3{font-size:19px;margin:30px 0 8px;font-weight:700;color:#f0ede7}
.bl-art p{margin:0 0 18px}
.bl-art ul,.bl-art ol{margin:0 0 18px;padding-left:22px}
.bl-art li{margin:0 0 8px}
.bl-art strong{color:#f0ede7}
.bl-art a{color:var(--acc);text-decoration:underline;text-underline-offset:3px}
.bl-art table{width:100%;border-collapse:collapse;margin:8px 0 24px;font-size:15px}
.bl-art th,.bl-art td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line)}
.bl-art th{color:var(--mut);font-weight:600}
.bl-art blockquote{margin:0 0 18px;padding:14px 18px;background:var(--card);border-left:3px solid var(--acc);border-radius:0 8px 8px 0;color:#cfcac2}
.bl-cover{width:100%;border-radius:10px;border:1px solid var(--line);display:block;margin:0 0 30px}
.bl-faq{margin:44px 0 0;max-width:680px}
.bl-faq h2{font-size:25px;margin:0 0 14px;color:#f0ede7}
.bl-faq details{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px 20px;margin:0 0 10px}
.bl-faq summary{cursor:pointer;font-weight:600;color:#f0ede7;font-size:16px}
.bl-faq details p{margin:10px 0 0;color:#cfcac2;font-size:16px}
.bl-cta{margin:44px 0 0;max-width:680px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:26px 26px}
.bl-cta h3{margin:0 0 6px;font-size:21px;color:#f0ede7}
.bl-cta p{margin:0 0 18px;color:var(--mut);font-size:15px}
.bl-btn{display:inline-flex;align-items:center;gap:8px;background:var(--acc);color:#fff !important;font-weight:600;font-size:16px;padding:13px 24px;border-radius:999px}
.bl-btn:hover{filter:brightness(1.07)}
.bl-rel{margin:44px 0 0;max-width:680px}
.bl-rel h2{font-size:21px;margin:0 0 14px;color:#f0ede7}
.bl-back{display:inline-block;color:var(--mut);font-size:14px;margin:0 0 22px}
.bl-back:hover{color:var(--txt)}
.bl-foot{border-top:1px solid var(--line);color:var(--mut);font-size:13px}
.bl-foot .in{max-width:1080px;margin:0 auto;padding:18px 24px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
@media(max-width:760px){
  .bl{font-size:16px}
  .bl-nav{padding:28px 20px 18px}
  .bl-nav .bl-lnk{display:none}
  .bl-main{padding:12px 20px 56px}
  .bl-art h2{font-size:22px}
}
`;

export function BlogNav({ active }) {
  return (
    <nav className="bl-nav">
      <a className="bl-brand" href="/"><i />Magic Box</a>
      <div className="bl-sp" />
      <a className={'bl-lnk' + (active ? ' on' : '')} href="/tinklarastis">Tinklaraštis</a>
      <a className="bl-lnk" href="/portalas/reikalavimai">Reikalavimai failams</a>
      <a className="bl-acc" href="/portalas/paskyra">Mano paskyra</a>
    </nav>
  );
}

export function BlogFoot() {
  return (
    <footer className="bl-foot">
      <div className="in">
        <a className="bl-brand" href="/"><i />Magic Box</a>
        <div className="bl-sp" />
        <span>Naujosios ir Žuvinto g. sankryža, Alytus</span>
        <a className="bl-lnk" href="/tinklarastis">Tinklaraštis</a>
        <a className="bl-lnk" href="/portalas">Pateikti užsakymą →</a>
      </div>
    </footer>
  );
}
