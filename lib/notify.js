// Best-effort outbound notification. Never throws — a failed notify must not
// break the client submission. Turns on only when the matching env vars exist,
// so with none set it is a silent no-op (and we fall back to the in-dashboard
// "Reikia dėmesio" list, which needs no secrets).
export async function notify(text, extra) {
  const jobs = [];

  // Telegram: set TG_ALERT_TOKEN (bot token) and TG_ALERT_CHAT (chat id).
  const tgToken = process.env.TG_ALERT_TOKEN;
  const tgChat = process.env.TG_ALERT_CHAT;
  if (tgToken && tgChat) {
    jobs.push(fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: tgChat, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(6000)
    }));
  }

  // Generic webhook (Make/Zapier/n8n/own): set ALERT_WEBHOOK to a URL.
  const hook = process.env.ALERT_WEBHOOK;
  if (hook) {
    jobs.push(fetch(hook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, ...(extra || {}) })
    }));
  }

  if (!jobs.length) return { sent: false, reason: 'no_channel' };
  try {
    await Promise.allSettled(jobs);
    return { sent: true };
  } catch (e) {
    return { sent: false, reason: String(e && e.message || e) };
  }
}
