import sharp from 'sharp';
import * as gifencNS from 'gifenc';
const G = gifencNS.GIFEncoder ? gifencNS : (gifencNS.default && gifencNS.default.GIFEncoder ? gifencNS.default : gifencNS.default.default);
const { GIFEncoder, quantize, applyPalette } = G;
import { put } from '@vercel/blob';
import { fitCorner } from './heromap.js';

// Per-order confirmation GIF: the seamless 21:9 dusk loop (cars keep driving) with the client's
// own ad mapped onto the L-screen. Base frames come from one tall JPEG sprite (72 frames, 12 fps),
// the screen map is a per-pixel UV map at GIF size, made from the same camera as the photo hero.
const FW = 840, FH = 360, N = 72, DELAY = 83; // ~12 fps
let cache = null;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

async function load(origin) {
  if (cache) return cache;
  const [mapBuf, spriteBuf] = await Promise.all([
    fetch(`${origin}/email/loop_uvmap.bin`).then((r) => r.arrayBuffer()),
    fetch(`${origin}/email/loop_sprite.jpg`).then((r) => r.arrayBuffer()),
  ]);
  const [x0, y0, w, h] = new Int32Array(mapBuf, 0, 4);
  const n = w * h;
  const u = new Float32Array(mapBuf, 16, n), v = new Float32Array(mapBuf, 16 + 4 * n, n), a = new Float32Array(mapBuf, 16 + 8 * n, n);
  const sprite = await sharp(Buffer.from(spriteBuf)).removeAlpha().raw().toBuffer();
  cache = { x0, y0, w, h, u, v, a, sprite };
  return cache;
}

export async function renderHeroGif(adBuffer, origin) {
  const M = await load(origin);
  const full = await sharp(adBuffer).resize(2160, 720, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const AW = 1080, AH = 360;
  const ad = await sharp(fitCorner(full).raw, { raw: { width: 2160, height: 720, channels: 3 } })
    .resize(AW, AH, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
  // the screen layer is the same in every frame: sample it once
  const layer = new Float32Array(M.w * M.h * 3);
  for (let k = 0; k < M.w * M.h; k++) {
    if (M.a[k] <= 0.001) continue;
    const fx = Math.min(Math.max(M.u[k] * AW - 0.5, 0), AW - 1.001), fy = Math.min(Math.max((1 - M.v[k]) * AH - 0.5, 0), AH - 1.001);
    const ix = fx | 0, iy = fy | 0, dx = fx - ix, dy = fy - iy;
    const p00 = (iy * AW + ix) * 3, p10 = p00 + 3, p01 = p00 + AW * 3, p11 = p01 + 3;
    for (let c = 0; c < 3; c++) layer[k * 3 + c] = (ad[p00 + c] * (1 - dx) + ad[p10 + c] * dx) * (1 - dy) + (ad[p01 + c] * (1 - dx) + ad[p11 + c] * dx) * dy;
  }
  const frames = [];
  for (let f = 0; f < N; f++) {
    const rgba = new Uint8Array(FW * FH * 4);
    const off = f * FW * FH * 3;
    for (let i = 0, j = 0; i < FW * FH; i++, j += 4) { rgba[j] = M.sprite[off + i * 3]; rgba[j + 1] = M.sprite[off + i * 3 + 1]; rgba[j + 2] = M.sprite[off + i * 3 + 2]; rgba[j + 3] = 255; }
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
      const k = y * M.w + x, al = M.a[k]; if (al <= 0.001) continue;
      const o = ((M.y0 + y) * FW + (M.x0 + x)) * 4;
      for (let c = 0; c < 3; c++) rgba[o + c] = Math.round(rgba[o + c] * (1 - al) + layer[k * 3 + c] * al);
    }
    // fixed ordered dither (same pattern every frame, so the sky has no bands and nothing flickers)
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const d = (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 1.1, o = (y * FW + x) * 4;
      for (let c = 0; c < 3; c++) rgba[o + c] = Math.max(0, Math.min(255, Math.round(rgba[o + c] + d)));
    }
    frames.push(rgba);
  }
  // one shared palette from a few frames keeps the loop flicker-free
  const sample = new Uint8Array(FW * FH * 4 * 4);
  [0, 18, 36, 54].forEach((f, i) => sample.set(frames[f], i * FW * FH * 4));
  const palette = quantize(sample, 255);
  const TI = palette.length; palette.push([0, 0, 0]); // extra slot = "unchanged" (transparent)
  const gif = GIFEncoder();
  let prev = null;
  frames.forEach((rgba, i) => {
    const idx = applyPalette(rgba, palette.slice(0, TI));
    if (prev) {
      // pixels that keep the same colour as the frame before become transparent: the GIF only
      // stores what moves (the cars), which keeps the file small
      const out = new Uint8Array(idx.length);
      for (let p = 0; p < idx.length; p++) {
        const a = palette[idx[p]], b = palette[prev[p]];
        if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 30) out[p] = TI;
        else { out[p] = idx[p]; prev[p] = idx[p]; }
      }
      gif.writeFrame(out, FW, FH, { palette, delay: DELAY, transparent: true, transparentIndex: TI, dispose: 1 });
    } else gif.writeFrame(idx, FW, FH, { palette, delay: DELAY, repeat: 0 });
    if (!prev) prev = idx;
  });
  gif.finish();
  return Buffer.from(gif.bytes());
}

// One still frame (3 s in, or the first frame for short clips) from a video ad, as PNG.
export async function videoFrame(buf) {
  const { default: ffmpeg } = await import('ffmpeg-static');
  const { spawn } = await import('child_process');
  const fs = await import('fs/promises');
  const f = `/tmp/ad-${Date.now()}-${Math.random().toString(36).slice(2)}.mp4`;
  await fs.writeFile(f, buf);
  const grab = (ss) => new Promise((res, rej) => {
    const p = spawn(ffmpeg, ['-v', 'error', '-ss', String(ss), '-i', f, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-']);
    const out = []; p.stdout.on('data', (d) => out.push(d)); p.on('error', rej);
    p.on('close', () => res(Buffer.concat(out)));
  });
  try {
    let png = await grab(3);
    if (!png.length) png = await grab(0);
    if (!png.length) throw new Error('no frame');
    return png;
  } finally { fs.unlink(f).catch(() => {}); }
}

// Returns a public URL of the order's GIF, or null (video ads / any failure → caller falls back).
export async function heroGifForOrder({ adUrl, kind, track, origin }) {
  try {
    if (!adUrl) return null;
    let adBuf = Buffer.from(await fetch(adUrl).then((r) => r.arrayBuffer()));
    const isVideo = kind === 'video' || /\.(mp4|mov|webm)(\?|$)/i.test(adUrl) || adBuf.slice(4, 8).toString() === 'ftyp';
    if (isVideo) adBuf = await videoFrame(adBuf);
    const gif = await renderHeroGif(adBuf, origin);
    const r = await put(`email/hero-${track || Date.now()}.gif`, gif, { access: 'public', contentType: 'image/gif', addRandomSuffix: true });
    return r.url;
  } catch (e) {
    console.error('heroGifForOrder failed:', e && (e.stack || e.message));
    return null;
  }
}
