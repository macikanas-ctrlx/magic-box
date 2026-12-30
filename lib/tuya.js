// Tuya Cloud client for the Magic Box screen power relay (SmartLife / Tuya).
// Cloud-to-cloud: no phone needs to be online. Only dependency is the app-account
// link staying active in the Tuya IoT project (which we surface on the dashboard).
//
// Env:
//   TUYA_ACCESS_ID      project Access ID
//   TUYA_ACCESS_SECRET  project Access Secret  (fallback: TUYA_ACCESS_SECRE — key typo in Vercel)
//   TUYA_REGION         eu | us | cn | in      (default eu)
import crypto from 'crypto';

const HOSTS = {
  eu: 'https://openapi.tuyaeu.com',
  us: 'https://openapi.tuyaus.com',
  cn: 'https://openapi.tuyacn.com',
  in: 'https://openapi.tuyain.com',
};

function cfg() {
  const id = process.env.TUYA_ACCESS_ID || '';
  const secret = process.env.TUYA_ACCESS_SECRET || process.env.TUYA_ACCESS_SECRE || '';
  const region = (process.env.TUYA_REGION || 'eu').toLowerCase();
  const host = HOSTS[region] || HOSTS.eu;
  return { id, secret, host, region };
}

export function tuyaConfigured() {
  const c = cfg();
  return !!(c.id && c.secret);
}

// Hard overall cap for an operation so a slow/stuck Tuya cloud can never hang the whole
// serverless request. Rejects when the budget is exceeded; underlying fetches keep their
// own 12s aborts and are abandoned when the request ends.
function hardCap(promise, ms, label) {
  let t;
  const to = new Promise((_, rej) => { t = setTimeout(() => rej(new Error(label || 'tuya timeout')), ms); });
  return Promise.race([promise, to]).finally(() => clearTimeout(t));
}

const EMPTY_SHA = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
function sha256hex(s) { return crypto.createHash('sha256').update(s, 'utf8').digest('hex'); }
function hmac(secret, str) { return crypto.createHmac('sha256', secret).update(str, 'utf8').digest('hex').toUpperCase(); }

// In-memory token cache (per server instance).
let TOKEN = { value: '', exp: 0 };

function stringToSign(method, pathWithQuery, body) {
  const contentSha = body ? sha256hex(body) : EMPTY_SHA;
  return method + '\n' + contentSha + '\n' + '' + '\n' + pathWithQuery;
}

async function getToken(force = false) {
  const { id, secret, host } = cfg();
  if (!force && TOKEN.value && Date.now() < TOKEN.exp - 60000) return TOKEN.value;
  const t = String(Date.now());
  const path = '/v1.0/token?grant_type=1';
  const sign = hmac(secret, id + t + stringToSign('GET', path, ''));
  const r = await fetch(host + path, {
    method: 'GET',
    headers: {
      client_id: id, sign, sign_method: 'HMAC-SHA256', t, 'Content-Type': 'application/json',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });
  const j = await r.json();
  if (!j.success) throw new Error('tuya token: ' + (j.msg || j.code || 'failed'));
  TOKEN = { value: j.result.access_token, exp: Date.now() + (j.result.expire_time || 7200) * 1000 };
  return TOKEN.value;
}

// Signed business request. path must start with "/v1.0/..." incl. sorted query string.
export async function tuyaRequest(method, path, bodyObj, _retried = false) {
  const { id, secret, host } = cfg();
  if (!id || !secret) throw new Error('tuya not configured');
  const token = await getToken();
  const body = bodyObj ? JSON.stringify(bodyObj) : '';
  const t = String(Date.now());
  const sign = hmac(secret, id + token + t + stringToSign(method, path, body));
  const r = await fetch(host + path, {
    method,
    headers: {
      client_id: id, access_token: token, sign, sign_method: 'HMAC-SHA256', t, 'Content-Type': 'application/json',
    },
    body: body || undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });
  const j = await r.json();
  // token expired -> refresh and retry EXACTLY once (never loop — a persistently rejected
  // token would otherwise recurse until the whole function times out).
  if (j && (j.code === 1010 || j.code === 1011 || j.code === 1004) && !bodyObj && !_retried) {
    await getToken(true);
    return tuyaRequest(method, path, bodyObj, true);
  }
  return j;
}

// All devices under the linked app account(s) — works for "Link App Account" projects.
export async function listDevices() {
  const out = [];
  let lastRowKey = '';
  for (let i = 0; i < 10; i++) {
    const q = 'size=100' + (lastRowKey ? '&last_row_key=' + encodeURIComponent(lastRowKey) : '');
    const j = await tuyaRequest('GET', '/v1.0/iot-01/associated-users/devices?' + q);
    if (!j.success) throw new Error('listDevices: ' + (j.msg || j.code));
    const devs = (j.result && j.result.devices) || [];
    out.push(...devs);
    if (!j.result || !j.result.has_more) break;
    lastRowKey = j.result.last_row_key || '';
    if (!lastRowKey) break;
  }
  return out;
}

export async function deviceStatus(id) {
  const j = await tuyaRequest('GET', '/v1.0/devices/' + id + '/status');
  if (!j.success) throw new Error('status ' + id + ': ' + (j.msg || j.code));
  return j.result || []; // [{code, value}]
}

export async function deviceInfo(id) {
  const j = await tuyaRequest('GET', '/v1.0/devices/' + id);
  if (!j.success) throw new Error('info ' + id + ': ' + (j.msg || j.code));
  return j.result || {};
}

// Send on/off. Detects the boolean switch code from the device's status.
export async function setDevicePower(id, on, codeHint) {
  let code = codeHint;
  if (!code) {
    const st = await deviceStatus(id);
    const sw = st.find((x) => typeof x.value === 'boolean' && /^switch(_\d+)?$/.test(x.code))
      || st.find((x) => typeof x.value === 'boolean');
    code = sw ? sw.code : 'switch_1';
  }
  const j = await tuyaRequest('POST', '/v1.0/devices/' + id + '/commands', { commands: [{ code, value: !!on }] });
  return { id, code, ok: !!j.success, resp: j };
}

// Which boolean switch codes a device exposes (for multi-gang controllers).
export function booleanSwitchCodes(statusArr) {
  return (statusArr || [])
    .filter((x) => typeof x.value === 'boolean' && /^switch(_\d+)?$/.test(x.code))
    .map((x) => x.code);
}

// Resolve which device(s)+code(s) represent the screen power.
// Priority: explicit config (state.tuya.targets) -> a device named /ekran/i ->
// every device exposing a boolean switch (treat each as a module).
export async function resolveScreen(cfgOverride) {
  if (cfgOverride && Array.isArray(cfgOverride.targets) && cfgOverride.targets.length) {
    return { targets: cfgOverride.targets, name: cfgOverride.name || 'Ekranas', source: 'config' };
  }
  const devices = await listDevices();
  const main = devices.find((d) => /ekran/i.test(d.name || ''));
  if (main) {
    let codes = [];
    try { codes = booleanSwitchCodes(await deviceStatus(main.id)); } catch (e) { /* ignore */ }
    if (!codes.length) codes = ['switch_1'];
    return { targets: codes.map((code) => ({ id: main.id, code, devName: main.name })), name: main.name, source: 'name', deviceCount: 1 };
  }
  // Query every device in parallel — serial was ~15 round-trips and timed the request out.
  const discovered = await Promise.all(devices.map(async (d) => {
    try { return { d, cs: booleanSwitchCodes(await deviceStatus(d.id)) }; }
    catch (e) { return { d, cs: [] }; }
  }));
  const targets = [];
  discovered.forEach(({ d, cs }) => cs.forEach((code) => targets.push({ id: d.id, code, devName: d.name })));
  return { targets, name: 'Ekranas (moduliai)', source: 'modules', deviceCount: new Set(targets.map((t) => t.id)).size };
}

// Read current power: on if ANY target is on. Also returns online + per-target detail.
// Hard-capped so a stuck Tuya cloud fails fast (throws) instead of hanging the request.
export async function readScreenPower(cfgOverride) {
  return hardCap(_readScreenPower(cfgOverride), 18000, 'readScreenPower timeout');
}

async function _readScreenPower(cfgOverride) {
  const r = await resolveScreen(cfgOverride);
  const byDev = {};
  r.targets.forEach((t) => { (byDev[t.id] = byDev[t.id] || []).push(t.code); });
  const detail = [];
  let anyOn = false, anyOnline = false;
  // Read every device in parallel (info + status together) so one slow device, or 15 of
  // them, can't stack into a 300 s request. Each fetch still has its own 12 s abort.
  const perDev = await Promise.all(Object.keys(byDev).map(async (id) => {
    try {
      const [info, st] = await Promise.all([deviceInfo(id), deviceStatus(id)]);
      return { id, info, st };
    } catch (e) {
      return { id, error: String(e.message || e) };
    }
  }));
  for (const d of perDev) {
    if (d.error) { detail.push({ id: d.id, error: d.error }); continue; }
    if (d.info.online) anyOnline = true;
    for (const code of byDev[d.id]) {
      const s = d.st.find((x) => x.code === code);
      const on = !!(s && s.value);
      if (on) anyOn = true;
      detail.push({ id: d.id, name: d.info.name, code, on, online: !!d.info.online });
    }
  }
  return { on: anyOn, online: anyOnline, name: r.name, source: r.source, deviceCount: r.deviceCount, detail };
}

// Turn the whole screen on/off (all targets). Returns per-target result.
export async function setScreenPower(on, cfgOverride) {
  const r = await resolveScreen(cfgOverride);
  const results = [];
  for (const t of r.targets) {
    try { results.push(await setDevicePower(t.id, on, t.code)); }
    catch (e) { results.push({ id: t.id, code: t.code, ok: false, error: String(e.message || e) }); }
  }
  const okAll = results.length > 0 && results.every((x) => x.ok);
  return { on: !!on, okAll, name: r.name, source: r.source, targets: r.targets.length, results };
}

export { cfg as tuyaCfg };
