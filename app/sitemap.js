import { getPosts, SITE } from '../lib/blog';

export default function sitemap() {
  const now = new Date().toISOString().slice(0, 10);
  const pages = [
    { url: `${SITE}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/portalas`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/portalas/reikalavimai`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/tinklarastis`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
  ];
  const posts = getPosts().map((p) => ({ url: `${SITE}/tinklarastis/${p.slug}`, lastModified: p.date || now, changeFrequency: 'monthly', priority: 0.7 }));
  return [...pages, ...posts];
}
