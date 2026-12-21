import { useTr } from '../i18n';
import { LangSwitch } from './LangSwitch';
import { useEffect } from 'react';
import { brand, contact, posts } from '../data';
import { Button, Logo } from './ui';

export default function CaseStudy({ slug }: { slug: string }) {
  const tr = useTr();
  const i = posts.findIndex((p) => p.slug === slug);
  const p = posts[i];

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = p ? `${p.title} | ${brand}` : `Case study | ${brand}`;
  }, [p]);

  if (!p) {
    return (
      <div className="legal-page">
        <main className="container legal-body">
          <h1>Case study not found</h1>
          <p>
            <a href="/">{tr('Back to website')}</a>
          </p>
        </main>
      </div>
    );
  }

  const more = posts.filter((x) => x.slug !== slug);

  return (
    <div className="case-page">
      <header className="legal-header">
        <div className="container legal-header-inner">
          <a href="/" className="navbar-brand">
            <Logo />
          </a>
          <LangSwitch />
          <a href="/" className="legal-back">
            {tr('Back to website')}
          </a>
        </div>
      </header>

      <main>
      <section className="case-hero">
        <div className="container case-hero-inner">
          <span className="case-tag">{tr('Case Study')} · {tr(p.tag)}</span>
          <h1>{tr(p.title)}</h1>
          <p className="case-lead">{tr(p.summary)}</p>
        </div>
      </section>

      <div className="container case-body">
        <img className="case-cover" src={`/images/post-${i + 1}.jpg`} alt={p.title} />

        <dl className="case-facts">
          {p.facts.map((f) => (
            <div key={f.label}>
              <dt>{tr(f.label)}</dt>
              <dd>{tr(f.value)}</dd>
            </div>
          ))}
        </dl>

        <article className="case-article">
          <h2>{tr('The challenge')}</h2>
          {p.challenge.map((t) => (
            <p key={t}>{tr(t)}</p>
          ))}

          <h2>{tr('How we helped')}</h2>
          <ol className="case-steps">
            {p.care.map((c) => (
              <li key={c.title}>
                <h3>{tr(c.title)}</h3>
                <p>{tr(c.text)}</p>
              </li>
            ))}
          </ol>

          <h2>{tr('The result')}</h2>
          {p.outcome.map((t) => (
            <p key={t}>{tr(t)}</p>
          ))}

          <aside className="case-takeaways">
            <h3>{tr('Key takeaways')}</h3>
            <ul>
              {p.takeaways.map((t) => (
                <li key={t}>{tr(t)}</li>
              ))}
            </ul>
          </aside>

          <p className="case-note">
            {tr('Details have been changed and names removed to protect patient privacy. This story is for information and is not medical advice. In an emergency call 1122.')}
          </p>
        </article>

        <div className="case-cta">
          <div>
            <h2>{tr('Need similar care for your family?')}</h2>
            <p>{tr('Tell us what you need and a nurse will get back to you on WhatsApp.')}</p>
          </div>
          <div className="case-cta-actions">
            <Button href="/#appointment" variant="highlighted">
              Book A Visit
            </Button>
            <a className="case-wa" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer">
              WhatsApp {contact.topPhone}
            </a>
          </div>
        </div>

        <h2 className="case-more-title">{tr('More case studies')}</h2>
        <div className="case-more">
          {more.map((m) => (
            <a key={m.slug} href={`/case-studies/${m.slug}`} className="case-more-card">
              <span>{tr(m.tag)}</span>
              <strong>{tr(m.title)}</strong>
              <em>{tr('Read case study')} →</em>
            </a>
          ))}
        </div>
      </div>
      </main>
    </div>
  );
}
