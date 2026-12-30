// landing — Magic Box (V2_2 design, aligned to design system)
import { readState } from '../lib/store';
import { SEED, TIERS, computePricing } from '../lib/market';
import { Calc, Hdr } from './_calc';

export const revalidate = 600;

async function prices() {
  let market = SEED, occ = null;
  try { const s = await readState(); if (s.market && Array.isArray(s.market.competitors) && s.market.competitors.length) market = s.market; if (typeof s.marketOccupancy === 'number') occ = s.marketOccupancy; } catch (e) {}
  const v = computePricing(market, occ).visas; const o = {}; for (const t of TIERS) o[t] = v[t]; return o;
}
const nf = (n) => Number(n).toLocaleString('lt-LT');

export const metadata = {
  title: 'Lauko reklama Alytuje – 3D LED ekranas | Magic Box',
  description: '69 m² L formos 3D LED ekranas prie Alytaus arenos. 19 278 automobiliai per dieną. Pasirinkite parodymų paketą ir užsakykite per kelias minutes.',
  alternates: { canonical: 'https://3dalytus.lt/' },
  openGraph: { title: 'Lauko reklama Alytuje – 3D LED ekranas', description: '69 m² L formos 3D LED ekranas prie Alytaus arenos. 19 278 automobiliai per dieną.', url: 'https://3dalytus.lt/', siteName: 'Magic Box', locale: 'lt_LT', type: 'website', images: ['/hero-loop.jpg'] },
};

export default async function Home() {
  const P = await prices();
  return (
    <main className="v2">
      <style>{`
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
html{scroll-padding-top:96px}
.v2{--bg:#0e0d0c;--panel:#151310;--o:#e8592b;--t:#f5f2eb;--m:#bcb6ab;--line:#332f29;--r:16px;--r-sm:10px;--pill:999px;background:var(--bg);color:var(--t);font:17px/1.5 Inter,system-ui,Arial,sans-serif;min-height:100svh;overflow-x:hidden}
.v2 *{box-sizing:border-box}
.v2 a,.v2 button{font:inherit;text-decoration:none;color:inherit;cursor:pointer;background:none;padding:0;border:0}
.v2 button:focus-visible,.v2 a:focus-visible,.v2 summary:focus-visible{outline:3px solid #ffab84;outline-offset:3px}
.v2 a:hover,.v2 button:hover{color:#e8592b}
.v2 .wrap{width:min(92%,1220px);margin:auto;max-width:none;padding:0}
.v2 .flex,.v2 .navbar,.v2 .logo,.v2 nav,.v2 .ctas,.v2 .logos,.v2 .options,.v2 .tabs,.v2 .foot{display:flex;align-items:center;justify-content:space-between;gap:14px}
.v2 .topbar{position:fixed;top:0;left:0;right:0;z-index:50;transition:background .25s ease,border-color .25s ease,backdrop-filter .25s ease}
.v2 .topbar:after{content:'';position:absolute;inset:0;border-bottom:1px solid transparent;pointer-events:none;transition:border-color .25s ease}
.v2 .topbar.scrolled{background:rgba(14,13,12,.88);backdrop-filter:saturate(1.2) blur(12px);-webkit-backdrop-filter:saturate(1.2) blur(12px)}
.v2 .topbar.scrolled:after{border-bottom-color:var(--line)}
.v2 .navbar{height:clamp(64px,5vw,82px)}
.v2 .logo{font-size:clamp(21px,1.8vw,28px);font-weight:800;letter-spacing:-1px;justify-content:start;gap:12px}
.v2 .logo:before{content:'';width:.89em;height:.89em;border-radius:25%;transform:rotate(10deg);background:var(--o)}
.v2 nav{gap:clamp(16px,2.4vw,36px)}
.v2 .account{font-weight:700;font-size:16px;border:1px solid #49443d;background:var(--panel);padding:10px 24px;border-radius:var(--pill)}
.v2 .menu{display:none}
.v2 .hero{position:relative;width:100%;margin:0;isolation:isolate}
.v2 .art{position:absolute;inset:0;z-index:-1;overflow:hidden;background:#0e0d0c}
.v2 .art img,.v2 .art .bgv{width:100%;height:100%;object-fit:cover;position:absolute;inset:0;object-position:0% center}
.v2 .art:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,13,12,.5) 0,transparent 20%),linear-gradient(0deg,#0e0d0c 0,rgba(14,13,12,.62) 16%,transparent 46%),linear-gradient(100deg,#0e0d0c 0%,rgba(14,13,12,.97) 17%,rgba(14,13,12,.88) 29%,rgba(14,13,12,.68) 40%,rgba(14,13,12,.42) 51%,rgba(14,13,12,.16) 64%,transparent 78%),radial-gradient(135% 105% at -5% 18%,rgba(14,13,12,.55),transparent 58%)}
.v2 .heroposter{z-index:1;transition:opacity .45s ease}
.v2 .heroposter.gone{opacity:0;pointer-events:none}
.v2 .lead{min-height:clamp(560px,46vw,760px);display:flex;align-items:flex-start;justify-content:center;flex-direction:column;padding:clamp(118px,11vw,172px) 0 clamp(44px,5vw,72px)}
.v2 .lead>*{max-width:min(660px,100%)}
.v2 .cap{display:flex;align-items:center;gap:13px;font-size:clamp(12px,1vw,15px);font-weight:700;color:#e8592b;letter-spacing:.14em;text-transform:uppercase}
.v2 .lead .cap:before{content:'';width:32px;height:3px;background:var(--o)}
.v2 h1,.v2 h2,.v2 h3,.v2 p{margin:0}
.v2 h1{font-size:clamp(58px,5.7vw,95px);line-height:1.01;letter-spacing:-.05em;margin:clamp(22px,2vw,34px) 0;font-weight:800}
.v2 em{color:var(--o);font-style:normal}
.v2 .lead p{font-size:clamp(17px,1.47vw,24px);line-height:1.62}
.v2 .ctas{justify-content:start;margin-top:clamp(24px,2.4vw,40px)}
.v2 .btn{display:inline-flex;justify-content:center;align-items:center;gap:18px;border:1px solid #575451;border-radius:var(--r-sm);font-weight:700;letter-spacing:-.02em;background:#191817;color:#fff;padding:0 clamp(16px,1.54vw,26px);font-size:clamp(16px,1.25vw,20px);min-height:clamp(54px,4.3vw,72px)}
.v2 .btn span{font-size:1.25em}
.v2 .fill,.v2 .tabs [aria-pressed=true]{background:var(--o);border-color:var(--o);color:#2a1206}
.v2 .fill:hover{color:#2a1206;background:#ff6a3a}
.v2 .pin{position:absolute;bottom:8%;right:max(4%,calc((100% - 1220px)/2));display:flex;gap:10px;font-size:16px;align-items:center}
.v2 .logos{justify-content:flex-start;gap:clamp(20px,2.4vw,40px);border-block:1px solid var(--line);margin:0 auto;padding:clamp(22px,2.4vw,30px) 0;overflow:hidden}
.v2 .logos b{color:var(--m);white-space:nowrap;flex:none;font-size:15px;font-weight:600;align-self:stretch;display:flex;align-items:center;padding-right:clamp(24px,2.6vw,44px);border-right:1px solid var(--line)}
.v2 .marquee{flex:1;min-width:0;overflow:hidden;-webkit-mask:linear-gradient(90deg,transparent 0,#000 9%,#000 88%,transparent);mask:linear-gradient(90deg,transparent 0,#000 9%,#000 88%,transparent)}
.v2 .mtrack{display:flex;width:max-content;animation:logoscroll 34s linear infinite}
.v2 .logos:hover .mtrack{animation-play-state:paused}
.v2 .mset{display:flex;align-items:center;gap:clamp(44px,5vw,80px);padding-right:clamp(44px,5vw,80px);flex:none}
.v2 .mset img{height:clamp(34px,3.1vw,46px);width:auto;max-width:160px;object-fit:contain;opacity:.82;transition:opacity .2s}
.v2 .mset img[src$="vivi.svg"]{height:clamp(15px,1.3vw,20px);max-width:110px}
.v2 .mset img:hover{opacity:1}
@keyframes logoscroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){.v2 .mtrack{animation:none}}
.v2 .block{padding:clamp(46px,5.5vw,100px) 0;border-bottom:1px solid var(--line)}
.v2 h2{font-size:clamp(34px,3.55vw,60px);letter-spacing:-.048em;line-height:1.09;margin:16px 0 0;font-weight:800}
.v2 .tabs{gap:6px;border-radius:var(--r-sm);background:#191714;padding:5px;border:1px solid var(--line);align-self:flex-end;flex:none}
.v2 .tabs button{border-radius:8px;min-height:46px;min-width:clamp(74px,6.6vw,112px);font-weight:600;color:var(--m)}
.v2 .options{display:grid;grid-template-columns:repeat(3,1fr);margin:38px 0 24px;gap:20px}
.v2 .card{padding:clamp(19px,2.1vw,36px);background:var(--panel);border-radius:var(--r);text-align:left;border:1px solid var(--line);position:relative;transition:transform .35s cubic-bezier(.2,.75,.25,1),border-color .35s,background .35s,box-shadow .35s}
@media(hover:hover) and (pointer:fine){.v2 .card:not([aria-pressed=true]):hover{transform:translateY(-3px);border-color:#3a2a20;box-shadow:0 16px 30px -16px rgba(0,0,0,.75),0 6px 14px -10px rgba(0,0,0,.5)}}
.v2 .card[aria-pressed=true]{border:1px solid var(--o);background:#271914}
.v2 .dot{position:absolute;top:24px;right:22px;border:2px solid #716c65;width:18px;height:18px;border-radius:50%;margin:0;transition:border-color .2s,background .2s}
.v2 [aria-pressed=true] .dot{background:var(--o);border-color:var(--o);box-shadow:inset 0 0 0 3px #271914}
.v2 .card strong{display:block;font-size:clamp(32px,3vw,50px);letter-spacing:-.05em}
.v2 .card small,.v2 small,.v2 .block p,.v2 footer{color:var(--m);font-size:16px}
.v2 .card b{display:block;border-top:1px solid var(--line);padding-top:18px;margin-top:18px;font-size:25px}
.v2 .sum{padding:24px 0;gap:20px;flex-wrap:wrap}
.v2 .sum strong{font-size:26px}
.v2 .sum small{display:block}
.v2 .fine{font-size:14px!important}
.v2 .info{display:grid;grid-template-columns:1fr 1fr;gap:8%;align-items:center}
.v2 .info p{margin:22px 0}
.v2 .info h3{margin:18px 0 7px}
.v2 .stats{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.v2 .stats div{padding:23px;background:var(--panel);border:1px solid var(--line);border-radius:var(--r)}
.v2 .stats b{font-size:clamp(24px,2.6vw,44px);display:block;letter-spacing:-.05em}
.v2 .stats small{font-size:15px}
.v2 .block a:not(.btn),.v2 footer a:hover{color:#e8592b}
.v2 details{border-bottom:1px solid var(--line);padding:19px 0}
.v2 summary{cursor:pointer;list-style:none;font-weight:700;font-size:19px;display:flex;justify-content:space-between;gap:20px}
.v2 summary::-webkit-details-marker{display:none}
.v2 summary:after{content:'+';color:var(--o)}
.v2 details[open] summary:after{content:'−'}
.v2 details p{max-width:760px;margin-top:14px}
.v2 .foot{padding:42px 0;flex-wrap:wrap;font-size:15px}
.v2 .foot .logo{color:var(--t)}
.v2 .year{font-size:11px;letter-spacing:.04em;border-radius:6px;color:#fff;background:#b33d1a;display:inline-block;padding:3px 7px;font-weight:700;vertical-align:middle}
.v2 .eLink{white-space:nowrap}
.v2 .eBanner{display:flex;align-items:center;gap:22px;border-radius:var(--r);border:1px solid #77412a;background:#1b1410;padding:24px 28px;margin-top:8px}
.v2 .eBanner:hover{border-color:var(--o)}
.v2 .eBanner h3,.v2 .ePrice b{font-size:21px;color:var(--t);letter-spacing:-.6px}
.v2 .eBanner h3 .year{margin-left:7px}
.v2 .eBanner div>span{display:block;color:var(--m);font-size:14px;margin-top:3px}
.v2 .symbol{display:grid;place-items:center;flex-shrink:0;width:54px;height:54px;background:#3d241a;color:#e8592b;border-radius:var(--r-sm)}
.v2 .ePrice{margin-left:auto}
.v2 .eBanner strong{font-size:16px;color:#e8592b}
@media(max-width:980px){
.v2 .wrap{width:91%}.v2 .lead{min-height:470px}.v2 h1{font-size:52px}.v2 .pin{font-size:13px;right:4%}.v2 .lead p{max-width:370px}.v2 .lead .btn{font-size:15px;padding:0 12px;gap:10px}.v2 .info{gap:4%}.v2 .tabs button{min-width:66px}.v2 .options{gap:10px}.v2 .card{padding:16px}.v2 .card small{font-size:14px}.v2 .dot{right:14px}.v2 .account{font-size:14px;padding:10px 16px}
}
@media(max-width:780px){
.v2{font-size:16px}
.v2 .navbar{height:60px;gap:10px;position:relative}
.v2 .topbar.menuopen{background:rgba(14,13,12,.95);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.v2 .topbar.menuopen:after{border-bottom-color:var(--line)}
.v2 .menu{display:block;font-size:21px;min-width:32px}
.v2 .account{margin-left:auto;font-size:13px;padding:8px 13px}
.v2 nav{display:none}
.v2 nav.open{display:grid;position:absolute;top:100%;right:0;background:#191714;border-radius:var(--r-sm);padding:24px;min-width:205px;border:1px solid var(--line);z-index:5}
.v2 .hero{display:flex;flex-direction:column}
.v2 .hero .art{position:relative;height:clamp(230px,56vw,340px)}
.v2 .hero .art img,.v2 .hero .art .bgv{width:100%;left:0;object-position:58% 42%}
.v2 .hero .art:after{background:linear-gradient(0deg,var(--bg),transparent 42%)}
.v2 .lead>*{max-width:none}
.v2 .pin{position:static;order:1;margin:20px 4.5% 8px;color:var(--m)}
.v2 .lead{min-height:0;padding:4px 0}
.v2 .cap{font-size:11px}
.v2 h1{font-size:clamp(44px,11vw,60px);margin:17px 0}
.v2 .lead p{font-size:16px;line-height:1.5;max-width:none}
.v2 .lead .ctas{width:100%;gap:8px;margin-top:18px}
.v2 .lead .btn{font-size:14px;min-height:50px;flex:1;white-space:nowrap;padding:0 9px;gap:6px}
.v2 .lead .btn span{display:none}
.v2 .logos{gap:14px;padding:18px 0;margin-top:0}
.v2 .logos b{font-size:13px}
.v2 .mset{gap:32px;padding-right:32px}
.v2 .mset img{height:30px}
.v2 .mset img[src$="vivi.svg"]{height:18px}
.v2 .block>.flex:first-child,.v2 .info{display:block}
.v2 .tabs{margin-top:22px}
.v2 .tabs button{min-width:0;flex:1}
.v2 .options{grid-template-columns:1fr;margin-top:20px}
.v2 .card{display:grid;grid-template-columns:1fr 1fr;padding-left:44px;align-items:center}
.v2 .dot{left:12px;top:calc(50% - 10px);right:auto}
.v2 .card strong{font-size:26px}
.v2 .card b{margin:0;padding:0;border:none;text-align:right;font-size:21px;grid-column:2;grid-row:1}
.v2 .card small{font-size:13px}
.v2 .card small:last-child{text-align:right}
.v2 .sum{display:grid;grid-template-columns:1fr 1fr}
.v2 .sum strong{font-size:22px}
.v2 .sum small{font-size:13px}
.v2 .sum .btn{grid-column:span 2}
.v2 .stats{margin-top:30px}
.v2 .stats div{padding:16px}
.v2 .foot{display:grid;gap:20px}
.v2 summary{font-size:17px}
.v2 .info h3{margin-top:26px}
.v2 .eBanner{display:grid;grid-template-columns:auto 1fr;padding:18px}
.v2 .eBanner strong,.v2 .ePrice{grid-column:1/-1;margin:0}
.v2 .eBanner strong{padding-top:13px;border-top:1px solid #57331f}
.v2 .eBanner h3,.v2 .ePrice b{font-size:18px}
.v2 .symbol{width:42px;height:42px}
}
@media(max-width:360px){.v2 .lead .ctas{display:grid;grid-template-columns:1fr}.v2 .account{padding:8px 9px}.v2 .logo{font-size:18px}.v2 .lead h1{font-size:40px}}
.v2 .previewNote{color:#cfc9bf;font-size:14px;line-height:1.5;margin-top:14px;max-width:min(560px,100%)}
/* readability: lift small helper text a touch off the black background */
.v2 .block p,.v2 details p,.v2 .fine,.v2 .stats small,.v2 .foot a{color:#cfc9bf}
/* switch to the mobile menu earlier — the full nav wraps to two rows below ~940px — and give controls 44px touch targets */
@media(max-width:940px){
.v2 .navbar{position:relative}
.v2 .menu{display:grid;place-items:center;width:44px;height:44px;min-width:44px;font-size:22px}
.v2 nav{display:none}
.v2 nav.open{display:grid;position:absolute;top:100%;right:0;background:#191714;border-radius:var(--r-sm);padding:14px;min-width:220px;border:1px solid var(--line);z-index:5;gap:2px}
.v2 nav.open a{padding:11px 10px;min-height:44px;display:flex;align-items:center}
.v2 .account{margin-left:auto;min-height:44px;display:inline-flex;align-items:center}
.v2 .topbar.menuopen{background:rgba(14,13,12,.95);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
}
/* desktop hero: gently zoom the video toward the right so the billboard screen reads larger and keeps clear space from the headline */
@media(min-width:781px){.v2 .hero .art .bgv,.v2 .hero .art .heroposter{transform:scale(1.04) translateX(3%);transform-origin:100% 50%}}
/* respect reduced motion for every transition/transform, not just the marquee */
@media(prefers-reduced-motion:reduce){.v2 *{transition:none!important;animation:none!important}.v2 .card:hover{transform:none}}
      `}</style>

      <Hdr />

      <section className="hero" id="ekranas">
        <div className="art">
          <video className="bgv" src="/hero-loop.mp4" poster="/hero-loop.jpg" aria-label="3D LED ekranas prie Alytaus arenos vakare" title="3D LED ekranas prie Alytaus arenos vakare" autoPlay muted loop playsInline preload="auto" />
          <img className="heroposter" src="/hero-loop.jpg" alt="" aria-hidden="true" />
        </div>
        <div className="wrap lead">
          <div className="cap">Lauko reklama Alytuje</div>
          <h1>Jūsų reklama<br />ten, kur juda<br /><em>visas Alytus.</em></h1>
          <p>69 m² kampinis LED ekranas prie Alytaus arenos.<br />Nuo {nf(P[1200])} € per savaitę be PVM.</p>
          <div className="ctas">
            <a className="btn fill" href="/portalas#upload">Išbandyti savo reklamą <span>→</span></a>
            <a className="btn" href="#kainos">Peržiūrėti kainas <span>↓</span></a>
          </div>
          <p className="previewNote">Įkelkite maketą ir pamatykite jį ant pastato — užsakyti neprivaloma. Tinka statinis JPG ar PNG; 3D klipas neprivalomas.</p>
        </div>
        <a className="pin" href="#vieta">
          <svg width="18" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 10q0 5-8 13Q4 15 4 10a8 8 0 1 1 16 0" /><circle cx="12" cy="10" r="3" /></svg>
          Naujosios ir Žuvinto g. sankryža
        </a>
      </section>

      <div className="logos wrap">
        <b>Mūsų ekrane</b>
        <div className="marquee">
          <div className="mtrack">
            <div className="mset">
              <img src="/clients/alytaus-savivaldybe.svg" alt="Alytaus miesto savivaldybė" />
              <img src="/clients/alytaus-krastotyros-muziejus.svg" alt="Alytaus kraštotyros muziejus" />
              <img src="/clients/vivi.svg" alt="VIVI" />
              <img src="/clients/alytaus-biblioteka.svg" alt="Alytaus Jurgio Kunčino viešoji biblioteka" />
              <img src="/clients/alytaus-kulturos-centras.svg" alt="Alytaus kultūros centras" />
            </div>
            <div className="mset" aria-hidden="true">
              <img src="/clients/alytaus-savivaldybe.svg" alt="" />
              <img src="/clients/alytaus-krastotyros-muziejus.svg" alt="" />
              <img src="/clients/vivi.svg" alt="" />
              <img src="/clients/alytaus-biblioteka.svg" alt="" />
              <img src="/clients/alytaus-kulturos-centras.svg" alt="" />
            </div>
          </div>
        </div>
      </div>

      <div className="wrap">
        <Calc prices={P} />

        <section className="block info" id="vieta">
          <div>
            <div className="cap">Ekrano vieta</div>
            <h2>Prie Alytaus arenos</h2>
            <p>Naujoji g. 52, Alytus. Viena ekrano pusė atsukta į Žuvinto gatvę, kita – į sankryžą.</p>
            <p>„MetroCount“ skaitikliai Naujojoje gatvėje per matuotą darbo dieną 2026 m. užfiksavo 19 278 automobilius. Tai eismo srautas. Kiek žmonių pastebėjo konkrečią reklamą, skaitikliai nematuoja.</p>
            <a rel="noopener" target="_blank" href="https://www.google.com/maps/search/?api=1&query=Naujoji+52+Alytus">Atidaryti žemėlapį ↗</a>
          </div>
          <div className="stats">
            <div><b>19 278</b><small>automobiliai per darbo dieną</small></div>
            <div><b>69 m²</b><small>abiejų pusių plotas</small></div>
            <div><b>06–22 val.</b><small>kasdien</small></div>
            <div><b>2160 × 720</b><small>viso maketo raiška, px</small></div>
          </div>
        </section>

        <section className="block info" id="kaip">
          <div>
            <div className="cap">Kaip tai veikia</div>
            <h2>Nuo maketo iki ekrano</h2>
            <p>Patikrinkite, ar logotipas ir tekstas gerai matomi abiejose ekrano pusėse.</p>
            <a className="btn" href="/portalas#upload">Išbandyti maketą <span>↗</span></a>
          </div>
          <div>
            <h3>01　Pasirinkite paketą ir trukmę</h3>
            <p style={{ margin: 0 }}>Skaičiuoklėje palyginkite transliacijų skaičių ir bendrą kainą.</p>
            <h3>02　Patikrinkite reklamą</h3>
            <p style={{ margin: 0 }}>Įkelkite failą ir peržiūrėkite jį ant arenos fasado. <a rel="noopener" href="/portalas/reikalavimai">Failų reikalavimai ↗</a></p>
            <h3>03　Pateikite užsakymą portale</h3>
            <p style={{ margin: 0 }}>Pasirinkite pradžios datą ir įrašykite užsakymo duomenis. Paskyroje galėsite peržiūrėti transliacijų ataskaitą.</p>
          </div>
        </section>

        <section className="block" id="duk">
          <div className="cap">DUK</div>
          <h2>Dažni klausimai</h2>
          <br />
          <details><summary>Ar reikia kurti 3D klipą?</summary><p>Tinka ir statinis JPG ar PNG maketas. 3D iliuzijai reikia specialiai kampiniam ekranui pritaikyto turinio.</p></details>
          <details><summary>Kur makete yra ekrano kampas?</summary><p>Kampas yra ties 720 px nuo kairiojo krašto. Tekstą ir logotipus laikykite už 648–792 px juostos ir bent 24 px nuo išorinių kraštų.</p></details>
          <details><summary>Kas laikoma viena transliacija?</summary><p>Vienas reklamos paleidimas LED ekrane. Žmonių, mačiusių reklamą, skaičius gali skirtis.</p></details>
          <details><summary>Kur rasti transliacijų ataskaitą?</summary><p>Prisijunkite prie paskyros el. paštu, kurį naudojote užsakydami. Joje matysite, kada ir kiek kartų reklama buvo rodoma.</p></details>
        </section>

        <footer className="foot">
          <a className="logo" href="#ekranas">Magic Box</a>
          <a href="/tinklarastis">Tinklaraštis ↗</a>
          <a href="/portalas/reikalavimai">Reikalavimai failams ↗</a>
          <a href="/portalas">Pateikti užsakymą →</a>
          <a href="/admin">Admin</a>
        </footer>
      </div>

      <script dangerouslySetInnerHTML={{ __html: "(function(){var v=document.querySelector('.hero .bgv'),p=document.querySelector('.heroposter');if(!v)return;var hidden=false;function hide(){if(hidden)return;hidden=true;if(p)p.classList.add('gone');}['playing','timeupdate','loadeddata'].forEach(function(ev){v.addEventListener(ev,function(){if(!v.paused&&v.currentTime>0)hide();});});function go(){var r=v.play();if(r&&r.catch)r.catch(function(){});}var n=0,t=setInterval(function(){go();if(!v.paused&&v.currentTime>0){hide();clearInterval(t);}if(++n>24)clearInterval(t);},300);document.addEventListener('visibilitychange',function(){if(!document.hidden)go();});})();" }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "[{\"@context\": \"https://schema.org\", \"@type\": [\"LocalBusiness\", \"Organization\"], \"@id\": \"https://3dalytus.lt/#org\", \"name\": \"Magic Box\", \"url\": \"https://3dalytus.lt/\", \"image\": \"https://3dalytus.lt/hero-loop.jpg\", \"email\": \"info@3dalytus.lt\", \"description\": \"69 m² L formos 3D LED reklamos ekranas Alytuje, Naujosios ir Žuvinto g. sankryžoje.\", \"address\": {\"@type\": \"PostalAddress\", \"streetAddress\": \"Naujoji g. 52\", \"addressLocality\": \"Alytus\", \"addressCountry\": \"LT\"}, \"geo\": {\"@type\": \"GeoCoordinates\", \"latitude\": 54.4042431, \"longitude\": 24.0214207}, \"areaServed\": \"Alytus\", \"openingHours\": \"Mo-Su 06:00-22:00\"}, {\"@context\": \"https://schema.org\", \"@type\": \"Service\", \"name\": \"Reklama 3D LED ekrane Alytuje\", \"serviceType\": \"Skaitmeninė lauko reklama (DOOH)\", \"provider\": {\"@id\": \"https://3dalytus.lt/#org\"}, \"areaServed\": \"Alytus\", \"url\": \"https://3dalytus.lt/portalas\", \"offers\": {\"@type\": \"Offer\", \"name\": \"1200 transliacijų per savaitę, visas ekranas\", \"price\": \"" + P[1200] + "\", \"priceCurrency\": \"EUR\", \"valueAddedTaxIncluded\": false, \"url\": \"https://3dalytus.lt/portalas\"}}, {\"@context\": \"https://schema.org\", \"@type\": \"FAQPage\", \"mainEntity\": [{\"@type\": \"Question\", \"name\": \"Ar reikia kurti 3D klipą?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"Tinka ir statinis JPG ar PNG maketas. 3D iliuzijai reikia specialiai kampiniam ekranui pritaikyto turinio.\"}}, {\"@type\": \"Question\", \"name\": \"Kur makete yra ekrano kampas?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"Kampas yra ties 720 px nuo kairiojo krašto. Tekstą ir logotipus laikykite už 648–792 px juostos ir bent 24 px nuo išorinių kraštų.\"}}, {\"@type\": \"Question\", \"name\": \"Kas laikoma viena transliacija?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"Vienas reklamos paleidimas LED ekrane. Žmonių, mačiusių reklamą, skaičius gali skirtis.\"}}, {\"@type\": \"Question\", \"name\": \"Kur rasti transliacijų ataskaitą?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"Prisijunkite prie paskyros el. paštu, kurį naudojote užsakydami. Joje matysite, kada ir kiek kartų reklama buvo rodoma.\"}}]}]" }} />
    </main>
  );
}
