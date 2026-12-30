// Per-order hero "map engine": puts a client's ad onto the LED screen in the fixed
// evening hero photo. The screen geometry was solved once in Blender (camera matched
// to the photo via solvePnP, real 4.8 m side + 9.6 m front planes) and baked into a
// per-pixel UV map (public/email/hero_uvmap.bin). Here we only sample the ad through
// that map — pure code, no browser, no Blender.
//
// The screen box (bezel + depth returns) is ray-traced from the same Blender-matched camera
// with 4x4 supersampling (exact edges) and stored as public/email/hero_bezel.png; it fully
// covers the old screen in the photo, so no remnants leak at the edges.
// Map file: Int32[x0,y0,w,h] then Float32 u[w*h], v[w*h], a[w*h] (row-major crop).
// Ad template: 2160x720 (side = x 0-720, front = x 720-2160). Images only; for video
// ads the caller falls back to the default hero.
import sharp from 'sharp';
import { put } from '@vercel/blob';

const AD_W = 864, AD_H = 288; // prefiltered ad size (anti-aliasing for the small screen)
let cache = null;
// Film grain matched to the hero photo (high-pass std ~1.5), so the rendered frame and
// screen don't look flat/CG next to the real photo. Deterministic PRNG, ~gaussian.
const GRAIN = 1.6;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function grainFn(seed) { const r = rng(seed); return () => (r() + r() + r() - 1.5) * 2 * GRAIN; }

async function loadAssets(origin) {
  if (cache) return cache;
  const [mapBuf, baseBuf, bezBuf, spillBuf] = await Promise.all([
    fetch(`${origin}/email/hero_uvmap.bin`).then((r) => r.arrayBuffer()),
    fetch(`${origin}/email/hero_base.jpg`).then((r) => r.arrayBuffer()),
    fetch(`${origin}/email/hero_bezel.png`).then((r) => r.arrayBuffer()),
    fetch(`${origin}/email/hero_spill.png`).then((r) => r.arrayBuffer()),
  ]);
  // where the screen's light falls on the wall/glass below it (grey mask, from the photo itself)
  const spill = (await sharp(Buffer.from(spillBuf)).greyscale().raw().toBuffer({ resolveWithObject: true })).data;
  const hdr = new Int32Array(mapBuf, 0, 4);
  const [x0, y0, w, h] = hdr;
  const n = w * h;
  const u = new Float32Array(mapBuf, 16, n);
  const v = new Float32Array(mapBuf, 16 + n * 4, n);
  const a = new Float32Array(mapBuf, 16 + n * 8, n);
  const base = await sharp(Buffer.from(baseBuf)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // bake the Blender-modelled screen frame (bezel + depth returns) into the base once
  const bez = await sharp(Buffer.from(bezBuf)).ensureAlpha().raw().toBuffer();
  const bd = base.data;
  const g0 = grainFn(7);
  for (let i = 0, j = 0; i < bd.length; i += 3, j += 4) {
    const al = bez[j + 3] / 255;
    if (al > 0) { const n = g0() * al; for (let c = 0; c < 3; c++) bd[i + c] = Math.max(0, Math.min(255, Math.round(bd[i + c] * (1 - al) + bez[j + c] * al + n))); }
  }
  cache = { x0, y0, w, h, u, v, a, spill, base: bd, W: base.info.width, H: base.info.height };
  return cache;
}

// Corner auto-fit: the screen folds at x=792 of the 2160x720 template (side 0-792, front 792-2160; confirmed on the real screen).
// Many ads put their own panel break somewhere in the corner band (e.g. 720). Find a hard vertical
// break that runs top-to-bottom in 600-900 and stretch the two halves so it lands exactly on the fold.
export const FOLD = 792;
export function findCornerBreak(raw, W = 2160, H = 720) {
  // A panel break may run the full height or only through part of the ad (e.g. a header strip),
  // so score each column over the whole height and over top / middle / bottom thirds.
  const bands = [[4, H - 4], [4, H / 3], [H / 3, 2 * H / 3], [2 * H / 3, H - 4]];
  let best = -1, bestScore = 0;
  for (let x = 600; x < 900; x++) {
    let score = 0;
    bands.forEach(([a, b], bi) => {
      let hits = 0, n = 0;
      for (let y = Math.ceil(a); y < b; y += 3) {
        const o = (y * W + x) * 3;
        const d = Math.abs(raw[o] - raw[o + 3]) + Math.abs(raw[o + 1] - raw[o + 4]) + Math.abs(raw[o + 2] - raw[o + 5]);
        if (d > 36) hits++; n++;
      }
      const sc = (hits / n) * (bi === 0 ? 1 : 0.9);
      if (sc > score) score = sc;
    });
    if (score > bestScore) { bestScore = score; best = x + 1; }
  }
  return bestScore >= 0.6 ? best : null;
}
export function fitCorner(raw, W = 2160, H = 720) {
  const c = findCornerBreak(raw, W, H);
  if (c == null || Math.abs(c - FOLD) < 6) return { raw, moved: 0 };
  const out = Buffer.alloc(raw.length);
  for (let x = 0; x < W; x++) {
    const sx = x < FOLD ? x * c / FOLD : c + (x - FOLD) * (W - c) / (W - FOLD);
    const i0 = Math.min(Math.floor(sx), W - 1), i1 = Math.min(i0 + 1, W - 1), f = sx - i0;
    for (let y = 0; y < H; y++) {
      const o = (y * W + x) * 3, a = (y * W + i0) * 3, b = (y * W + i1) * 3;
      for (let k = 0; k < 3; k++) out[o + k] = Math.round(raw[a + k] * (1 - f) + raw[b + k] * f);
    }
  }
  return { raw: out, moved: c - FOLD };
}

// Build the hero image (JPEG buffer) with the given ad on the screen.
export async function renderHero(adBuffer, origin) {
  const M = await loadAssets(origin);
  const full = await sharp(adBuffer).resize(2160, 720, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const fitted = fitCorner(full).raw;
  const ad = await sharp(fitted, { raw: { width: 2160, height: 720, channels: 3 } })
    .resize(AD_W, AD_H, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
  const out = Buffer.from(M.base);
  // screen layer (RGBA, full frame) for the glow pass
  const layer = Buffer.alloc(M.W * M.H * 4);
  const g = grainFn(11);
  for (let j = 0; j < M.h; j++) {
    for (let i = 0; i < M.w; i++) {
      const k = j * M.w + i, al = M.a[k];
      if (al <= 0.0001) continue;
      // bilinear sample of the ad at (u, 1-v)
      const fx = Math.min(Math.max(M.u[k] * AD_W - 0.5, 0), AD_W - 1.001);
      const fy = Math.min(Math.max((1 - M.v[k]) * AD_H - 0.5, 0), AD_H - 1.001);
      const ix = fx | 0, iy = fy | 0, dx = fx - ix, dy = fy - iy;
      const p00 = (iy * AD_W + ix) * 3, p10 = p00 + 3, p01 = p00 + AD_W * 3, p11 = p01 + 3;
      const X = M.x0 + i, Y = M.y0 + j, o = (Y * M.W + X) * 3, l = (Y * M.W + X) * 4;
      const n = g() * al;
      for (let c = 0; c < 3; c++) {
        const s = (ad[p00 + c] * (1 - dx) + ad[p10 + c] * dx) * (1 - dy) + (ad[p01 + c] * (1 - dx) + ad[p11 + c] * dx) * dy;
        out[o + c] = Math.max(0, Math.min(255, Math.round(out[o + c] * (1 - al) + s * al + n)));
        layer[l + c] = Math.round(s * al);
      }
      layer[l + 3] = 255;
    }
  }
  // light spill on the wall in the ad's own colour (pink ad -> pink light, blue -> blue, white -> neutral)
  let sr = 0, sg = 0, sb = 0, sn = 0;
  for (let i = 0; i < ad.length; i += 3 * 7) { sr += ad[i]; sg += ad[i + 1]; sb += ad[i + 2]; sn++; }
  const avg = [sr / sn, sg / sn, sb / sn];
  const SPILL = 0.85;
  for (let p = 0, o = 0; p < M.spill.length; p++, o += 3) {
    const m = M.spill[p]; if (!m) continue;
    const k = (m / 255) * SPILL;
    for (let c = 0; c < 3; c++) { const add = avg[c] * k; out[o + c] = Math.round(255 - (255 - out[o + c]) * (255 - add) / 255); }
  }
  // emissive glow: blur the lit screen and add it on top (screen blend)
  const glow = await sharp(layer, { raw: { width: M.W, height: M.H, channels: 4 } }).removeAlpha().blur(18).linear(0.05, 0).png().toBuffer();
  return sharp(out, { raw: { width: M.W, height: M.H, channels: 3 } })
    .composite([{ input: glow, blend: 'screen' }])
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}

// Render and upload; returns a public URL, or null if anything fails (caller uses default hero).
export async function heroForOrder({ adUrl, kind, track, origin }) {
  try {
    if (!adUrl || kind === 'video' || /\.(mp4|mov|webm)(\?|$)/i.test(adUrl)) return null;
    const adBuf = Buffer.from(await fetch(adUrl).then((r) => r.arrayBuffer()));
    const jpg = await renderHero(adBuf, origin);
    const r = await put(`email/hero-${track || Date.now()}.jpg`, jpg, { access: 'public', contentType: 'image/jpeg', addRandomSuffix: true });
    return r.url;
  } catch (e) {
    return null;
  }
}

// Idle/off state: the building with a dark (switched-off) screen. Used when no clip is
// loaded (demo / signed-out preview) and for the explicit power-off state — truthful, never a fake artwork.
export async function renderIdle(origin){
  const dark = await sharp({ create: { width: 2160, height: 720, channels: 3, background: { r: 10, g: 11, b: 13 } } }).jpeg().toBuffer();
  return renderHero(dark, origin);
}
