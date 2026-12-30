import { politicalAdmin, savePolitical, saveMunicipality } from '../../../../lib/political';
import { handleUpload } from '@vercel/blob/client';
import { brightnessState, saveBrightness, brightnessHistory } from '../../../../lib/meteo';
import { roiState, saveRoi } from '../../../../lib/roi';
import { isAdmin, json } from '../../../../lib/auth';
import { readState } from '../../../../lib/store';
import { S } from '../../../../lib/sched';
import * as ops from '../../../../lib/ops';
import { updateLanding } from '../../../../lib/landing';
import * as inv from '../../../../lib/invoice';
import * as db from '../../../../lib/db';
import { sendEmail, adLaunchedEmail, fixFileEmail } from '../../../../lib/email';
import { signEmail } from '../../../../lib/auth';
import { heroForOrder } from '../../../../lib/heromap';
import { heroGifForOrder } from '../../../../lib/herogif';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function fail(e) {
  if (e && e.userError) return json({ error: e.message }, 400);
  console.error(e);
  return json({ error: 'Serverio klaida: ' + (e && e.message ? e.message : String(e)) }, 500);
}

export async function GET(req, { params }) {
  const { path = [] } = await params;
  const authed = await isAdmin();
  if (path[0] === 'me') return json({ authed });
  if (!authed) return json({ error: 'Reikia prisijungti' }, 401);
  const q = new URL(req.url).searchParams;
  try {
    switch (path[0]) {
      case 'state': {
        const s = await readState(true);
        return json({ ...s, packages: S.PACKAGES, today: S.lt().date, playerKeySet: !!process.env.PLAYER_KEY });
      }
      case 'db':
        return json({ enabled: db.dbEnabled() });
      case 'brightness':
        return json(await brightnessState());
      case 'brightness-history':
        return json({ points: await brightnessHistory(Math.min(72, Number(q.get('hours')) || 24)) });
      case 'roi':
        return json(await roiState());
      case 'political':
        return json(await politicalAdmin());
      case 'account-link': {
        // admin: open a client's account exactly as they see it (short-lived, view mode)
        const email = String(q.get('email') || '').trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Netinkamas el. paštas' }, 400);
        return json({ url: `/portalas/paskyra?view=admin&token=${encodeURIComponent(signEmail(email, 1))}` });
      }
      case 'invoices':
        return json(await inv.listInvoices({
          q: q.get('q') || '', status: q.get('status') || '', type: q.get('type') || '',
          from: q.get('from') || '', to: q.get('to') || '', groupBy: q.get('groupBy') || '',
        }));
      case 'status':
        return json(await ops.status());
      case 'report':
        return json(await ops.report({ from: q.get('from'), to: q.get('to'), campaignId: q.get('campaignId') || undefined }));
      case 'occupancy': {
        const s = await readState();
        const t = S.lt().date;
        const start = q.get('start') || S.addDays(t, 1 - S.weekday(t));
        return json({ weeks: ops.occupancy(s, start, Number(q.get('weeks') || 8)) });
      }
      case 'preview':
        return json(await ops.preview(q.get('at')));
      case 'availability':
        return json(await ops.availability({ package: q.get('package'), start: q.get('start'), end: q.get('end') }));
      case 'player-url': {
        const origin = new URL(req.url).origin;
        return json({ playerUrl: `${origin}/player?k=${process.env.PLAYER_KEY || ''}`, mcpUrl: `${origin}/api/mcp/${process.env.MCP_TOKEN || ''}` });
      }
      default:
        return json({ error: 'not found' }, 404);
    }
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req, { params }) {
  const { path = [] } = await params;
  if (path[0] === 'upload') {
    const body = await req.json();
    try {
      const result = await handleUpload({
        body,
        request: req,
        onBeforeGenerateToken: async () => {
          if (!(await isAdmin())) throw new Error('Reikia prisijungti');
          return {
            allowedContentTypes: ['video/mp4', 'video/quicktime', 'video/webm', 'image/jpeg', 'image/png', 'image/webp'],
            maximumSizeInBytes: 500 * 1024 * 1024,
            addRandomSuffix: true
          };
        },
        onUploadCompleted: async () => {}
      });
      return json(result);
    } catch (e) {
      return json({ error: e.message }, 400);
    }
  }
  if (!(await isAdmin())) return json({ error: 'Reikia prisijungti' }, 401);
  let body = {};
  try { body = await req.json(); } catch (e) {}
  try {
    const [res, id, action] = path;
    if (res === 'campaigns' && !id) return json(await ops.createCampaign(body, 'admin'));
    if (res === 'campaigns' && action === 'delete') return json(await ops.deleteCampaign(id, 'admin', !!body.hard, !!body.cancel));
    if (res === 'campaigns' && id) return json(await ops.updateCampaign(id, body, 'admin'));
    if (res === 'creatives' && !id) return json(await ops.addCreative(body, 'admin'));
    if (res === 'creatives' && action === 'delete') return json(await ops.deleteCreative(id, 'admin'));
    if (res === 'creatives' && id) {
      const cr = await ops.updateCreative(id, body, 'admin');
      // Best-effort client emails on approve (launched) / fixable reject (fix file). Never block the response.
      try {
        const p = (cr && cr.portal) || {};
        const origin = new URL(req.url).origin;
        const hero = `${origin}/email/confirm-hero.gif`;
        if (body.disabled === false && p.start) {
          try {
            const st = await readState(true);
            const has = (st.campaigns || []).some((c) => c.creativeId === cr.id && c.status !== 'archived');
            if (!has) {
              const pay = p.payment || {};
              if (p.kind === 'political') {
                // political: fixed plays, only inside the airing period, price = net of the order
                await ops.createCampaign({ client: cr.client, name: `Politinė · ${cr.client} · ${p.playsPerWeek} parod./sav.`, package: 'standartas', political: true, playsPerWeek: Number(p.playsPerWeek) || 300, start: p.start, end: p.end || p.start, creativeId: cr.id, priceEur: pay.netEur || 0, contact: p.email || '', notes: `Politinė reklama · ${p.track || ''} · ${p.packs || 1} pak. × ${p.packPlays || 300} parodymų/sav.` }, 'admin');
              } else if (p.kind === 'municipality') {
                await ops.createCampaign({ client: cr.client, name: `Savivaldybė · ${p.title || cr.client}`, package: 'standartas', playsPerWeek: Number(p.playsPerWeek) || 300, start: p.start, end: p.end || p.start, creativeId: cr.id, priceEur: 0, hours: p.hours || null, contact: p.email || '', notes: `Savivaldybės informacija (nemokama) · ${p.track || ''} · ${p.playsPerWeek} parodymų/sav.` }, 'admin');
              } else
              await ops.createCampaign({ client: cr.client, name: `${cr.client} · ${p.tier || ''} parod./sav.`.trim(), package: 'standartas', playsPerWeek: Number(p.tier) || 1800, start: p.start, end: p.end || p.start, creativeId: cr.id, priceEur: pay.amount != null ? Math.round(pay.amount / 1.21) / 100 : (pay.totalEur || undefined), contact: p.email || '', notes: `Portalas · ${p.track || ''} · ${p.tier || ''} parodymų/sav.` }, 'admin');
            }
          } catch (e) { console.error('auto campaign failed:', e && e.message); }
        }
        if (p.email && body.disabled === false) {
          const ho = { adUrl: cr.url, kind: cr.kind, track: p.track, origin };
          const own = (await heroGifForOrder(ho)) || (await heroForOrder(ho));
          const m = adLaunchedEmail({ planned: p.tier && p.payment && p.payment.weeks ? p.tier * p.payment.weeks : null, client: cr.client, position: p.position, tier: p.tier, start: p.start, end: p.end, statusUrl: `${origin}/portalas/paskyra?token=${signEmail(String(p.email).trim().toLowerCase())}`, heroUrl: own || hero });
          await sendEmail({ to: p.email, subject: m.subject, html: m.html, text: m.text });
        } else if (p.email && body.reject === true && body.rejectNote) {
          const m = fixFileEmail({ client: cr.client, position: p.position, reason: body.rejectNote, uploadUrl: `${origin}/portalas/paskyra?token=${encodeURIComponent(signEmail(String(p.email).trim().toLowerCase()))}`, heroUrl: hero });
          await sendEmail({ to: p.email, subject: m.subject, html: m.html, text: m.text });
        }
      } catch (e) { /* email failure must not break admin action */ }
      return json(cr);
    }
    if (res === 'play-now') return json(await ops.playNow(body, 'admin'));
    if (res === 'db' && id === 'migrate') return json(await db.migrateFromState(await readState(true)));
    if (res === 'invoices' && !id) return json(await inv.issueForCreative(body.creativeId, body.priceEur));
    if (res === 'invoices' && action === 'credit') return json(await inv.creditByNumber(id));
    if (res === 'invoices' && action === 'paid') return json(await inv.markPaid(id));
    if (res === 'settings') return json(await ops.updateSettings(body, 'admin'));
    if (res === 'brightness') return json(await saveBrightness(body));
    if (res === 'roi') return json(await saveRoi(body));
    if (res === 'political') return json(await savePolitical(body));
    if (res === 'municipality') return json(await saveMunicipality(body));
    if (res === 'landing') return json(await updateLanding(body.slides, 'admin'));
    return json({ error: 'not found' }, 404);
  } catch (e) {
    return fail(e);
  }
}
