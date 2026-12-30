// Weather + automatic LED brightness for the Magic Box screen.
// Weather comes from Open-Meteo (free, no key) for the screen's location until Martynas's
// own outdoor station is connected; a fresh station reading (POST /api/meteo) overrides it.
import { put, list } from '@vercel/blob';
import { readState, mutate } from './store';

export const LOC = { lat: 54.3963, lon: 24.0459, name: 'Alytus' };
export const DEFAULTS = { mode: 'auto', minPct: 25, maxPct: 100, manualPct: 70, nightPct: 20 };

let CACHE = { at: 0, data: null };

export async function fetchWeather() {
  if (CACHE.data && Date.now() - CACHE.at < 10 * 60 * 1000) return CACHE.data;
  const q = new URLSearchParams({
    latitude: LOC.lat, longitude: LOC.lon, timezone: 'Europe/Vilnius', forecast_days: '2',
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,cloud_cover,precipitation,rain,snowfall,shortwave_radiation,is_day,wind_speed_10m,weather_code',
    hourly: 'temperature_2m,cloud_cover,precipitation,precipitation_probability,shortwave_radiation,is_day,weather_code,wind_speed_10m',
    daily: 'sunrise,sunset,daylight_duration,sunshine_duration,precipitation_sum,temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max',
  });
  const r = await fetch('https://api.open-meteo.com/v1/forecast?' + q, { cache: 'no-store' });
  if (!r.ok) throw new Error('Orų duomenys nepasiekiami (' + r.status + ')');
  const data = await r.json();
  CACHE = { at: Date.now(), data };
  return data;
}

// Outdoor light → brightness. Sunlight: 1 W/m² ≈ 120 lux. Log curve between dusk (~50 lux)
// and full sun (~30 000 lux); dark hours use the night level.
export function luxFromRadiation(w) { return Math.max(0, Number(w) || 0) * 120; }
export function pctFromLux(lux, cfg, isDay = true) {
  const c = { ...DEFAULTS, ...(cfg || {}) };
  if (!isDay && lux < 50) return c.nightPct;
  const lo = Math.log10(50), hi = Math.log10(30000);
  const t = Math.min(1, Math.max(0, (Math.log10(Math.max(1, lux)) - lo) / (hi - lo)));
  return Math.round(c.minPct + (c.maxPct - c.minPct) * t);
}

// Fallback when weather is unavailable: sun elevation for Alytus → clear-sky radiation estimate.
export function sunElevation(date = new Date()) {
  const rad = Math.PI / 180, d = date.getTime() / 86400000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24, ha = ((gmst * 15 + LOC.lon) * rad - ra);
  return Math.asin(Math.sin(LOC.lat * rad) * Math.sin(dec) + Math.cos(LOC.lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
}
function clearSkyW(el) { return el <= 0 ? 0 : Math.round(1000 * Math.sin(el * Math.PI / 180)); }
function fallbackWeather() {
  const now = new Date(), cur = { time: now.toISOString().slice(0, 13), shortwave_radiation: clearSkyW(sunElevation(now)), is_day: sunElevation(now) > -0.8 ? 1 : 0 };
  const H = { time: [], temperature_2m: [], cloud_cover: [], precipitation: [], precipitation_probability: [], shortwave_radiation: [], is_day: [] };
  for (let k = 0; k < 24; k++) { const t = new Date(now.getTime() + k * 3600000), el = sunElevation(t); H.time.push(t.toISOString().slice(0, 13)); H.temperature_2m.push(null); H.cloud_cover.push(null); H.precipitation.push(null); H.precipitation_probability.push(null); H.shortwave_radiation.push(clearSkyW(el)); H.is_day.push(el > -0.8 ? 1 : 0); }
  return { current: cur, hourly: H, daily: null, fallback: true };
}

export async function brightnessState() {
  const s = await readState();
  const cfg = { ...DEFAULTS, ...(s.brightness || {}) };
  // Screen operating hours (same source the scheduler uses). Outside them the screen is black,
  // so brightness follows the operating hours automatically: closed hours report the night level.
  const openHour = s.settings && s.settings.openHour != null ? Number(s.settings.openHour) : 6;
  const closeHour = s.settings && s.settings.closeHour != null ? Number(s.settings.closeHour) : 24;
  const isOpenAt = (h) => h >= openHour && h < closeHour;
  const nowHour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Vilnius', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  const curOpen = isOpenAt(nowHour);
  const st = s.meteoStation && Date.now() - Date.parse(s.meteoStation.at || 0) < 15 * 60 * 1000 ? s.meteoStation : null;
  let w = null, werr = '';
  try { w = await fetchWeather(); } catch (e) { werr = e.message; w = fallbackWeather(); }
  const cur = (w && w.current) || {};
  const lux = st && st.lux != null ? Number(st.lux) : luxFromRadiation(cur.shortwave_radiation);
  const isDay = cur.is_day == null ? true : !!cur.is_day;
  const autoPct = pctFromLux(lux, cfg, isDay);
  // When the screen is closed, keep it at the night level (it shows nothing anyway).
  const target = cfg.mode === 'manual' ? cfg.manualPct : (curOpen ? autoPct : cfg.nightPct);
  // 24 h forecast of the automatic level, from now
  const H = (w && w.hourly) || {};
  const now = (cur.time || '').slice(0, 13);
  let i0 = (H.time || []).findIndex((t) => t.slice(0, 13) === now); if (i0 < 0) i0 = 0;
  const forecast = (H.time || []).slice(i0, i0 + 24).map((t, k) => {
    const i = i0 + k, l = luxFromRadiation(H.shortwave_radiation[i]);
    const open = isOpenAt(Number(String(t).slice(11, 13)));
    const pct = cfg.mode === 'manual' ? cfg.manualPct : (open ? pctFromLux(l, cfg, !!H.is_day[i]) : cfg.nightPct);
    return { time: t, temp: H.temperature_2m[i], cloud: H.cloud_cover[i], precip: H.precipitation[i], precipProb: H.precipitation_probability[i], radiation: H.shortwave_radiation[i], code: H.weather_code ? H.weather_code[i] : null, isDay: !!H.is_day[i], wind: H.wind_speed_10m ? H.wind_speed_10m[i] : null, open, pct };
  });
  // Saving is measured only over the hours the screen is actually on.
  const onHours = forecast.filter((f) => f.open);
  const avg = onHours.length ? onHours.reduce((a, f) => a + f.pct, 0) / onHours.length : target;
  return {
    cfg, target, autoPct, lux: Math.round(lux), source: st ? 'station' : 'open-meteo', station: st, weatherError: werr,
    openHour, closeHour, curOpen,
    current: cur, daily: (w && w.daily) || null, forecast,
    savingPct: Math.max(0, Math.round(100 - avg)), // vs. running at 100 % all day (LED power ~ brightness)
    applied: s.brightnessApplied || null,
  };
}

export async function saveBrightness(patch) {
  return mutate('admin', 'Pakeistas ryškumo valdymas', (s) => {
    const c = { ...DEFAULTS, ...(s.brightness || {}) };
    if (patch.mode === 'auto' || patch.mode === 'manual') c.mode = patch.mode;
    for (const k of ['minPct', 'maxPct', 'manualPct', 'nightPct']) if (patch[k] != null) c[k] = Math.max(5, Math.min(100, Math.round(Number(patch[k]))));
    if (c.minPct > c.maxPct) c.minPct = c.maxPct;
    s.brightness = c;
    return c;
  });
}

// The Kompas agent reports back what it actually set on the NovaStar player. We record it so the
// admin "Ryškumas" tab can show "Nustatyta ekrane" (and the history marks applied points).
// The agent reports every ~45 s; state is written only when something changed or every 10 min,
// so we don't flood the activity log or race with orders being saved.
export async function saveBrightnessApplied(bright) {
  if (!bright || typeof bright !== 'object') return null;
  const prev = (await readState()).brightnessApplied;
  const pct = bright.pct != null ? Math.round(Number(bright.pct)) : null;
  if (prev && prev.ok === !!bright.ok && (prev.error || null) === (bright.ok ? null : bright.error || null)
    && (!bright.ok || prev.pct === pct) && Date.now() - Date.parse(prev.at || 0) < 10 * 60 * 1000) return prev;
  return mutate('kompas', 'Ryškumas nustatytas ekrane', (s) => {
    if (!bright || typeof bright !== 'object') return null;
    s.brightnessApplied = {
      at: new Date().toISOString(),
      ok: !!bright.ok,
      pct: bright.pct != null ? Math.round(Number(bright.pct)) : (bright.target != null ? Math.round(Number(bright.target)) : null),
      target: bright.target != null ? Math.round(Number(bright.target)) : null,
      error: bright.ok ? null : (bright.error || null),
      device: bright.device || null,
    };
    return s.brightnessApplied;
  });
}

export async function saveStation(reading) {
  return mutate('meteo', 'Orų stotelės duomenys', (s) => {
    s.meteoStation = { ...reading, at: new Date().toISOString() };
    return s.meteoStation;
  });
}

// ---- history: one log point every ~10 min (cron), one file per Lithuanian day ----
const ltDate = (d = new Date()) => d.toLocaleString('sv-SE', { timeZone: 'Europe/Vilnius' }).slice(0, 10);
async function readLog(date) {
  try {
    const { blobs } = await list({ prefix: `brightlog/${date}.json`, limit: 1 });
    if (!blobs.length) return [];
    const r = await fetch(blobs[0].url + '?t=' + Date.now(), { cache: 'no-store' });
    return r.ok ? await r.json() : [];
  } catch (e) { return []; }
}
export async function logBrightness() {
  const b = await brightnessState();
  const date = ltDate();
  const arr = await readLog(date);
  const c = b.current || {};
  arr.push({ t: new Date().toISOString(), pct: b.target, mode: b.cfg.mode, lux: b.lux, temp: c.temperature_2m ?? null, cloud: c.cloud_cover ?? null, precip: c.precipitation ?? null, code: c.weather_code ?? null, isDay: c.is_day ?? null, source: b.source, applied: !!(b.applied && Date.now() - Date.parse(b.applied.at || 0) < 20 * 60 * 1000) });
  await put(`brightlog/${date}.json`, JSON.stringify(arr), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 0 });
  return { date, points: arr.length, pct: b.target };
}
export async function brightnessHistory(hours = 24) {
  const now = new Date(), days = Math.ceil(hours / 24) + 1, out = [];
  for (let k = days - 1; k >= 0; k--) out.push(...(await readLog(ltDate(new Date(now.getTime() - k * 86400000)))));
  const from = now.getTime() - hours * 3600000;
  return out.filter((p) => Date.parse(p.t) >= from);
}
