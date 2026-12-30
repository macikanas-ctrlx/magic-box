import { getPosts, ltDate, SITE } from '../../lib/blog';
import { BLOG_CSS, BlogNav, BlogFoot } from './blogstyle';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Tinklaraštis – lauko ir LED ekranų reklama | Magic Box',
  description: 'Atsakymai į dažniausius klausimus apie LED ekranų reklamą Alytuje: kainos, formatai, auditorija ir patarimai, kaip sukurti veikiančią reklamą.',
  alternates: { canonical: `${SITE}/tinklarastis` },
  openGraph: {
    title: 'Tinklaraštis – Magic Box',
    description: 'Atsakymai į dažniausius klausimus apie LED ekranų reklamą Alytuje.',
    url: `${SITE}/tinklarastis`,
    siteName: 'Magic Box',
    locale: 'lt_LT',
    type: 'website',
    images: [`${SITE}/hero-loop.jpg`],
  },
};

export default function BlogIndex() {
  const posts = getPosts();
  return (
    <main className="bl">
      <style>{BLOG_CSS}</style>
      <BlogNav active />
      <div className="bl-main">
        <p className="bl-eyebrow">Tinklaraštis</p>
        <h1>Klausiate – atsakome</h1>
        <p className="bl-lead">Viskas apie reklamą LED ekrane Alytuje: kiek kainuoja, kas ją mato, kaip paruošti failą ir ką rinktis, kad reklama veiktų.</p>
        <div className="bl-list">
          {posts.map((p) => (
            <a key={p.slug} className="bl-card" href={`/tinklarastis/${p.slug}`}>
              <h2>{p.title}</h2>
              <p>{p.description}</p>
              <div className="m">{ltDate(p.date)} · {p.minutes} min. skaitymo</div>
            </a>
          ))}
          {!posts.length && <p className="bl-lead">Įrašų dar nėra.</p>}
        </div>
      </div>
      <BlogFoot />
    </main>
  );
}
