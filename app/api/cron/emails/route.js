import { mutate, readState } from '../../../../lib/store';
import { report } from '../../../../lib/ops';
import { sendEmail, awaitingPaymentEmail, extendReservationEmail, campaignEndedEmail, campaignProgressEmail } from '../../../../lib/email';
import { heroGifForOrder } from '../../../../lib/herogif';
import { heroForOrder } from '../../../../lib/heromap';
import { signEmail } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// Hourly job: time-based client emails, each sent once per order.
//  awaiting – card order still unpaid 1 h after it was placed (up to 3 days old)
//  extend   – paid campaign ends in 1–3 days
//  progress – paid campaign of 2+ weeks has passed its halfway day
//  ended    – paid campaign ended yesterday or earlier (up to 7 days back), with play count
const ORIGIN = 'https://3dalytus.lt';
const vilnius = (d = new Date()) => new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Vilnius' })).toISOString().slice(0, 10);
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 86400000);

async function hero(cr) {
  const ho = { adUrl: cr.url, kind: cr.kind, track: cr.portal.track, origin: ORIGIN };
  return (await heroGifForOrder(ho)) || (await heroForOrder(ho)) || `${ORIGIN}/email/confirm-hero.gif`;
}

async function plays(state, cr) {
  const p = cr.portal;
  const ids = (state.campaigns || []).filter((c) => c.creativeId === cr.id).map((c) => c.id);
  if (!ids.length || !p.start) return null;
  try {
    const r = await report({ from: p.start, to: p.end || p.start });
    return r.campaigns.filter((c) => ids.includes(c.campaignId)).reduce((a, c) => a + c.plays, 0);
  } catch (e) { return null; }
}

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const secret = process.env.CRON_SECRET;
  const testKey = process.env.SELFTEST_KEY && q.get('key') === process.env.SELFTEST_KEY;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}` && !testKey) return new Response('unauthorized', { status: 401 });
  const dry = q.get('dry') === '1';
  const state = await readState(true);
  const today = vilnius();
  const now = Date.now();
  const jobs = [];
  for (const cr of state.creatives || []) {
    const p = cr.portal; if (!p || !p.email || p.rejected) continue;
    const pay = p.payment || {}; const sent = p.mails || {};
    const ageH = p.at ? (now - new Date(p.at).getTime()) / 3600000 : 0;
    if (pay.method === 'card' && pay.status === 'pending' && !sent.awaiting && ageH >= 1 && ageH <= 72) jobs.push({ cr, kind: 'awaiting' });
    if (pay.status === 'paid' && p.end) {
      const left = dayDiff(p.end, today);
      const total = p.start ? dayDiff(p.end, p.start) + 1 : 0, done = p.start ? dayDiff(today, p.start) : -1;
      if (!sent.progress && total >= 14 && done >= Math.floor(total / 2) && left >= 4) jobs.push({ cr, kind: 'progress' });
      if (!sent.extend && left >= 1 && left <= 3) jobs.push({ cr, kind: 'extend', left });
      if (!sent.ended && left <= -1 && left >= -7) jobs.push({ cr, kind: 'ended' });
    }
  }
  const out = [];
  for (const j of jobs) {
    const cr = j.cr, p = cr.portal;
    const statusUrl = `${ORIGIN}/portalas/paskyra?token=${encodeURIComponent(signEmail(String(p.email).trim().toLowerCase()))}`;
    if (dry) { out.push({ kind: j.kind, to: p.email, client: cr.client, track: p.track }); continue; }
    let m;
    try {
      const h = await hero(cr);
      if (j.kind === 'awaiting') m = awaitingPaymentEmail({ client: cr.client, position: p.position, tier: p.tier, start: p.start, end: p.end, payment: p.payment, payUrl: `${ORIGIN}/api/portal/pay?t=${p.track}`, heroUrl: h });
      if (j.kind === 'extend') m = extendReservationEmail({ client: cr.client, position: p.position, end: p.end, daysLeft: j.left, extendUrl: `${ORIGIN}/portalas`, heroUrl: h });
      const planned = p.tier && p.payment && p.payment.weeks ? p.tier * p.payment.weeks : null;
      if (j.kind === 'progress') m = campaignProgressEmail({ client: cr.client, position: p.position, tier: p.tier, start: p.start, end: p.end, plays: (await plays(state, cr)) || 0, planned, statusUrl, heroUrl: h });
      if (j.kind === 'ended') m = campaignEndedEmail({ planned, client: cr.client, position: p.position, tier: p.tier, start: p.start, end: p.end, plays: await plays(state, cr), extendUrl: `${ORIGIN}/portalas`, reportUrl: statusUrl, heroUrl: h });
      const r = await sendEmail({ to: p.email, subject: m.subject, html: m.html, text: m.text });
      if (r && r.sent) {
        await mutate('laiskai', `Laiškas „${j.kind}“: ${p.track}`, (s) => {
          const c = (s.creatives || []).find((x) => x.id === cr.id);
          if (c && c.portal) c.portal.mails = { ...(c.portal.mails || {}), [j.kind]: new Date().toISOString() };
        });
      }
      out.push({ kind: j.kind, to: p.email, sent: !!(r && r.sent), reason: r && r.reason });
    } catch (e) { out.push({ kind: j.kind, to: p.email, error: String(e.message || e) }); }
  }
  return Response.json({ ok: true, today, dry, count: out.length, results: out });
}
