'use client';
import { useEffect, useRef } from 'react';

// Reactive pixel-dot grid behind the hero + custom orange "pixel" cursor.
export function HeroFx() {
  const ref = useRef(null);
  const curRef = useRef(null);
  useEffect(() => {
    const c = ref.current, cur = curRef.current;
    if (!c || !c.getContext) return;
    const x = c.getContext('2d');
    const fine = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const gap = 26, base = 1.6, R = 160;
    let W = 0, H = 0, cols = 0, rows = 0, raf = 0;
    let mx = -9999, my = -9999, lastX = 0, lastY = 0, speed = 0, moved = false;

    function size() {
      const r = c.getBoundingClientRect();
      W = c.width = Math.max(1, Math.round(r.width));
      H = c.height = Math.max(1, Math.round(r.height));
      cols = Math.ceil(W / gap) + 1;
      rows = Math.ceil(H / gap) + 1;
    }
    function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
    function draw() {
      x.clearRect(0, 0, W, H);
      const sp = Math.min(1, speed / 26);
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const px = gx * gap + gap / 2, py = gy * gap + gap / 2;
          let rad = base, r = 72, g = 70, b = 66, al = 0.5;
          if (moved) {
            const d = Math.hypot(px - mx, py - my);
            if (d < R) {
              const prox = 1 - d / R;
              const amt = prox * (0.3 + 0.7 * sp);
              rad = base + prox * 2.4 * (0.5 + sp);
              r = lerp(72, 232, amt); g = lerp(70, 89, amt); b = lerp(66, 43, amt);
              al = 0.5 + 0.5 * amt;
            }
          }
          x.beginPath();
          x.arc(px, py, rad, 0, 6.2832);
          x.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + al + ')';
          x.fill();
        }
      }
      speed *= 0.9;
      raf = requestAnimationFrame(draw);
    }
    function onMove(e) {
      const r = c.getBoundingClientRect();
      const nx = e.clientX - r.left, ny = e.clientY - r.top;
      speed = Math.min(40, Math.hypot(nx - lastX, ny - lastY) + speed * 0.5);
      lastX = nx; lastY = ny; mx = nx; my = ny; moved = true;
      if (cur) cur.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px) translate(-50%,-50%)';
    }

    size();
    window.addEventListener('resize', size);
    if (reduce) { draw(); cancelAnimationFrame(raf); x.clearRect(0, 0, W, H); // one static frame
      // redraw static grid once
      moved = false; (function once(){ x.clearRect(0,0,W,H); for(let gy=0;gy<rows;gy++){for(let gx=0;gx<cols;gx++){const px=gx*gap+gap/2,py=gy*gap+gap/2;x.beginPath();x.arc(px,py,base,0,6.2832);x.fillStyle='rgba(72,70,66,0.5)';x.fill();}} })();
      return () => { window.removeEventListener('resize', size); };
    }
    if (fine) {
      document.body.style.cursor = 'none';
      window.addEventListener('mousemove', onMove);
      if (cur) cur.style.display = 'block';
    }
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
      window.removeEventListener('mousemove', onMove);
      document.body.style.cursor = '';
    };
  }, []);
  return (
    <>
      <canvas ref={ref} className="bgfx" aria-hidden="true" />
      <span ref={curRef} className="pxcursor" aria-hidden="true" style={{ display: 'none' }} />
    </>
  );
}

// Count-up to 19 278 when scrolled into view.
export function CarCount() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = 19278, dur = 1100;
    const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = fmt(target); return; }
    let t0 = null, raf = 0;
    const step = (ts) => {
      if (!t0) t0 = ts;
      const p = Math.min((ts - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(e * target));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    const run = () => { el.textContent = '0'; raf = requestAnimationFrame(step); };
    let io;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((es) => { es.forEach((x) => { if (x.isIntersecting) { io.disconnect(); run(); } }); });
      io.observe(el);
    } else { run(); }
    return () => { cancelAnimationFrame(raf); if (io) io.disconnect(); };
  }, []);
  return <div className="v" ref={ref} style={{ whiteSpace: 'nowrap' }} suppressHydrationWarning>19 278</div>;
}
