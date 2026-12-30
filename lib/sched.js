// Self-contained scheduling logic. Used on the server AND injected into the
// player page via makeSched.toString(), so it must not use imports or closures
// over module scope.
export function makeSched() {
  var TZ = 'Europe/Vilnius';

  var PACKAGES = {
    puse: { label: 'Vienas ciklas (kas 4 min.)', slots: 1, parity: 'half', hours: null, unit: 'sav.', price: 160, note: 'kas antrą 2 min. ciklą' },
    standartas: { label: 'Standartas', slots: 1, parity: 'all', hours: null, unit: 'sav.', price: 320, note: 'kas 2 min. visą dieną' },
    piko: { label: 'Piko valandos', slots: 1, parity: 'all', hours: [[7, 9], [16, 18]], unit: 'sav.', price: 160, note: '07–09 ir 16–18 val.' },
    '3d': { label: '3D kampas', slots: 2, parity: 'all', hours: null, unit: 'sav.', price: 690, note: 'iki 20 s klipas, kas 2 min.' },
    renginys: { label: 'Renginio diena', takeover: true, unit: 'd.', price: 450, note: 'visas ekranas' },
    eskimi: { label: 'Eskimi (programinė)', slots: 1, parity: 'all', hours: null, unit: '', price: 0, note: 'programinės reklamos vieta' },
    vidine: { label: 'Vidinė / nemokama', slots: 1, parity: 'all', hours: null, unit: '', price: 0, note: 'savo arba nemokama reklama' }
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Local Lithuanian time parts, independent of the device time zone.
  function lt(d) {
    d = d || new Date();
    try {
      var f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
      var p = {};
      f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      var h = parseInt(p.hour, 10) % 24;
      return { date: p.year + '-' + p.month + '-' + p.day, hour: h, minute: parseInt(p.minute, 10), second: parseInt(p.second, 10) };
    } catch (e) {
      return { date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds() };
    }
  }

  function addDays(dateStr, n) {
    var d = new Date(dateStr + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function weekday(dateStr) { // 1 = Monday ... 7 = Sunday
    var w = new Date(dateStr + 'T12:00:00Z').getUTCDay();
    return w === 0 ? 7 : w;
  }

  function hoursHit(hours, hour) {
    if (!hours || !hours.length) return true;
    for (var i = 0; i < hours.length; i++) if (hour >= hours[i][0] && hour < hours[i][1]) return true;
    return false;
  }

  function hoursOverlap(a, b) {
    if (!a || !a.length || !b || !b.length) return true;
    for (var i = 0; i < a.length; i++) for (var j = 0; j < b.length; j++) {
      if (a[i][0] < b[j][1] && b[j][0] < a[i][1]) return true;
    }
    return false;
  }

  function parityOverlap(a, b) {
    a = a || 'all'; b = b || 'all';
    return a === 'all' || b === 'all' || a === b;
  }

  // ---- Politinė reklama (2027 rinkimai) ----
  // settings.political: { airFrom, airTo, round2From, round2To, sharePct, peaks:[{from:'07:15',to:'08:15'}], reserve:{enabled,email,peakPct,offPct} }
  function hm(x) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(x || '')); return m ? Number(m[1]) + Number(m[2]) / 60 : null; }
  // same defaults as lib/political.js POL_DEFAULTS (kept here: this file must stay self-contained)
  var POL_FALLBACK = { airFrom: '2027-01-04', airTo: '2027-03-06', sharePct: 50, peaks: [{ from: '07:15', to: '08:15' }, { from: '11:30', to: '13:30' }, { from: '16:15', to: '17:15' }], reserve: { enabled: false } };
  function polCfg(settings) { return (settings && settings.political) || POL_FALLBACK; }
  function polPeaks(settings) {
    var p = polCfg(settings); var list = (p && p.peaks) || [];
    var out = [];
    for (var i = 0; i < list.length; i++) { var a = hm(list[i].from), b = hm(list[i].to); if (a != null && b != null && b > a) out.push([a, b]); }
    return out;
  }
  function polOffPeak(settings) {
    var o = settings && settings.openHour != null ? settings.openHour : 6;
    var c = settings && settings.closeHour != null ? settings.closeHour : 24;
    var pk = polPeaks(settings).slice().sort(function (x, y) { return x[0] - y[0]; });
    var out = [], cur = o;
    for (var i = 0; i < pk.length; i++) { if (pk[i][0] > cur) out.push([cur, Math.min(pk[i][0], c)]); cur = Math.max(cur, pk[i][1]); }
    if (cur < c) out.push([cur, c]);
    return out;
  }
  function polWindows(settings) {
    var p = polCfg(settings); if (!p) return [];
    var w = [];
    if (p.airFrom && p.airTo) w.push([p.airFrom, p.airTo]);
    if (p.round2From && p.round2To) w.push([p.round2From, p.round2To]);
    return w;
  }
  function polInWindow(settings, date) {
    var w = polWindows(settings);
    for (var i = 0; i < w.length; i++) if (date >= w[i][0] && date <= w[i][1]) return true;
    return false;
  }
  function polShare(settings) { var p = polCfg(settings); var v = p && p.sharePct != null ? Number(p.sharePct) : 50; return Math.max(0, Math.min(100, v)) / 100; }
  function polReserved(c, settings) {
    var p = polCfg(settings); var r = p && p.reserve;
    return !!(r && r.enabled && r.email && c.contact && String(c.contact).trim().toLowerCase() === String(r.email).trim().toLowerCase());
  }
  // Hours a campaign may play in. Political ads of non-reserved clients avoid the peaks while the
  // exclusive reservation is on (peak political airtime belongs to the reserve holder).
  function effHours(c, settings) {
    if (c.political) {
      var p = polCfg(settings); var r = p && p.reserve;
      if (r && r.enabled && !polReserved(c, settings) && Number(r.peakPct) >= 100) return polOffPeak(settings);
      return null;
    }
    return c.hours || null;
  }
  function hoursLen(hours, settings) {
    var o = settings && settings.openHour != null ? settings.openHour : 6;
    var c = settings && settings.closeHour != null ? settings.closeHour : 24;
    if (!hours || !hours.length) return c - o;
    var sum = 0;
    for (var i = 0; i < hours.length; i++) sum += Math.max(0, Math.min(c, hours[i][1]) - Math.max(o, hours[i][0]));
    return sum;
  }

  function isOpen(settings, hour) {
    var o = settings.openHour == null ? 6 : settings.openHour;
    var c = settings.closeHour == null ? 24 : settings.closeHour;
    return hour >= o && hour < c;
  }

  function liveOn(c, date, hour, settings) {
    if (c.status !== 'active') return false;
    if (c.start && date < c.start) return false;
    if (c.end && date > c.end) return false;
    if (c.weekdays && c.weekdays.length && c.weekdays.indexOf(weekday(date)) < 0) return false;
    if (c.political) {
      // political ads air only inside the allowed period(s); they stop by themselves after it
      if (!polInWindow(settings, date)) return false;
      return hoursHit(effHours(c, settings), hour);
    }
    return hoursHit(c.hours, hour);
  }

  function datesOverlap(a, b) {
    return !(a.end < b.start || b.end < a.start);
  }

  // ---- Parodymų garantijos politika (Dec 2026) ----
  // No fixed slots. Every paid campaign has a delivery rate (appearances per 2-min loop) that
  // meets its promised plays per week; free/internal content only fills what is left.
  var LOOP_SEC = 120;
  function loopsPerDay(settings) {
    var o = settings && settings.openHour != null ? settings.openHour : 6;
    var c = settings && settings.closeHour != null ? settings.closeHour : 24;
    return Math.max(1, (c - o) * 3600 / LOOP_SEC);
  }
  function weeklyPlays(c) {
    if (c.playsPerWeek) return Number(c.playsPerWeek) || 0;
    var m = /(\d{3,5})\s*parodym/.exec(String(c.notes || '') + ' ' + String(c.name || ''));
    return m ? Number(m[1]) : 0;
  }
  function isFree(c) { return !c.takeover && !c.political && (c.package === 'vidine' || !c.package); }
  // appearances per loop
  function campRate(c, settings) {
    if (c.takeover || isFree(c)) return 0;
    var w = weeklyPlays(c);
    if (w > 0) {
      var h = effHours(c, settings);
      var loops = h ? Math.max(1, hoursLen(h, settings) * 3600 / LOOP_SEC) : loopsPerDay(settings);
      return w / (7 * loops);
    }
    var half = c.parity === 'even' || c.parity === 'odd' || (PACKAGES[c.package] || {}).parity === 'half';
    return half ? 0.5 : 1;
  }
  function clipSec(c, state) {
    var cr = c.creativeId ? creativeById(state, c.creativeId) : null;
    if (cr && cr.durationSec) return Number(cr.durationSec);
    return c.package === '3d' ? 20 : ((state.settings && state.settings.slotSec) || 10);
  }
  // Paid seconds per loop already sold on one date (optionally ignoring one campaign).
  // pool: undefined = all paid, 'pol' = political only, 'other' = non-political only.
  // Rates are averaged over the whole open day so pools add up to one loop.
  function dayRate(c, state) {
    var st = state.settings || {};
    var r = campRate(c, st);
    var h = effHours(c, st);
    if (h) r = r * hoursLen(h, st) / Math.max(0.01, hoursLen(null, st));
    return r * clipSec(c, state);
  }
  function usedOn(state, date, exceptId, pool) {
    var sum = 0;
    (state.campaigns || []).forEach(function (c) {
      if (c.id === exceptId || c.status === 'archived' || c.status === 'paused') return;
      if (c.takeover || isFree(c)) return;
      if (date < c.start || date > c.end) return;
      if (pool === 'pol' && !c.political) return;
      if (pool === 'other' && c.political) return;
      if (c.political && !polInWindow(state.settings || {}, date)) return;
      sum += dayRate(c, state);
    });
    return sum;
  }
  function fitsCapacity(state, cand) {
    if (cand.takeover || isFree(cand)) return true;
    var st = state.settings || {};
    var need = dayRate(cand, state);
    for (var d = cand.start; d <= cand.end; d = addDays(d, 1)) {
      if (polInWindow(st, d)) {
        // during the election period the airtime is split: share % political, the rest for other ads
        var sh = polShare(st);
        if (cand.political) { if (usedOn(state, d, cand.id, 'pol') + need > LOOP_SEC * sh + 0.01) return false; }
        else if (usedOn(state, d, cand.id, 'other') + need > LOOP_SEC * (1 - sh) + 0.01) return false;
      } else {
        if (cand.political) continue;
        if (usedOn(state, d, cand.id) + need > LOOP_SEC + 0.01) return false;
      }
    }
    return true;
  }

  // Do two campaigns compete for the same airtime? Only event takeovers block each other now.
  function clash(a, b) {
    if (a.id && a.id === b.id) return false;
    if (a.status === 'archived' || b.status === 'archived') return false;
    if (!datesOverlap(a, b)) return false;
    return !!(a.takeover && b.takeover && hoursOverlap(a.hours, b.hours));
  }

  // Campaigns that block cand: other takeovers, or — when the screen is sold out on some
  // day — the paid campaigns running then (so the error can name them).
  function conflicts(state, cand) {
    var list = (state.campaigns || []).filter(function (c) { return c.status !== 'archived' && clash(cand, c); });
    if (list.length) return list;
    if (cand.status === 'archived' || cand.status === 'paused' || fitsCapacity(state, cand)) return [];
    return (state.campaigns || []).filter(function (c) {
      return c.id !== cand.id && c.status !== 'archived' && !c.takeover && !isFree(c) && datesOverlap(c, cand);
    });
  }

  // Is there room for this package in the date range? Returns [] (sold out) or one option.
  function freeOptions(state, pkgKey, start, end, extra) {
    var pkg = PACKAGES[pkgKey] || PACKAGES.standartas;
    var cand = { start: start, end: end, status: 'active', package: pkgKey, takeover: !!pkg.takeover, hours: (extra && extra.hours) || pkg.hours || null, playsPerWeek: extra && extra.playsPerWeek, parity: pkg.parity === 'half' ? 'even' : 'all' };
    if (cand.takeover) return conflicts(state, cand).length ? [] : [{ slots: [], parity: 'all' }];
    return fitsCapacity(state, cand) ? [{ slots: [], parity: 'all' }] : [];
  }

  function hash01(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 100000) / 100000;
  }

  function creativeById(state, id) {
    var list = state.creatives || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function dur(cr, settings) {
    var d = cr && cr.durationSec ? Number(cr.durationSec) : 0;
    if (!d || d <= 0) d = (settings && settings.slotSec) || 10;
    return d;
  }

  // Build one 2-minute loop. Paid ads get exactly their share (spread evenly over the
  // loops), highest priority first; free/internal content and house clips fill the rest.
  function buildLoop(state, when, loopNo) {
    if (!state) return [];
    var settings = state.settings || {};
    var t = lt(when);
    if (!isOpen(settings, t.hour)) return [];
    var hf = t.hour + t.minute / 60;
    var camps = (state.campaigns || []).filter(function (c) { return liveOn(c, t.date, hf, settings); });

    var take = camps.filter(function (c) { return c.takeover; });
    if (take.length) {
      return take.map(function (c) {
        var cr = creativeById(state, c.creativeId);
        return cr ? { campaignId: c.id, creative: cr, duration: dur(cr, settings) } : null;
      }).filter(Boolean);
    }

    var n = Number(loopNo) || 0;
    var paid = [];
    camps.forEach(function (c) {
      if (isFree(c)) return;
      var cr = creativeById(state, c.creativeId);
      if (!cr || cr.disabled) return;
      var r = campRate(c, settings), ph = hash01(c.id || '');
      var k = Math.floor(r * (n + 1) + ph) - Math.floor(r * n + ph);
      for (var j = 0; j < k; j++) paid.push({ c: c, cr: cr });
    });
    // priority: most expensive, then most plays, then the nearest deadline
    paid.sort(function (a, b) {
      return (Number(b.c.priceEur) || 0) - (Number(a.c.priceEur) || 0)
        || weeklyPlays(b.c) - weeklyPlays(a.c)
        || (a.c.end < b.c.end ? -1 : a.c.end > b.c.end ? 1 : 0);
    });
    var room = LOOP_SEC, paidItems = [];
    paid.forEach(function (p) {
      var d = dur(p.cr, settings);
      if (d <= room + 0.5) { paidItems.push({ campaignId: p.c.id, creative: p.cr, duration: d }); room -= d; }
    });

    // Free / internal campaigns take turns in the time that is left, then house clips.
    var free = camps.filter(function (c) { return isFree(c); }).map(function (c) {
      var cr = creativeById(state, c.creativeId); return cr && !cr.disabled ? { campaignId: c.id, creative: cr, duration: dur(cr, settings) } : null;
    }).filter(Boolean);
    var house = (state.creatives || []).filter(function (cr) { return cr.isHouse && !cr.disabled; })
      .map(function (cr) { return { campaignId: 'house', creative: cr, duration: dur(cr, settings) }; });
    var fill = [];
    function take2(pool, start) {
      var guard = 0, i = start;
      while (pool.length && room > 0.5 && guard < pool.length * 4) {
        var it = pool[i % pool.length]; i++; guard++;
        if (it.duration <= room + 0.5) { fill.push(it); room -= it.duration; guard = 0; if (fill.length > 40) break; }
        else if (pool.every(function (x) { return x.duration > room + 0.5; })) break;
      }
    }
    take2(free, n * 3);
    take2(house, n * 7);

    // spread paid ads evenly between the fill clips
    var out = [], pi = 0, fi = 0, total = paidItems.length + fill.length;
    for (var x = 0; x < total; x++) {
      var wantPaid = pi < paidItems.length && (fi >= fill.length || (pi + 0.5) / paidItems.length <= (fi + 0.5) / Math.max(1, fill.length));
      out.push(wantPaid ? paidItems[pi++] : fill[fi++]);
    }
    return out;
  }

  return {
    TZ: TZ, PACKAGES: PACKAGES, lt: lt, addDays: addDays, weekday: weekday, isOpen: isOpen,
    liveOn: liveOn, clash: clash, conflicts: conflicts, freeOptions: freeOptions,
    buildLoop: buildLoop, creativeById: creativeById, dur: dur,
    campRate: campRate, weeklyPlays: weeklyPlays, hm: hm, polPeaks: polPeaks, polOffPeak: polOffPeak, polWindows: polWindows,
    polInWindow: polInWindow, polShare: polShare, polReserved: polReserved, effHours: effHours, hoursLen: hoursLen, dayRate: dayRate, isFree: isFree, clipSec: clipSec, usedOn: usedOn, loopsPerDay: loopsPerDay, LOOP_SEC: LOOP_SEC
  };
}

export const S = makeSched();
