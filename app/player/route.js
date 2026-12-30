import { makeSched } from '../../lib/sched';

export const dynamic = 'force-dynamic';

const SCHED_SRC = makeSched.toString();

const PLAYER_JS = String.raw`
(function () {
  var S = (__SCHED__)();
  var qs = new URLSearchParams(location.search);
  var K = qs.get('k') || '';
  var DEBUG = qs.get('debug') === '1';
  var PREVIEW = qs.get('preview') === '1';
  var state = null, errors = [], nowPlaying = null, t0 = Date.now(), curIt = null, curStarted = 0;
  var counts = {};
  try { counts = JSON.parse(localStorage.getItem('ae_counts') || '{}') || {}; } catch (e) { counts = {}; }
  var vA = document.getElementById('vA'), vB = document.getElementById('vB');
  var img = document.getElementById('img'), frame = document.getElementById('frame');
  var dbg = document.getElementById('dbg'), msg = document.getElementById('msg');
  var visible = null;
  var objUrls = {};
  var canCache = typeof caches !== 'undefined';
  var pendingPN = null, lastPN = '';
  try { lastPN = localStorage.getItem('ae_pn') || ''; } catch (e) {}
  var kickRes = null, kickP = null;
  function newKick() { kickP = new Promise(function (r) { kickRes = r; }); }
  newKick();
  function kick() { var r = kickRes; newKick(); r('kick'); }
  function brk(p) { return Promise.race([p, kickP]); }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function log(e) { errors.push(new Date().toISOString().slice(11, 19) + ' ' + e); if (errors.length > 20) errors.shift(); if (DEBUG) draw(); }
  function saveCounts() { try { localStorage.setItem('ae_counts', JSON.stringify(counts)); } catch (e) {} }
  function draw() {
    if (!DEBUG) return;
    dbg.style.display = 'block';
    dbg.textContent = 'v' + (state ? state.version : '-') + ' | ' + (nowPlaying ? nowPlaying.creative + ' (' + nowPlaying.campaignId + ')' : 'tuščia') + ' | ' + errors.slice(-3).join(' · ');
  }
  function show(which) {
    [vA, vB, img, frame].forEach(function (el) {
      el.style.opacity = el === which ? '1' : '0';
      if (el !== which && el.tagName === 'VIDEO' && !el.paused) { try { el.pause(); el.loop = false; } catch (e) {} }
    });
    visible = which;
  }

  // Smoothness meter: counts frames that took too long (visible stutter).
  var jank = { g50: 0, g100: 0, max: 0 }, lastF = 0;
  function frameTick(t) {
    if (lastF) { var g = t - lastF; if (g > 50) jank.g50++; if (g > 100) jank.g100++; if (g > jank.max) jank.max = Math.round(g); }
    lastF = t; requestAnimationFrame(frameTick);
  }
  requestAnimationFrame(frameTick);
  function dropped() {
    var n = 0;
    [vA, vB].forEach(function (v) {
      try { if (v.getVideoPlaybackQuality) n += v.getVideoPlaybackQuality().droppedVideoFrames; else if (v.webkitDroppedFrameCount != null) n += v.webkitDroppedFrameCount; } catch (e) {}
    });
    return n;
  }

  async function warm(s) {
    if (!canCache) return;
    try {
      var cache = await caches.open('ae-media-v1');
      var want = {};
      (s.creatives || []).forEach(function (c) { if (c.kind === 'video' || c.kind === 'image') want[c.url] = 1; });
      var keys = await cache.keys();
      for (var i = 0; i < keys.length; i++) {
        if (!want[keys[i].url]) { await cache.delete(keys[i]); if (objUrls[keys[i].url]) { URL.revokeObjectURL(objUrls[keys[i].url]); delete objUrls[keys[i].url]; } }
      }
      for (var u in want) {
        var hit = await cache.match(u);
        if (!hit) {
          try { var r = await fetch(u, { mode: 'cors' }); if (r.ok) await cache.put(u, r); } catch (e) { log('cache ' + e); }
        }
      }
    } catch (e) { log('warm ' + e); }
  }

  async function src(url) {
    if (objUrls[url]) return objUrls[url];
    if (!canCache) return url;
    try {
      var cache = await caches.open('ae-media-v1');
      var hit = await cache.match(url);
      if (hit) { var b = await hit.blob(); objUrls[url] = URL.createObjectURL(b); return objUrls[url]; }
    } catch (e) { log('src ' + e); }
    return url;
  }

  async function refresh() {
    try {
      var r = await fetch('/api/player/state?k=' + encodeURIComponent(K) + '&v=' + (state ? state.version : 0) + '&t=' + Date.now(), { cache: 'no-store' });
      if (r.status === 403) { msg.style.display = 'flex'; msg.textContent = 'Neteisingas grotuvo raktas'; return; }
      if (r.ok) {
        var s = await r.json();
        if (s.same) { draw(); return; }
        state = s;
        if (s.playNow && s.playNow.id !== lastPN) {
          lastPN = s.playNow.id; try { localStorage.setItem('ae_pn', lastPN); } catch (e) {}
          pendingPN = s.playNow; kick();
        }
        try { localStorage.setItem('ae_state', JSON.stringify(s)); } catch (e) {}
        warm(s);
      }
    } catch (e) { log('state ' + e); }
    if (!state) { try { state = JSON.parse(localStorage.getItem('ae_state')); } catch (e) {} }
    draw();
  }

  function count(it, sec) {
    if (PREVIEW) return;
    var t = S.lt(new Date());
    var d = counts[t.date] = counts[t.date] || {};
    var h = d[t.hour] = d[t.hour] || {};
    var c = h[it.campaignId] = h[it.campaignId] || { plays: 0, sec: 0 };
    c.plays += 1; c.sec += Math.round(sec);
    saveCounts();
  }

  // Each batch gets an id and is kept until the server confirms it, then retried with the
  // SAME id — the server stores one file per id, so a retry can never double-count.
  function newBid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function takePending() {
    var p = null; try { p = JSON.parse(localStorage.getItem('ae_pending') || 'null'); } catch (e) {}
    if (p && p.bid && p.counts) return p;
    var any = false; for (var k in counts) { any = true; break; }
    if (!any) return null;
    p = { bid: newBid(), counts: counts }; counts = {}; saveCounts();
    try { localStorage.setItem('ae_pending', JSON.stringify(p)); } catch (e) {}
    return p;
  }
  async function flush() {
    if (PREVIEW) return;
    var p = takePending();
    try {
      var r = await fetch('/api/player/pop', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ k: K, bid: p ? p.bid : null, counts: p ? p.counts : {}, nowPlaying: nowPlaying, info: { ua: navigator.userAgent, w: innerWidth, h: innerHeight, uptimeMin: Math.round((Date.now() - t0) / 60000), jank: { g50: jank.g50, g100: jank.g100, maxMs: jank.max, dropped: dropped() }, stateVersion: state ? state.version : null, errors: errors.slice(-10) } })
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      if (p) { try { localStorage.removeItem('ae_pending'); } catch (e) {} }
      jank = { g50: 0, g100: 0, max: 0 };
    } catch (e) { log('pop ' + e); }
  }

  function waitEvent(el, names, ms) {
    return new Promise(function (res) {
      var done = false;
      function fin(v) { if (done) return; done = true; names.forEach(function (n) { el.removeEventListener(n, h); }); clearTimeout(tm); res(v); }
      function h(e) { fin(e.type); }
      names.forEach(function (n) { el.addEventListener(n, h); });
      var tm = setTimeout(function () { fin('timeout'); }, ms);
    });
  }

  async function prepVideo(el, url) {
    var s = await src(url);
    if (el.getAttribute('data-u') !== url) {
      el.setAttribute('data-u', url);
      el.src = s;
      try { el.load(); } catch (e) {}
    }
    // Tizen/S-Player safety: some players ignore the loop property. When a clip
    // ends while it is meant to loop, restart it ourselves so a single looping ad
    // never freezes on its last frame.
    if (!el.getAttribute('data-loopfix')) {
      el.setAttribute('data-loopfix', '1');
      el.addEventListener('ended', function () {
        if (el.loop) { try { el.currentTime = 0; var p = el.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
      });
    }
  }

  async function playItem(it, next) {
    var cr = it.creative, d = it.duration;
    nowPlaying = { creative: cr.name, campaignId: it.campaignId, at: new Date().toISOString() };
    draw();
    var started = Date.now(); curIt = it; curStarted = started;
    var nextSame = !!(next && next.creative && next.creative.url === cr.url && cr.kind === 'video');
    if (cr.kind === 'video' && visible && visible.tagName === 'VIDEO' && visible.loop && visible.getAttribute('data-u') === cr.url && !visible.paused) {
      // Same clip again: it is already looping seamlessly, just keep it running.
      if (!nextSame) visible.loop = false;
      var rs = await brk(sleep(d * 1000));
      if (rs === 'kick') { try { visible.pause(); visible.loop = false; } catch (e) {} }
    } else if (cr.kind === 'video') {
      var el = visible === vA ? vB : vA;
      await prepVideo(el, cr.url);
      if (el.readyState < 3) await waitEvent(el, ['canplay', 'canplaythrough', 'error'], it.urgent ? 20000 : 6000);
      try { el.currentTime = 0; } catch (e) {}
      var p = el.play();
      if (p && p.catch) p.catch(function (e) { log('play ' + e); });
      show(el);
      el.loop = nextSame;
      if (next && next.creative.kind === 'video' && !nextSame) {
        var other = el === vA ? vB : vA;
        setTimeout(function () { prepVideo(other, next.creative.url); }, 800);
      }
      var r = nextSame ? await brk(sleep(d * 1000)) : await brk(waitEvent(el, ['ended', 'error'], (d + 4) * 1000));
      if (r === 'kick') { try { el.pause(); } catch (e) {} }
      if (r === 'error') log('video klaida: ' + cr.name);
      if (r === 'timeout') { try { el.pause(); } catch (e) {} }
    } else if (cr.kind === 'image') {
      img.src = await src(cr.url);
      await waitEvent(img, ['load', 'error'], 4000);
      show(img);
      await brk(sleep(d * 1000));
    } else {
      frame.src = cr.url;
      show(frame);
      await brk(sleep(d * 1000));
      frame.src = 'about:blank';
    }
    var played = (Date.now() - started) / 1000;
    if (played >= Math.min(d, 10) * 0.8) count(it, Math.min(played, d));
    curIt = null;
  }

  async function playUrgent() {
    var pn = pendingPN; pendingPN = null;
    var cr = (state.creatives || []).filter(function (c) { return c.id === pn.creativeId; })[0];
    if (!cr) { log('rodyti dabar: klipo nėra'); return; }
    var d = cr.durationSec || (state.settings && state.settings.slotSec) || 10;
    try { await playItem({ campaignId: pn.campaignId || 'rodyti-dabar', creative: cr, duration: d, urgent: true }, null); } catch (e) { log('urgent ' + e); }
  }

  function maybeReload() {
    var t = S.lt(new Date());
    if (Date.now() - t0 > 20 * 3600 * 1000 && t.hour === 4) location.reload();
  }

  async function run() {
    var loopNo = Math.floor(Date.now() / 120000);
    while (true) {
      if (!state) { await sleep(3000); continue; }
      var items = [];
      try { items = S.buildLoop(state, new Date(), loopNo++); } catch (e) { log('loop ' + e); }
      if (!items.length) { show(null); nowPlaying = null; draw(); if (pendingPN) { await playUrgent(); continue; } await brk(sleep(15000)); maybeReload(); continue; }
      var builtV = state.version, thisLoop = loopNo - 1;
      for (var i = 0; i < items.length; i++) {
        if (pendingPN) await playUrgent();
        if (state.version !== builtV) {
          // New campaign or clip: rebuild this loop at once and keep the position.
          try { var fresh = S.buildLoop(state, new Date(), thisLoop); if (fresh.length) items = fresh; } catch (e) { log('loop ' + e); }
          builtV = state.version;
          if (i >= items.length) break;
        }
        try { await playItem(items[i], items[i + 1] || items[0]); } catch (e) { log('item ' + e); await sleep(1000); }
      }
      maybeReload();
    }
  }

  if (!K) { msg.style.display = 'flex'; msg.textContent = 'Trūksta grotuvo rakto (?k=...)'; return; }
  document.addEventListener('click', function () { try { (visible && visible.play) && visible.play(); } catch (e) {} });
  refresh().then(run);
  setInterval(refresh, 5 * 1000);
  setInterval(flush, 60 * 1000);
  // Watchdog: some players (Samsung Tizen S-Player) stop a clip after one play and
  // ignore the loop property, leaving a frozen/black frame. Every 2s, if the visible
  // video has ended or stalled, restart it so a single looping ad never gets stuck.
  var wdLast = -1, wdStuck = 0;
  setInterval(function () {
    try {
      var v = visible;
      if (!v || v.tagName !== 'VIDEO' || !v.getAttribute('data-u')) { wdLast = -1; wdStuck = 0; return; }
      if (v.ended) { try { v.currentTime = 0; var p0 = v.play(); if (p0 && p0.catch) p0.catch(function () {}); } catch (e) {} return; }
      var ct = v.currentTime || 0;
      if (!v.paused && Math.abs(ct - wdLast) < 0.05) { wdStuck++; } else { wdStuck = 0; }
      wdLast = ct;
      if (v.paused || wdStuck >= 3) {
        try { if (v.currentTime >= (v.duration || 1) - 0.1) v.currentTime = 0; var p1 = v.play(); if (p1 && p1.catch) p1.catch(function () {}); } catch (e) {}
        wdStuck = 0;
      }
    } catch (e) {}
  }, 2000);
  function flushBeacon() {
    try {
      if (curIt) { var pl = (Date.now() - curStarted) / 1000, dd = curIt.duration; if (pl >= Math.min(dd, 10) * 0.8) { count(curIt, Math.min(pl, dd)); curIt = null; } }
      if (!navigator.sendBeacon) return;
      var p = takePending(); if (!p) return;
      var body = JSON.stringify({ k: K, bid: p.bid, counts: p.counts, nowPlaying: nowPlaying, info: { ua: navigator.userAgent, uptimeMin: Math.round((Date.now() - t0) / 60000), stateVersion: state ? state.version : null } });
      navigator.sendBeacon('/api/player/pop', new Blob([body], { type: 'application/json' }));
      // keep ae_pending: the next flush resends the same id; the server dedupes by id
    } catch (e) {}
  }
  window.addEventListener('pagehide', flushBeacon);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushBeacon(); });
  setTimeout(flush, 60 * 1000);
})();
`;

const HTML = (js) => `<!doctype html>
<html lang="lt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Alytus Corner grotuvas</title>
<style>
html,body{margin:0;padding:0;background:#000;width:100%;height:100%;overflow:hidden;cursor:none}
.l{position:absolute;top:0;left:0;right:0;bottom:0;width:100%;height:100%;border:0;object-fit:contain;background:#000;opacity:0;}
#dbg{position:absolute;left:8px;bottom:8px;z-index:9;display:none;font:14px/1.3 monospace;color:#0f0;background:rgba(0,0,0,.6);padding:4px 8px}
#msg{position:absolute;top:0;left:0;right:0;bottom:0;z-index:8;display:none;align-items:center;justify-content:center;color:#888;font:24px sans-serif}
</style></head>
<body>
<video id="vA" class="l" muted playsinline preload="auto"></video>
<video id="vB" class="l" muted playsinline preload="auto"></video>
<img id="img" class="l" alt="">
<iframe id="frame" class="l" allow="autoplay" scrolling="no"></iframe>
<div id="msg"></div><div id="dbg"></div>
<script>${js}</script>
</body></html>`;

export async function GET() {
  const js = PLAYER_JS.replace('__SCHED__', () => SCHED_SRC);
  return new Response(HTML(js), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
