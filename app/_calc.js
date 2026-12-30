'use client';
import { useState, useEffect } from 'react';

const num = (n) => new Intl.NumberFormat('lt-LT').format(n);
const cash = (n) => new Intl.NumberFormat('lt-LT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + ' €';
const DUR = [1, 2, 4, 8];

// Landing-page calculator island. Prices come from the server (dynamic market pricing);
// ordering itself happens on /portalas, so every CTA links there.
export function Calc({ prices }) {
  const packs = [1200, 1800, 3600].map((t) => [t, prices[t]]);
  const [active, setActive] = useState(1);
  const [duration, setDuration] = useState(1);

  const [times, weekly] = packs[active];
  // Prices are stated WITHOUT VAT (be PVM); VAT 21% is added on top — same basis as the portal, Stripe and the political page.
  const net = Math.round(weekly * duration * 100) / 100;
  const tax = Math.round(net * 0.21 * 100) / 100;
  const total = Math.round((net + tax) * 100) / 100;

  return (
    <section className="block" id="kainos">
      <div className="flex">
        <div>
          <div className="cap">Kampanijos skaičiuoklė</div>
          <h2>Kiek kainuos jūsų reklama?</h2>
        </div>
        <div className="tabs" role="group" aria-label="Laikotarpis">
          {DUR.map((d) => (
            <button key={d} aria-pressed={d === duration} onClick={() => setDuration(d)}>{d} sav.</button>
          ))}
        </div>
      </div>

      <div className="options">
        {packs.map(([t, p], i) => (
          <button key={t} className="card" aria-pressed={i === active} onClick={() => setActive(i)}>
            <i className="dot" />
            <strong>{num(t)}</strong>
            <small>transliacijų / sav.</small>
            <b>{num(p * duration)} €</b>
            <small>{cash(p / t)} už transliaciją</small>
          </button>
        ))}
      </div>

      <p className="fine">Kortelės suma rodoma <b style={{ color: 'var(--t)', fontWeight: 600 }}>už pasirinktą trukmę</b>. <b style={{ color: 'var(--t)', fontWeight: 600 }}>Transliacija</b> — vienas reklamos paleidimas ekrane.</p>
      <p className="fine">Kainos pateiktos be PVM — PVM (21 %) pridedamas. Skaičiuojama pagal savaitės įkainį, be galimų nuolaidų.</p>

      <div className="flex sum" aria-live="polite">
        <div><small>Iš viso transliacijų</small><strong>{num(times * duration)}</strong></div>
        <div><small>Suma be PVM</small><strong>{cash(net)}</strong></div>
        <div><small>PVM (21 %)</small><strong>{cash(tax)}</strong></div>
        <div><small>Iš viso su PVM</small><strong>{cash(total)}</strong></div>
        <a className="btn fill" href={'/portalas?tier=' + times + '&weeks=' + duration}>Tęsti užsakymą <span>→</span></a>
      </div>

      <a href="/portalas/politine" className="eBanner">
        <span className="symbol">
          <svg width="32" height="32" viewBox="0 0 32 32" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinejoin="round"><path d="M5 19h22v10H5zM5 19l3-6h2m12 0h2l3 6M10 16V3h12v13M8 16h16M13 9l2 2 4-5" /></svg>
        </span>
        <div>
          <h3>Politinė reklama <span className="year">2027</span></h3>
          <span>Savivaldybių tarybų ir merų rinkimai · Sausio 4 – kovo 6 d.</span>
        </div>
        <div className="ePrice"><b>150 € / sav. + PVM</b><span>300 transliacijų per savaitę</span></div>
        <strong>Rinktis politinę reklamą →</strong>
      </a>
    </section>
  );
}

export function Hdr() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <header className={'topbar' + (scrolled ? ' scrolled' : '') + (open ? ' menuopen' : '')}>
      <div className="wrap navbar">
        <a className="logo" href="#ekranas">Magic Box</a>
        <nav id="nav" className={open ? 'open' : ''} onClick={() => setOpen(false)}>
          <a href="#ekranas">Ekranas</a>
          <a href="#kainos">Kainos</a>
          <a href="#kaip">Kaip tai veikia</a>
          <a className="eLink" href="/portalas/politine">Politinė reklama <span className="year">2027</span></a>
          <a href="#duk">DUK</a>
        </nav>
        <a className="account" href="/portalas/paskyra">Mano paskyra ↗</a>
        <button className="menu" aria-label="Meniu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
      </div>
    </header>
  );
}
