import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { marked } from 'marked';

// Blog posts live in content/blog/<slug>.md with frontmatter:
// title, description, date (YYYY-MM-DD), keyword, cover (optional), faq: [{ q, a }] (optional), draft (optional)
const DIR = path.join(process.cwd(), 'content', 'blog');
export const SITE = 'https://3dalytus.lt';

function readOne(file) {
  const slug = file.replace(/\.md$/, '');
  const raw = fs.readFileSync(path.join(DIR, file), 'utf8');
  const { data, content } = matter(raw);
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date || '');
  const words = content.split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: data.title || slug,
    description: data.description || '',
    date,
    keyword: data.keyword || '',
    cover: data.cover || '',
    faq: Array.isArray(data.faq) ? data.faq.filter((f) => f && f.q && f.a) : [],
    draft: data.draft === true,
    minutes: Math.max(1, Math.round(words / 200)),
    content,
  };
}

export function getPosts() {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR)
    .filter((f) => f.endsWith('.md'))
    .map(readOne)
    .filter((p) => !p.draft)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPost(slug) {
  const p = getPosts().find((x) => x.slug === slug);
  if (!p) return null;
  return { ...p, html: marked.parse(p.content) };
}

export function relatedPosts(slug, n = 3) {
  return getPosts().filter((p) => p.slug !== slug).slice(0, n);
}

const MONTHS = ['sausio', 'vasario', 'kovo', 'balandžio', 'gegužės', 'birželio', 'liepos', 'rugpjūčio', 'rugsėjo', 'spalio', 'lapkričio', 'gruodžio'];
export function ltDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
  if (!m) return d || '';
  return `${m[1]} m. ${MONTHS[+m[2] - 1]} ${+m[3]} d.`;
}
