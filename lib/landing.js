import { mutate } from './store';

function err(m) { const e = new Error(m); e.userError = true; return e; }

export async function updateLanding(slides, actor = 'admin') {
  if (!Array.isArray(slides)) throw err('Neteisingi duomenys');
  const clean = slides.slice(0, 12).map((x) => ({
    kick: String(x.kick || '').slice(0, 120),
    h: String(x.h || '').slice(0, 160),
    s: String(x.s || '').slice(0, 400),
    img: String(x.img || '').slice(0, 600),
    video: String(x.video || '').slice(0, 600),
    imgPos: String(x.imgPos || '50% center').slice(0, 40),
    thumbPos: String(x.thumbPos || x.imgPos || '50% center').slice(0, 40)
  }));
  if (!clean.length) throw err('Reikia bent vienos skaidres');
  return mutate(actor, 'Pakeistas landing turinys', (st) => { st.landing = clean; return st.landing; });
}
