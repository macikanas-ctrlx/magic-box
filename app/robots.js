import { SITE } from '../lib/blog';

const PRIVATE = ['/admin', '/api/', '/player', '/kalibracija', '/portalas/paskyra'];
// AI search / answer engines are explicitly welcome, so they can read and cite 3dalytus.lt.
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot'];

export default function robots() {
  return {
    rules: [
      ...AI_BOTS.map((userAgent) => ({ userAgent, allow: '/', disallow: PRIVATE })),
      { userAgent: '*', allow: '/', disallow: PRIVATE },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
