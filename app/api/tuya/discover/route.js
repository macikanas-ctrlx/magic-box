// One-off diagnostic: dump every linked Tuya device with id, name, online, and
// boolean switch codes, so we can find "Ekranas" and its modules, and confirm
// whether control (write) works. Gated by an unguessable token; removed after use.
import { json } from '../../../../lib/auth';
import { listDevices, deviceStatus, booleanSwitchCodes, setDevicePower, tuyaConfigured } from '../../../../lib/tuya';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const DISCOVER_TOKEN = 'dt_8d8eed2bf4926ac8a37277e3';

export async function GET(req) {
  const u = new URL(req.url);
  if (u.searchParams.get('t') !== DISCOVER_TOKEN) return json({ error: 'forbidden' }, 403);
  if (!tuyaConfigured()) return json({ error: 'tuya not configured (env missing)' }, 500);

  try {
    const devices = await listDevices();
    const slim = devices.map((d) => ({
      id: d.id,
      name: d.name,
      online: d.online,
      category: d.category,
      product_name: d.product_name,
    }));

    // Pull status for the first ~40 to reveal switch codes.
    const withStatus = [];
    for (const d of slim.slice(0, 50)) {
      try {
        const st = await deviceStatus(d.id);
        withStatus.push({ ...d, switchCodes: booleanSwitchCodes(st), status: st });
      } catch (e) {
        withStatus.push({ ...d, statusError: String(e.message || e) });
      }
    }

    // Optional write test: ?testWrite=<deviceId>&on=1
    let writeTest = null;
    const tw = u.searchParams.get('testWrite');
    if (tw) {
      try { writeTest = await setDevicePower(tw, u.searchParams.get('on') === '1'); }
      catch (e) { writeTest = { error: String(e.message || e) }; }
    }

    return json({ count: devices.length, devices: withStatus, writeTest }, 200);
  } catch (e) {
    return json({ error: String(e.message || e) }, 500);
  }
}
