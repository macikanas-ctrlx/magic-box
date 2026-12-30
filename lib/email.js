// Transactional email for Magic Box via Resend. Never throws — a failed email must not
// break the client's order. Turns on only when RESEND_API_KEY exists; with none set it is
// a silent no-op (same pattern as lib/notify.js). Set RESEND_FROM to a verified sender on
// 3dalytus.lt, e.g. "Magic Box <info@3dalytus.lt>".
//
// Payment is CARD ONLY (Stripe) — the invoice/bank path was removed (Dec 2026).
export async function sendEmail({ to, subject, html, text, replyTo, attachments }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || 'Magic Box <info@3dalytus.lt>';
  if (!key || !to) return { sent: false, reason: 'no_key_or_to' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html, text, reply_to: replyTo || process.env.REPLY_TO || 'info@3dalytus.lt', ...(Array.isArray(attachments) && attachments.length ? { attachments } : {}) }),
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) { const b = await r.text().catch(() => ''); console.error('resend', r.status, b); return { sent: false, reason: 'http_' + r.status, body: b.slice(0, 300) }; }
    const j = await r.json().catch(() => ({}));
    return { sent: true, id: j.id };
  } catch (e) {
    return { sent: false, reason: String((e && e.message) || e) };
  }
}

const POS = { visas: 'Visas ekranas', priekinis: 'Priekinė pusė', soninis: 'Šoninė pusė' };
const HERO = 'https://3dalytus.lt/email/confirm-hero.gif';
const ORANGE = '#f97316';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function posName(p) { return POS[p] || p || '—'; }
function dateRange(start, end) { return start ? (start + (end && end !== start ? ' – ' + end : '')) : '—'; }

function row(label, value) {
  return `<tr><td style="padding:12px 0;border-top:1px solid #eee;color:#8a8a8a;font-size:13px">${label}</td>`
    + `<td style="padding:12px 0;border-top:1px solid #eee;color:#111;font-size:14px;font-weight:600;text-align:right">${value}</td></tr>`;
}
function pill(text, color, bg) {
  return `<span style="display:inline-block;background:${bg};color:${color};font-weight:700;font-size:13px;padding:8px 16px;border-radius:999px">${text}</span>`;
}
function button(url, label) {
  if (!url) return '';
  return `<p style="margin:26px 0 0;text-align:center"><a href="${esc(url)}" style="display:inline-block;background:${ORANGE};color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 28px;border-radius:10px">${label}</a></p>`;
}
// Big stat block (parodymai / tier), same look as the confirmation "trophy".
function stat(big, small) {
  if (!big) return '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border:1px solid #fde4cc;border-radius:12px;margin:22px 0 4px"><tr>
<td style="padding:22px 24px"><span style="color:${ORANGE};font-weight:800;font-size:40px;line-height:1">${big}</span></td>
<td style="padding:22px 24px;text-align:right;color:#c2410c;font-size:13px;line-height:1.5">${small}</td>
</tr></table>`;
}

// Shared responsive email shell. `hero` shows the screen hero image at the top.
function shell({ hero = HERO, headerRight = 'Skaitmeninis LED ekranas', pillHtml = '', h1 = '', bodyHtml = '', footerNote = '' }) {
  return `<!doctype html><html lang="lt"><body style="margin:0;background:#f1f1f1;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f1f1;padding:24px 0">
<tr><td align="center">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;max-width:94%;box-shadow:0 1px 4px rgba(0,0,0,.06)">
${hero ? `<tr><td style="font-size:0;line-height:0"><img src="${esc(hero)}" width="520" alt="Magic Box ekranas" style="display:block;width:100%;max-width:520px;height:auto;border:0"></td></tr>` : ''}
<tr><td style="padding:26px 30px 32px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="color:#111;font-weight:800;font-size:19px">Magic Box</td>
<td style="text-align:right;color:#9a9a9a;font-size:13px">${headerRight}</td>
</tr></table>
${pillHtml ? `<p style="margin:22px 0 0">${pillHtml}</p>` : ''}
${h1 ? `<h1 style="margin:16px 0 0;color:#111;font-size:26px;line-height:1.25;font-weight:800">${h1}</h1>` : ''}
${bodyHtml}
<p style="margin:26px 0 0;color:#9a9a9a;font-size:12px;line-height:1.6">${footerNote || 'Jei turite klausimų, tiesiog atsakykite į šį laišką.'}<br>Magic Box · 3dalytus.lt</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

// Lithuanian vocative for a person's first name ("Andrius" -> "Andriau"). Companies and unknown names -> plain "Sveiki,".
export function vocative(client) {
  const parts = String(client || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length || parts.length > 2) return '';
  if (/^(uab|mb|vš[įi]|ab|iį|ii|ltd|oü|sia|gmbh)$/i.test(parts[0]) || /[„"“0-9]/.test(client)) return '';
  const n = parts[0];
  if (!/^[A-ZĄČĘĖĮŠŲŪŽ][a-ząčęėįšųūž]+$/.test(n)) return '';
  const rules = [[/ius$/, 'iau'], [/us$/, 'au'], [/ias$/, 'iau'], [/as$/, 'ai'], [/is$/, 'i'], [/ys$/, 'y'], [/ė$/, 'e'], [/a$/, 'a'], [/i$/, 'i']];
  for (const [re, rep] of rules) if (re.test(n)) return n.replace(re, rep);
  return '';
}
function greetText(client) { const v = vocative(client); return v ? `Sveiki, ${v},` : 'Sveiki,'; }
function greetLine(client) { const v = vocative(client); return v ? `Sveiki, ${esc(v)},` : 'Sveiki,'; }
function detailsTable(rows) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;border-bottom:1px solid #eee">${rows.join('')}</table>`;
}

// =====================================================================
// 1) ORDER PAID + RECEIPT  (apmokėta, su kvitu)  — the VAT invoice PDF is attached by the caller
// =====================================================================
export function orderConfirmationEmail({ client, position, tier, start, end, payment, statusUrl, paid, heroUrl, invoice }) {
  // `paid` true = card paid (receipt attached). false = card payment still pending.
  if (!paid) return awaitingPaymentEmail({ client, position, tier, start, end, payment, payUrl: statusUrl, heroUrl });
  const eur = (v) => Number(v).toLocaleString('lt-LT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const total = payment && payment.totalEur ? (payment.method === 'card' && payment.amount != null ? `${eur(payment.amount / 100)} € su PVM` : `${eur(payment.totalEur)} € (be PVM)`) : null;
  const invRow = invoice && invoice.url ? row('Sąskaita faktūra', `<a href="${invoice.url}" style="color:#E8592B;text-decoration:none;font-weight:600">${invoice.number} · PDF ↓</a>`) : '';
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">${greetLine(client)}<br>gavome ir patvirtinome Jūsų apmokėjimą. PVM sąskaita faktūra prisegta prie šio laiško. Žemiau – užsakymo informacija.</p>
${stat(tier, 'parodymų per savaitę<br>ant 69 m² ekrano')}
${detailsTable([
  row('Ekrano pusė', posName(position)),
  row('Laikotarpis', dateRange(start, end)),
  total ? row('Kaina', total) : '',
  row('Apmokėjimas', 'Apmokėta kortele ✓'),
  invRow,
])}
${button(statusUrl, 'Sekti užsakymą →')}`;
  return {
    subject: 'Jūsų užsakymas apmokėtas – Magic Box',
    html: shell({ hero: heroUrl || HERO, pillHtml: pill('✓ Užsakymas apmokėtas', '#15803d', '#e8f6ee'),
      h1: `Ačiū! Jūsų reklama netrukus švies ten, kur juda <span style="color:${ORANGE}">visas Alytus</span>`, bodyHtml: body }),
    text: `${greetText(client)}\ngavome ir patvirtinome Jūsų apmokėjimą. Sąskaitą rasite prisegtuke.\n\n${tier ? tier + ' parodymų per savaitę\n' : ''}Ekrano pusė: ${posName(position)}\nLaikotarpis: ${dateRange(start, end)}\n${total ? 'Kaina: ' + total + '\n' : ''}Apmokėjimas: Apmokėta kortele\n${statusUrl ? '\nBūsena: ' + statusUrl + '\n' : ''}\nMagic Box · 3dalytus.lt`,
  };
}

// =====================================================================
// 2) AWAITING PAYMENT  (laukiam apmokėjimo) — card only, with a "pay now" button
// =====================================================================
export function awaitingPaymentEmail({ client, position, tier, start, end, payment, payUrl, heroUrl }) {
  const total = payment && payment.totalEur ? `${payment.totalEur} €` : null;
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">${greetLine(client)}<br>Jūsų reklama paruošta — liko tik apmokėti kortele, ir ją paleisime. Mokėjimas saugus, per Stripe.</p>
${stat(tier, 'parodymų per savaitę<br>ant 69 m² ekrano')}
${detailsTable([
  row('Ekrano pusė', posName(position)),
  row('Laikotarpis', dateRange(start, end)),
  total ? row('Suma', total) : '',
  row('Apmokėjimas', 'Laukiama – kortele'),
])}
${button(payUrl, total ? `Apmokėti ${total} kortele →` : 'Apmokėti kortele →')}`;
  return {
    subject: 'Laukiame apmokėjimo – Magic Box',
    html: shell({ hero: heroUrl || HERO, pillHtml: pill('Laukiama apmokėjimo', '#b45309', '#fff7ed'),
      h1: 'Dar vienas žingsnis — ir Jūsų reklama švies Alytuje', bodyHtml: body }),
    text: `${greetText(client)}\nJūsų reklama paruošta — liko apmokėti kortele.\n\nEkrano pusė: ${posName(position)}\nLaikotarpis: ${dateRange(start, end)}\n${total ? 'Suma: ' + total + '\n' : ''}${payUrl ? '\nApmokėti: ' + payUrl + '\n' : ''}\nMagic Box · 3dalytus.lt`,
  };
}

// =====================================================================
// 3) AD LAUNCHED  (reklama paleista)
// =====================================================================
export function adLaunchedEmail({ client, position, tier, start, end, planned, statusUrl, heroUrl }) {
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">${greetLine(client)}<br>gera žinia — Jūsų reklama jau transliuojama ant Magic Box LED ekrano. Nuo šiol ją mato visi, kas pravažiuoja.</p>
${planned ? progress(0, planned) : stat(tier, 'parodymų per savaitę<br>ant 69 m² ekrano')}
${detailsTable([
  row('Ekrano pusė', posName(position)),
  row('Rodymo laikotarpis', dateRange(start, end)),
  row('Būsena', 'Transliuojama ✓'),
])}
${button(statusUrl, 'Stebėti parodymus →')}`;
  return {
    subject: 'Jūsų reklama paleista – Magic Box',
    html: shell({ hero: heroUrl || HERO, pillHtml: pill('● Transliuojama', '#15803d', '#e8f6ee'),
      h1: `Jūsų reklama jau <span style="color:${ORANGE}">švyti Alytuje</span>`, bodyHtml: body }),
    text: `${greetText(client)}\nJūsų reklama jau transliuojama ant Magic Box ekrano.\n\nEkrano pusė: ${posName(position)}\nLaikotarpis: ${dateRange(start, end)}\nBūsena: Transliuojama\n${statusUrl ? '\nUžsakymas: ' + statusUrl + '\n' : ''}\nMagic Box · 3dalytus.lt`,
  };
}

// =====================================================================
// 4) CAMPAIGN ENDED + REPORT + EXTEND  (kampanija baigėsi, ataskaita, Pratęsti)
// =====================================================================
export function campaignEndedEmail({ client, position, tier, start, end, plays, planned, extendUrl, reportUrl, heroUrl }) {
  const playsStr = plays != null ? Number(plays).toLocaleString('lt-LT') : null;
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">${greetLine(client)}<br>Jūsų reklamos kampanija baigėsi. Ačiū, kad reklamavotės Magic Box ekrane! Žemiau rasite trumpą kampanijos ataskaitą.</p>
${plays != null ? progress(plays, planned) : ''}
${detailsTable([
  row('Ekrano pusė', posName(position)),
  row('Laikotarpis', dateRange(start, end)),
  tier ? row('Paketas', tier + ' parodymų / sav.') : '',
  playsStr ? row('Iš viso parodymų', playsStr) : '',
])}
<p style="margin:20px 0 0;color:#555;font-size:15px;line-height:1.55">Norite tęsti? Pratęskite kampaniją tomis pačiomis sąlygomis vienu paspaudimu.</p>
${button(extendUrl, 'Pratęsti kampaniją →')}
${reportUrl ? `<p style="margin:14px 0 0;text-align:center"><a href="${esc(reportUrl)}" style="color:#9a9a9a;font-size:13px;text-decoration:underline">Pilna ataskaita</a></p>` : ''}`;
  return {
    subject: 'Kampanija baigėsi – ataskaita ir pratęsimas · Magic Box',
    html: shell({ hero: heroUrl || HERO, pillHtml: pill('Kampanija baigėsi', '#6b7280', '#f3f4f6'),
      h1: `Kampanija baigta — štai, ką <span style="color:${ORANGE}">pasiekėte</span>`, bodyHtml: body }),
    text: `${greetText(client)}\nJūsų kampanija baigėsi.\n\nEkrano pusė: ${posName(position)}\nLaikotarpis: ${dateRange(start, end)}\n${playsStr ? 'Iš viso parodymų: ' + playsStr + '\n' : ''}${extendUrl ? '\nPratęsti: ' + extendUrl + '\n' : ''}\nMagic Box · 3dalytus.lt`,
  };
}

// Plays progress: big number, then a bar – green = shown, grey = still to show.
function progress(shown, planned) {
  const pct = planned ? Math.max(0, Math.min(100, Math.round((shown / planned) * 100))) : 100;
  const g = Math.max(pct, shown > 0 ? 2 : 0), rest = 100 - g;
  const n = (x) => Number(x || 0).toLocaleString('lt-LT');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f5;border:1px solid #ececea;border-radius:14px;margin:22px 0 0"><tr><td style="padding:22px 24px">
<div style="font-size:13px;color:#8a8a8a">Jau parodyta</div>
<div style="margin-top:4px"><span style="font-size:44px;font-weight:800;line-height:1;color:#111">${n(shown)}</span>${planned ? `<span style="font-size:16px;color:#9a9a9a;font-weight:600"> / ${n(planned)}</span>` : ''}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0 0;border-collapse:separate;border-radius:999px;overflow:hidden"><tr>
${g ? `<td width="${g}%" height="14" style="height:14px;background:#22a06b;font-size:0;line-height:0;${rest ? '' : 'border-radius:999px'}${rest ? 'border-radius:999px 0 0 999px' : ''}">&nbsp;</td>` : ''}
${rest ? `<td width="${rest}%" height="14" style="height:14px;background:#dcdcd8;font-size:0;line-height:0;${g ? 'border-radius:0 999px 999px 0' : 'border-radius:999px'}">&nbsp;</td>` : ''}
</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:10px 0 0"><tr>
<td style="font-size:13px;color:#22a06b;font-weight:700">${pct} % parodyta</td>
<td style="font-size:13px;color:#8a8a8a;text-align:right">${planned ? (planned > shown ? 'liko ' + n(planned - shown) : 'planas įvykdytas') : ''}</td>
</tr></table>
</td></tr></table>`;
}

// =====================================================================
// MID-CAMPAIGN PROGRESS  (tarpiniai rezultatai)
// =====================================================================
export function campaignProgressEmail({ client, position, tier, start, end, plays, planned, statusUrl, heroUrl }) {
  const n = (x) => Number(x || 0).toLocaleString('lt-LT');
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">${greetLine(client)}<br>Jūsų kampanija įpusėjo. Štai kiek kartų reklama jau buvo parodyta ir kiek parodymų dar laukia.</p>
${progress(plays, planned)}
${detailsTable([
  row('Ekrano pusė', posName(position)),
  row('Laikotarpis', dateRange(start, end)),
  tier ? row('Paketas', tier + ' parodymų / sav.') : '',
])}
${statusUrl ? button(statusUrl, 'Stebėti parodymus →') : ''}`;
  return {
    subject: 'Tarpiniai rezultatai: ' + n(plays) + ' parodymų – Magic Box',
    html: shell({ hero: heroUrl || HERO, pillHtml: pill('● Kampanija vyksta', '#15803d', '#e8f6ee'),
      h1: `Jūsų reklama jau parodyta<br><span style="color:${ORANGE};white-space:nowrap">${n(plays)} kartų</span>`, bodyHtml: body }),
    text: `${greetText(client)}\nJūsų kampanija įpusėjo.\n\nJau parodyta: ${n(plays)}${planned ? ' iš ' + n(planned) : ''}\nLaikotarpis: ${dateRange(start, end)}\n${statusUrl ? '\nUžsakymas: ' + statusUrl + '\n' : ''}\nMagic Box · 3dalytus.lt`,
  };
}

// =====================================================================
// 5) FIX FILE NEEDED  (reikia pataisyti failą)
// =====================================================================
export function fixFileEmail({ client, position, reason, uploadUrl, heroUrl }) {
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">${greetLine(client)}<br>peržiūrėjome Jūsų reklamą ir, deja, dar negalime jos paleisti — failą reikia šiek tiek pataisyti.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;margin:20px 0 0"><tr>
<td style="padding:18px 20px;color:#991b1b;font-size:14px;line-height:1.55"><b>Ką reikia pataisyti:</b><br>${esc(reason || 'Failas neatitinka techninių reikalavimų.')}</td>
</tr></table>
${detailsTable([ row('Ekrano pusė', posName(position)) ])}
<p style="margin:20px 0 0;color:#555;font-size:15px;line-height:1.55">Pataisykite ir įkelkite failą iš naujo — iškart peržiūrėsime. Reikalavimus rasite portale.</p>
${button(uploadUrl, 'Įkelti pataisytą failą →')}`;
  return {
    subject: 'Reikia pataisyti failą – Magic Box',
    html: shell({ hero: heroUrl || HERO, pillHtml: pill('Reikia pataisymo', '#b91c1c', '#fef2f2'),
      h1: 'Vos vienas žingsnis iki paleidimo', bodyHtml: body }),
    text: `${greetText(client)}\nFailą reikia pataisyti prieš paleidžiant.\n\nKą pataisyti: ${reason || 'Failas neatitinka reikalavimų.'}\nEkrano pusė: ${posName(position)}\n${uploadUrl ? '\nĮkelti iš naujo: ' + uploadUrl + '\n' : ''}\nMagic Box · 3dalytus.lt`,
  };
}

// =====================================================================
// 6) EXTEND RESERVATION  (pratęsti rezervaciją)
// =====================================================================
export function extendReservationEmail({ client, position, end, extendUrl, daysLeft, heroUrl }) {
  const left = daysLeft != null ? `Jūsų kampanija baigiasi po ${daysLeft} d.` : 'Jūsų kampanija netrukus baigiasi.';
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">${greetLine(client)}<br>${left} Pratęskite rezervaciją, ir reklama bus rodoma toliau be pertraukos – jūsų laiką ekrane išlaikysime.</p>
${detailsTable([
  row('Ekrano pusė', posName(position)),
  end ? row('Pabaigos data', end) : '',
])}
${button(extendUrl, 'Pratęsti rezervaciją →')}`;
  return {
    subject: 'Pratęskite rezervaciją – Magic Box',
    html: shell({ hero: heroUrl || HERO, pillHtml: pill('Baigiasi netrukus', '#b45309', '#fff7ed'),
      h1: `Nepraraskite savo vietos ant <span style="color:${ORANGE}">ekrano</span>`, bodyHtml: body }),
    text: `${greetText(client)}\n${left}\n\nEkrano pusė: ${posName(position)}\n${end ? 'Pabaiga: ' + end + '\n' : ''}${extendUrl ? '\nPratęsti: ' + extendUrl + '\n' : ''}\nMagic Box · 3dalytus.lt`,
  };
}

// =====================================================================
// 7) INTERNAL NEW-ORDER NOTICE  (vidinis pranešimas apie naują užsakymą) — plain, to the team
// =====================================================================
export function internalNewOrderEmail({ client, position, tier, start, end, email, phone, totalEur, adminUrl }) {
  const body = `
<p style="margin:16px 0 0;color:#555;font-size:15px;line-height:1.55">Gautas naujas užsakymas per portalą.</p>
${detailsTable([
  row('Įmonė', esc(client || '—')),
  row('Ekrano pusė', posName(position)),
  tier ? row('Paketas', tier + ' parodymų / sav.') : '',
  row('Datos', dateRange(start, end)),
  totalEur != null ? row('Suma', totalEur + ' €') : '',
  row('El. paštas', esc(email || '—')),
  phone ? row('Telefonas', esc(phone)) : '',
])}
${button(adminUrl, 'Atidaryti admin →')}`;
  return {
    subject: `🟠 Naujas užsakymas: ${client || '—'} · Magic Box`,
    html: shell({ hero: null, headerRight: 'Vidinis pranešimas', pillHtml: pill('Naujas užsakymas', '#b45309', '#fff7ed'),
      h1: '', bodyHtml: body, footerNote: 'Vidinis pranešimas · Magic Box sistema' }),
    text: `Naujas užsakymas (portalas)\nĮmonė: ${client || '—'}\nEkrano pusė: ${posName(position)}\n${tier ? 'Paketas: ' + tier + ' parod./sav.\n' : ''}Datos: ${dateRange(start, end)}\n${totalEur != null ? 'Suma: ' + totalEur + ' €\n' : ''}El. paštas: ${email || '—'}\n${phone ? 'Telefonas: ' + phone + '\n' : ''}${adminUrl ? '\nAdmin: ' + adminUrl + '\n' : ''}`,
  };
}

// =====================================================================
// 8) MAGIC LINK  (prisijungimas prie kliento paskyros)
// =====================================================================
export function magicLinkEmail({ client, loginUrl }) {
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">${greetLine(client)}<br>paspauskite mygtuką žemiau ir pateksite į savo Magic Box paskyrą — ten rasite visus savo užsakymus, apmokėjimus, parodymų skaičių ir sąskaitas.</p>
${button(loginUrl, 'Prisijungti prie paskyros →')}
<p style="margin:18px 0 0;color:#9a9a9a;font-size:12px;line-height:1.6">Nuoroda galioja 30 dienų ir skirta tik Jums. Jei neprašėte prisijungimo, tiesiog ignoruokite šį laišką.</p>`;
  return {
    subject: 'Jūsų prisijungimo nuoroda – Magic Box',
    html: shell({ hero: null, headerRight: 'Kliento paskyra', pillHtml: '', h1: 'Jūsų paskyra laukia', bodyHtml: body }),
    text: `${greetText(client)}\nPrisijunkite prie Magic Box paskyros:\n${loginUrl}\n\nNuoroda galioja 30 dienų.\nMagic Box · 3dalytus.lt`,
  };
}

// 9) Someone asked for a login link, but this email has no orders yet.
export function noAccountEmail({ orderUrl }) {
  const body = `
<p style="margin:18px 0 0;color:#555;font-size:15px;line-height:1.55">Sveiki,<br>šiuo el. pašto adresu dar nepateikta nė vieno užsakymo, todėl paskyros dar nėra. Paskyrą sukursime automatiškai, kai pateiksite pirmąjį užsakymą – tam užtenka kelių minučių, skambinti niekam nereikia.</p>
${button(orderUrl, 'Pateikti pirmą užsakymą →')}
<p style="margin:18px 0 0;color:#9a9a9a;font-size:12px;line-height:1.6">Jei užsakymą pateikėte kitu el. paštu, prisijunkite su juo. Jei neprašėte šio laiško, tiesiog jį ignoruokite.</p>`;
  return {
    subject: 'Paskyros dar nėra – Magic Box',
    html: shell({ hero: null, headerRight: 'Kliento paskyra', pillHtml: '', h1: 'Paskyros dar nėra', bodyHtml: body }),
    text: `Sveiki,\nšiuo el. pašto adresu dar nepateikta nė vieno užsakymo. Paskyrą sukursime automatiškai, kai pateiksite pirmąjį užsakymą:\n${orderUrl}\n\nMagic Box · 3dalytus.lt`,
  };
}

// =====================================================================
// 10) MONTHLY NEWSLETTER (mėnesio naujienlaiškis) — market trends LT + world, our screen's month, a tip
// =====================================================================
// items: [{ title, text }]; stats: [{ big, small }] (3 works best); unsubscribeUrl required for marketing mail.
export function newsletterEmail({ month, title, intro, lt = [], world = [], stats = [], tip, ctaUrl, ctaLabel = 'Užsakyti reklamą →', heroUrl, unsubscribeUrl }) {
  const sec = (label) => `<p style="margin:28px 0 0;color:${ORANGE};font-size:12px;font-weight:700;letter-spacing:.06em">${esc(label)}</p>`;
  const items = (list) => list.map((it) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 0"><tr>
<td width="6" style="background:${ORANGE};border-radius:3px"></td>
<td style="padding:2px 0 2px 14px">
<p style="margin:0;color:#111;font-size:15px;font-weight:700;line-height:1.35">${esc(it.title)}</p>
<p style="margin:4px 0 0;color:#555;font-size:14px;line-height:1.55">${esc(it.text)}</p>
</td></tr></table>`).join('');
  const statRow = stats.length ? `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 0"><tr>
${stats.map((s, i) => `<td width="${Math.floor(100 / stats.length)}%" style="background:#f6f6f6;border-radius:12px;padding:14px 12px;vertical-align:top${i ? ';border-left:6px solid #fff' : ''}">
<p style="margin:0;color:#111;font-size:22px;font-weight:800;line-height:1.1">${esc(s.big)}</p>
<p style="margin:6px 0 0;color:#777;font-size:12px;line-height:1.4">${esc(s.small)}</p></td>`).join('')}
</tr></table>` : '';
  const body = `
<p style="margin:16px 0 0;color:#555;font-size:15px;line-height:1.6">${esc(intro)}</p>
${lt.length ? sec('Lietuvoje') + items(lt) : ''}
${world.length ? sec('Pasaulyje') + items(world) : ''}
${stats.length ? sec('Mūsų ekranas per mėnesį') + statRow : ''}
${tip ? `${sec('Patarimas')}<p style="margin:10px 0 0;background:#fff4ec;border-radius:12px;padding:14px 16px;color:#5a3a24;font-size:14px;line-height:1.55">${esc(tip)}</p>` : ''}
${ctaUrl ? button(ctaUrl, ctaLabel) : ''}`;
  const foot = `Gaunate šį laišką, nes esate Magic Box klientas.${unsubscribeUrl ? ` <a href="${esc(unsubscribeUrl)}" style="color:#9a9a9a">Atsisakyti naujienlaiškio</a>` : ''}`;
  const plain = [title, '', intro, '',
    ...(lt.length ? ['Lietuvoje:', ...lt.map((i) => `– ${i.title}: ${i.text}`), ''] : []),
    ...(world.length ? ['Pasaulyje:', ...world.map((i) => `– ${i.title}: ${i.text}`), ''] : []),
    ...(stats.length ? ['Mūsų ekranas per mėnesį:', ...stats.map((s) => `– ${s.big} ${s.small}`), ''] : []),
    ...(tip ? ['Patarimas: ' + tip, ''] : []),
    ctaUrl || '', unsubscribeUrl ? 'Atsisakyti: ' + unsubscribeUrl : '', 'Magic Box · 3dalytus.lt'].join('\n');
  return {
    subject: `${title} – Magic Box`,
    html: shell({ hero: heroUrl || HERO, headerRight: 'Naujienlaiškis', pillHtml: pill(month, ORANGE, '#fff4ec'), h1: esc(title), bodyHtml: body, footerNote: foot }),
    text: plain,
  };
}
