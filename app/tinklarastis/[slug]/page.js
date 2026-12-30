import { notFound } from 'next/navigation';
import { getPosts, getPost, relatedPosts, ltDate, SITE } from '../../../lib/blog';
import { BLOG_CSS, BlogNav, BlogFoot } from '../blogstyle';

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = getPost(slug);
  if (!p) return {};
  const url = `${SITE}/tinklarastis/${p.slug}`;
  const img = p.cover ? (p.cover.startsWith('http') ? p.cover : SITE + p.cover) : `${SITE}/hero-loop.jpg`;
  return {
    title: `${p.title} | Magic Box`,
    description: p.description,
    keywords: p.keyword ? [p.keyword] : undefined,
    alternates: { canonical: url },
    openGraph: { title: p.title, description: p.description, url, siteName: 'Magic Box', locale: 'lt_LT', type: 'article', publishedTime: p.date, images: [img] },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description, images: [img] },
  };
}

export default async function BlogPost({ params }) {
  const { slug } = await params;
  const p = getPost(slug);
  if (!p) notFound();
  const url = `${SITE}/tinklarastis/${p.slug}`;
  const img = p.cover ? (p.cover.startsWith('http') ? p.cover : SITE + p.cover) : `${SITE}/hero-loop.jpg`;
  const ld = [{
    '@context': 'https://schema.org', '@type': 'Article',
    headline: p.title, description: p.description, datePublished: p.date, dateModified: p.date,
    image: [img], inLanguage: 'lt', mainEntityOfPage: url,
    author: { '@type': 'Organization', name: 'Magic Box', url: SITE },
    publisher: { '@type': 'Organization', name: 'Magic Box', url: SITE },
  }];
  if (p.faq.length) ld.push({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  });
  const rel = relatedPosts(p.slug);
  return (
    <main className="bl">
      <style>{BLOG_CSS}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <BlogNav active />
      <article className="bl-main">
        <a className="bl-back" href="/tinklarastis">← Visi įrašai</a>
        <h1>{p.title}</h1>
        <p className="bl-meta">{ltDate(p.date)} · {p.minutes} min. skaitymo</p>
        {p.cover && <img className="bl-cover" src={p.cover} alt={p.title} />}
        <div className="bl-art" dangerouslySetInnerHTML={{ __html: p.html }} />
        {p.faq.length > 0 && (
          <section className="bl-faq">
            <h2>Dažni klausimai</h2>
            {p.faq.map((f, i) => (
              <details key={i} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>
            ))}
          </section>
        )}
        <section className="bl-cta">
          <h3>Norite savo reklamos ant 69 m² ekrano?</h3>
          <p>Pasirinkite parodymų paketą, įkelkite failą ir pateikite užsakymą – per kelias minutes, be skambučių.</p>
          <a className="bl-btn" href="/portalas">Pateikti užsakymą →</a>
        </section>
        {rel.length > 0 && (
          <section className="bl-rel">
            <h2>Taip pat skaitykite</h2>
            <div className="bl-list">
              {rel.map((r) => (
                <a key={r.slug} className="bl-card" href={`/tinklarastis/${r.slug}`}>
                  <h2>{r.title}</h2><p>{r.description}</p>
                </a>
              ))}
            </div>
          </section>
        )}
      </article>
      <BlogFoot />
    </main>
  );
}
