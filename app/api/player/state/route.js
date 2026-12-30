import { tokenOk, json } from '../../../../lib/auth';
import { readState } from '../../../../lib/store';
import { S } from '../../../../lib/sched';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const k = new URL(req.url).searchParams.get('k');
  if (!tokenOk(k, 'PLAYER_KEY')) return json({ error: 'forbidden' }, 403);
  const s = await readState();
  const have = Number(new URL(req.url).searchParams.get('v'));
  if (have && have === s.version) return json({ same: true, version: s.version });
  const today = S.lt().date;
  const yesterday = S.addDays(today, -1);
  const campaigns = s.campaigns
    .filter((c) => c.status === 'active' && c.end >= yesterday)
    .map((c) => ({ id: c.id, client: c.client, start: c.start, end: c.end, hours: c.hours, weekdays: c.weekdays, takeover: c.takeover, slots: c.slots, parity: c.parity, creativeId: c.creativeId, status: c.status, package: c.package, playsPerWeek: c.playsPerWeek, priceEur: c.priceEur, political: !!c.political, ...(c.political ? { contact: c.contact } : {}) }));
  const need = new Set(campaigns.map((c) => c.creativeId));
  const pn = s.playNow && Date.now() - Date.parse(s.playNow.at) < 3 * 60 * 1000 ? s.playNow : null;
  if (pn) need.add(pn.creativeId);
  const creatives = s.creatives
    .filter((cr) => need.has(cr.id) || (cr.isHouse && !cr.disabled))
    .map((cr) => ({ id: cr.id, name: cr.name, kind: cr.kind, url: cr.url, durationSec: cr.durationSec, isHouse: cr.isHouse, disabled: cr.disabled }));
  return json({ version: s.version, playNow: pn, settings: s.settings, campaigns, creatives, serverTime: new Date().toISOString() });
}
