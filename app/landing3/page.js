'use client';
import { useEffect, useRef } from 'react';

const HERO_VIDEO = 'https://app-uploads.krea.ai/public/ba7e46dd-5747-43f5-846a-7f96692146ae-cgt-20261210032634-z4rxk-2e997307dab017dd693a708677e6e378-video.mp4';

export default function Landing3() {
  const root = useRef(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.16 });
    el.querySelectorAll('.rv').forEach((n) => io.observe(n));
    const word = el.querySelector('.word3d');
    const hero = el.querySelector('.heromedia');
    const dev = el.querySelector('.devtilt');
    const onMove = (ev) => {
      const cx = (ev.clientX / window.innerWidth - 0.5);
      const cy = (ev.clientY / window.innerHeight - 0.5);
      if (word) word.style.transform = `perspective(900px) rotateY(${cx * 16}deg) rotateX(${-cy * 12}deg)`;
      if (hero) hero.style.transform = `scale(1.08) translate(${cx * -14}px, ${cy * -14}px)`;
      if (dev) dev.style.transform = `perspective(1400px) rotateY(${-18 + cx * 8}deg) rotateX(${6 - cy * 6}deg)`;
    };
    window.addEventListener('mousemove', onMove);
    const onScroll = () => {
      const y = window.scrollY;
      if (hero) hero.style.filter = `brightness(${Math.max(0.35, 1 - y / 900)})`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('scroll', onScroll); io.disconnect(); };
  }, []);

  return (
    <main className="l3" ref={root}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;900&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        .l3{--bg:#07070b;--ink:#f3f3f7;--mut:#8b8b97;--acc:#E8592B;--neo1:#ff2d9b;--neo2:#22d3ee;position:relative;background:var(--bg);color:var(--ink);font-family:'Space Grotesk',system-ui,sans-serif;overflow-x:hidden;min-height:100svh}
        .l3 a{color:inherit;text-decoration:none}
        .l3 *{box-sizing:border-box}
        .grain{position:fixed;inset:0;z-index:60;pointer-events:none;opacity:.07;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
        .wrap{max-width:1160px;margin:0 auto;padding:0 28px}
        .nav{position:fixed;top:0;left:0;right:0;z-index:50;display:flex;align-items:center;gap:14px;padding:20px 28px;backdrop-filter:blur(14px);background:linear-gradient(180deg,rgba(7,7,11,.6),transparent)}
        .logo{font-family:Archivo;font-weight:900;letter-spacing:-.02em;font-size:20px;display:flex;align-items:center;gap:8px}
        .logo b{background:linear-gradient(90deg,var(--neo1),var(--neo2));-webkit-background-clip:text;background-clip:text;color:transparent}
        .nav .sp{flex:1}
        .nlink{color:var(--mut);font-size:14px;font-weight:500}
        .nlink:hover{color:var(--ink)}
        .btn{display:inline-flex;align-items:center;gap:9px;background:var(--acc);color:#fff;font-weight:600;font-size:15px;padding:13px 22px;border-radius:999px;box-shadow:0 12px 40px -12px rgba(232,89,43,.8);transition:transform .2s,box-shadow .2s}
        .btn:hover{transform:translateY(-2px);box-shadow:0 18px 50px -12px rgba(232,89,43,.9)}
        .btn.ghost{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);box-shadow:none;color:var(--ink)}

        .hero{position:relative;height:100svh;display:flex;align-items:flex-end;overflow:hidden}
        .heromedia{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.08);will-change:transform,filter;transition:filter .2s}
        .ledgrid{position:absolute;inset:0;z-index:2;pointer-events:none;mix-blend-mode:overlay;opacity:.5;background-image:radial-gradient(rgba(255,255,255,.5) .5px,transparent .6px);background-size:4px 4px}
        .heroscrim{position:absolute;inset:0;z-index:2;background:radial-gradient(120% 90% at 20% 110%,rgba(7,7,11,.95),rgba(7,7,11,.35) 55%,transparent),linear-gradient(0deg,var(--bg) 2%,transparent 40%)}
        .heroglow{position:absolute;inset:0;z-index:2;background:radial-gradient(60% 50% at 80% 20%,rgba(255,45,155,.22),transparent 60%),radial-gradient(50% 40% at 10% 30%,rgba(34,211,238,.18),transparent 60%);mix-blend-mode:screen}
        .herotext{position:relative;z-index:3;padding:0 28px 7vh;max-width:1160px;margin:0 auto;width:100%}
        .kick{display:inline-flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--neo2);margin-bottom:18px}
        .kick .dot{width:7px;height:7px;border-radius:50%;background:var(--neo2);box-shadow:0 0 12px 2px var(--neo2);animation:pulse 2s infinite}
        @keyframes pulse{50%{opacity:.35}}
        h1.big{font-family:Archivo;font-weight:900;letter-spacing:-.035em;line-height:.92;font-size:clamp(54px,11vw,150px);margin:0}
        h1.big .ln{display:block;overflow:hidden}
        h1.big .ln span{display:block;transform:translateY(105%);animation:rise .9s cubic-bezier(.19,1,.22,1) forwards}
        h1.big .ln:nth-child(2) span{animation-delay:.12s}
        @keyframes rise{to{transform:translateY(0)}}
        h1.big .l2 span{color:transparent;-webkit-text-stroke:1.4px rgba(255,255,255,.6);text-stroke:1.4px rgba(255,255,255,.6)}
        .lead{margin:22px 0 26px;max-width:560px;font-size:clamp(16px,2vw,20px);color:#d6d6de;opacity:0;animation:fade 1s .5s forwards}
        @keyframes fade{to{opacity:1}}
        .cta{display:flex;gap:14px;flex-wrap:wrap;opacity:0;animation:fade 1s .62s forwards}
        .scrollhint{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);z-index:4;color:var(--mut);font-size:11px;letter-spacing:.2em;text-transform:uppercase;display:flex;flex-direction:column;align-items:center;gap:8px}
        .scrollhint i{width:1px;height:34px;background:linear-gradient(var(--neo2),transparent);display:block}

        .marquee{position:relative;z-index:3;border-top:1px solid rgba(255,255,255,.08);border-bottom:1px solid rgba(255,255,255,.08);overflow:hidden;background:rgba(255,255,255,.015)}
        .mrow{display:flex;gap:56px;padding:18px 0;white-space:nowrap;animation:scrollx 26s linear infinite;width:max-content}
        .mrow span{font-family:Archivo;font-weight:700;font-size:15px;color:var(--mut);display:inline-flex;align-items:center;gap:56px}
        .mrow b{color:var(--ink)}
        @keyframes scrollx{to{transform:translateX(-50%)}}

        section{position:relative;z-index:2}
        .statement{padding:16vh 0 12vh}
        .statement h2{font-family:Archivo;font-weight:900;letter-spacing:-.03em;line-height:.98;font-size:clamp(38px,6.5vw,92px);margin:0}
        .chip{display:inline-flex;align-items:center;vertical-align:middle;gap:10px;margin:0 .18em;padding:.12em .5em;border-radius:14px;background:linear-gradient(135deg,rgba(255,45,155,.2),rgba(34,211,238,.14));border:1px solid rgba(255,255,255,.14);box-shadow:0 0 40px -8px rgba(255,45,155,.5)}
        .chip .scr{width:clamp(70px,9vw,120px);height:calc(clamp(70px,9vw,120px)/3);border-radius:6px;background:linear-gradient(135deg,var(--neo1),var(--neo2));box-shadow:inset 0 0 20px rgba(0,0,0,.4)}
        .statement .sub{margin-top:28px;color:var(--mut);max-width:520px;font-size:17px}

        /* PRODUCT / device section */
        .product{padding:6vh 0 16vh}
        .phead{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;flex-wrap:wrap;margin-bottom:54px}
        .phead h2{font-family:Archivo;font-weight:900;letter-spacing:-.03em;font-size:clamp(32px,5vw,72px);line-height:.98;margin:0;max-width:640px}
        .phead p{color:var(--mut);max-width:320px;font-size:15px;margin:0}
        .stage{position:relative;perspective:1400px;display:flex;justify-content:center;padding:40px 0 10px}
        .stage::before{content:'';position:absolute;inset:-10% -5%;background:radial-gradient(50% 50% at 50% 40%,rgba(255,45,155,.25),transparent 70%),radial-gradient(40% 40% at 65% 60%,rgba(34,211,238,.2),transparent 70%);filter:blur(10px);z-index:0}
        .devtilt{position:relative;z-index:1;width:min(760px,88vw);transform:perspective(1400px) rotateY(-18deg) rotateX(6deg);transform-style:preserve-3d;transition:transform .18s ease-out;will-change:transform}
        .screen{position:relative;aspect-ratio:3/1;border-radius:10px;overflow:hidden;border:1px solid rgba(255,255,255,.14);box-shadow:0 60px 120px -40px rgba(0,0,0,.9),0 0 0 10px #0b0b12,0 0 0 11px rgba(255,255,255,.06);background:#000}
        .screen video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
        .screen .scan{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(rgba(0,0,0,.35) .6px,transparent .7px);background-size:5px 5px;mix-blend-mode:multiply;opacity:.5}
        .screen .gl{position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,rgba(255,255,255,.08),transparent 40%)}
        .legs{position:absolute;left:12%;right:12%;bottom:-60px;height:60px;display:flex;justify-content:space-between}
        .legs i{width:10px;background:linear-gradient(#15151d,#0a0a10);border-radius:0 0 3px 3px}
        .plabels{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:92px}
        .plabels div{padding:18px 0;border-top:1px solid rgba(255,255,255,.1)}
        .plabels .v{font-family:Archivo;font-weight:900;font-size:clamp(22px,2.6vw,34px);letter-spacing:-.02em}
        .plabels .v u{text-decoration:none;color:var(--neo2)}
        .plabels .k{color:var(--mut);font-size:13px;margin-top:6px}

        .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;padding:0 0 14vh}
        .stat{position:relative;padding:26px 22px;border-radius:18px;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.08);overflow:hidden}
        .stat:before{content:'';position:absolute;inset:0;background:radial-gradient(80% 60% at 50% 0%,rgba(34,211,238,.1),transparent);opacity:0;transition:opacity .4s}
        .stat:hover:before{opacity:1}
        .stat .v{font-family:Archivo;font-weight:900;font-size:clamp(30px,3.6vw,46px);letter-spacing:-.02em;line-height:1}
        .stat .v u{text-decoration:none;color:var(--neo2)}
        .stat .k{color:var(--mut);font-size:13px;margin-top:10px;line-height:1.45}

        .why{padding:0 0 14vh;display:grid;gap:18px}
        .card{position:relative;display:grid;grid-template-columns:1.1fr 1fr;gap:0;border-radius:22px;overflow:hidden;border:1px solid rgba(255,255,255,.08);background:#0c0c12;min-height:300px}
        .card .body{padding:40px;display:flex;flex-direction:column;justify-content:center}
        .card .num{font-family:Archivo;font-weight:900;font-size:16px;color:var(--neo1);letter-spacing:.1em}
        .card h3{font-family:Archivo;font-weight:900;letter-spacing:-.02em;font-size:clamp(24px,3vw,38px);margin:10px 0 12px;line-height:1.02}
        .card p{color:var(--mut);font-size:15px;margin:0;max-width:440px;line-height:1.6}
        .card .vis{position:relative;background:linear-gradient(135deg,#140b16,#07141a);overflow:hidden}
        .card .vis video,.card .vis .ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
        .card .vis .ph{background:radial-gradient(60% 60% at 60% 40%,rgba(255,45,155,.3),transparent),radial-gradient(50% 50% at 20% 80%,rgba(34,211,238,.25),transparent)}
        .card:nth-child(even){grid-template-columns:1fr 1.1fr}
        .card:nth-child(even) .body{order:2}
        .card:nth-child(even) .vis{order:1}

        .word3d{font-family:Archivo;font-weight:900;font-size:clamp(60px,15vw,210px);letter-spacing:-.04em;line-height:.9;text-align:center;background:linear-gradient(135deg,#fff,#9aa);-webkit-background-clip:text;background-clip:text;color:transparent;transition:transform .15s ease-out;will-change:transform}
        .d3{padding:14vh 0;text-align:center}
        .d3 .cap{color:var(--mut);margin-top:18px;font-size:15px}

        .final{padding:16vh 0 14vh;text-align:center}
        .final h2{font-family:Archivo;font-weight:900;letter-spacing:-.03em;font-size:clamp(40px,8vw,110px);line-height:.95;margin:0 0 26px}
        .foot{border-top:1px solid rgba(255,255,255,.08);padding:26px 0;color:var(--mut);font-size:13px}
        .foot .in{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
        .foot .sp{flex:1}

        .rv{opacity:0;transform:translateY(34px);transition:opacity .9s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1)}
        .rv.in{opacity:1;transform:none}

        @media(max-width:860px){.stats{grid-template-columns:1fr 1fr}.plabels{grid-template-columns:1fr 1fr}.card,.card:nth-child(even){grid-template-columns:1fr}.card .vis{min-height:200px}.card:nth-child(even) .body{order:0}.card:nth-child(even) .vis{order:0}.devtilt{transform:none!important}}
        @media(max-width:520px){.stats,.plabels{grid-template-columns:1fr}}
      `}</style>

      <div className="grain" />

      <nav className="nav">
        <div className="logo"><b>3D</b> ALYTUS</div>
        <div className="sp" />
        <a className="nlink" href="/portalas/reikalavimai">Reikalavimai</a>
        <a className="btn" href="/portalas">Užsisakyti</a>
      </nav>

      <section className="hero">
        <video className="heromedia" src={HERO_VIDEO} autoPlay muted loop playsInline preload="metadata" />
        <div className="ledgrid" />
        <div className="heroscrim" />
        <div className="heroglow" />
        <div className="herotext">
          <div className="kick"><span className="dot" /> Didžiausias LED ekranas Alytuje</div>
          <h1 className="big"><span className="ln"><span>Nepravažiuosi</span></span><span className="ln l2"><span>nepastebėjęs.</span></span></h1>
          <p className="lead">69 m² L formos 3D ekranas prie judriausios miesto sankryžos. Vaizdas, kuris sustabdo žvilgsnį — ne švieslentė.</p>
          <div className="cta">
            <a className="btn" href="/portalas">Pateikite užsakymą →</a>
            <a className="btn ghost" href="#ekranas">Kaip atrodo</a>
          </div>
        </div>
        <div className="scrollhint">Slinkite žemyn<i /></div>
      </section>

      <div className="marquee">
        <div className="mrow"><span><b>19 278</b> automobiliai / dieną<b>·</b>2160×720 px<b>·</b>6,7 mm pikselis<b>·</b>69 m²<b>·</b>Tikras 3D<b>·</b>Proof-of-play<b>·</b><b>19 278</b> automobiliai / dieną<b>·</b>2160×720 px<b>·</b>6,7 mm pikselis<b>·</b>69 m²<b>·</b>Tikras 3D<b>·</b>Proof-of-play<b>·</b></span></div>
      </div>

      <section className="statement wrap rv">
        <h2>Tavo reklama ten, kur juda <span className="chip"><span className="scr" /></span> visas Alytus.</h2>
        <p className="sub">Prie Alytaus arenos, Naujosios ir Žuvinto g. sankryžoje. Du pikai per dieną — ryte ir po darbo.</p>
      </section>

      <section id="ekranas" className="product wrap">
        <div className="phead rv">
          <h2>Ne plokščia švieslentė. Kampinis 3D ekranas.</h2>
          <p>69 m² L formos LED, lenkiantis per kampą — objektai tarsi išnyra į gatvę.</p>
        </div>
        <div className="stage rv">
          <div className="devtilt">
            <div className="screen">
              <video src={HERO_VIDEO} autoPlay muted loop playsInline preload="metadata" />
              <div className="scan" />
              <div className="gl" />
            </div>
            <div className="legs"><i /><i /></div>
          </div>
        </div>
        <div className="plabels rv">
          <div><div className="v">2160×720</div><div className="k">raiška · tikras pikselių tankis</div></div>
          <div><div className="v">6,7<u> mm</u></div><div className="k">pikselių žingsnis (įprasti 16,7)</div></div>
          <div><div className="v">69<u> m²</u></div><div className="k">L formos kampinis plotas</div></div>
          <div><div className="v">06–24</div><div className="k">val. · 2 min ciklas, 12 slotų</div></div>
        </div>
      </section>

      <section className="stats wrap">
        <div className="stat rv"><div className="v">19 278</div><div className="k">automobilių per dieną pro sankryžą (MetroCount, 2026)</div></div>
        <div className="stat rv"><div className="v">~30<u> s</u></div><div className="k">vairuotojai stovi prie stop linijos — geriausiame taške</div></div>
        <div className="stat rv"><div className="v">6,7<u> mm</u></div><div className="k">pikselių žingsnis — tikram 3D (įprasti 16,7 mm)</div></div>
        <div className="stat rv"><div className="v">2160×720</div><div className="k">69 m² · L formos kampinis ekranas</div></div>
      </section>

      <section id="kodel" className="why wrap">
        <div className="card rv">
          <div className="body"><div className="num">01</div><h3>Tikras 3D efektas</h3><p>Objektai tarsi išnyra iš 90° kampo. 6,7 mm pikselių žingsnis išlaiko iliuziją aštrią — ten, kur įprasti ekranai jos nebeatkuria.</p></div>
          <div className="vis"><video src={HERO_VIDEO} autoPlay muted loop playsInline preload="metadata" /></div>
        </div>
        <div className="card rv">
          <div className="body"><div className="num">02</div><h3>Auditorija suskaičiuota</h3><p>19 278 automobilių per dieną, du ryškūs pikai ryte ir po darbo. Nepriklausomas eismo tyrimas — ne spėjimas.</p></div>
          <div className="vis"><div className="ph" /></div>
        </div>
        <div className="card rv">
          <div className="body"><div className="num">03</div><h3>Žmonės filmuoja ir dalijasi</h3><p>Ryškus 3D patraukia dėmesį — dalis praeivių jį nufilmuoja ir pasidalina. Papildomas pasiekiamumas socialiniuose tinkluose.</p></div>
          <div className="vis"><div className="ph" /></div>
        </div>
        <div className="card rv">
          <div className="body"><div className="num">04</div><h3>Proof-of-play ataskaita</h3><p>Matote, kiek kartų ir kada jūsų reklama tikrai pasirodė ekrane. Mokate už realius parodymus — ne už laiką.</p></div>
          <div className="vis"><div className="ph" /></div>
        </div>
      </section>

      <section className="d3 wrap rv">
        <div className="word3d">ALYTUS</div>
        <div className="cap">Vienas ekranas. Visas miestas pravažiuoja pro šalį.</div>
      </section>

      <section className="final wrap rv">
        <h2>Užsisakyk per<br />kelias minutes.</h2>
        <a className="btn" href="/portalas">Pateikite užsakymą →</a>
      </section>

      <footer className="foot wrap">
        <div className="in">
          <div className="logo"><b>3D</b> ALYTUS</div>
          <div className="sp" />
          <span>Naujosios ir Žuvinto g. sankryža, Alytus</span>
          <a className="nlink" href="/portalas">Pateikti užsakymą →</a>
          <a className="nlink" href="/admin">Admin</a>
        </div>
      </footer>
    </main>
  );
}
