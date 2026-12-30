export const dynamic = 'force-static';

const IMG = 'https://9mgl5647g9lzo8nb.public.blob.vercel-storage.com/media/kalibracija_2160x720-qnQJGicTIjoarkfjL36LNPmMXTMY2e.png';

export async function GET() {
  const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icon.png" type="image/png"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kalibracija</title><style>html,body{margin:0;padding:0;background:#000;width:100%;height:100%;overflow:hidden}img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill}#s{position:absolute;right:8px;top:8px;font:14px monospace;color:#fff;background:#000;padding:2px 6px}</style></head><body><img src="${IMG}" alt=""><div id="s"></div><script>document.getElementById('s').textContent=innerWidth+'x'+innerHeight;</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
