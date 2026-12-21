import { useTr } from '../i18n';
import { brand, contact, footer, posts } from '../data';
import { Icon, Logo, Reveal, Socials, SplitText } from './ui';

export function Blog() {
  const tr = useTr();
  return (
    <section className="our-blog stack" id="blog">
      <div className="container">
        <div className="section-row">
          <div className="section-title">
            <h3 className="eyebrow">{tr('Case Studies')}</h3>
            <SplitText text="Real Care, Real Results At Home" />
          </div>
        </div>

        <div className="blog-grid">
          {posts.map((p, i) => (
            <Reveal key={p.slug} delay={i * 120}>
              <article className="blog-item">
                <div className="post-featured-image">
                  <a href={`/case-studies/${p.slug}`} aria-label={p.title}>
                    <img src={`/images/post-${i + 1}.jpg`} alt={p.title} loading="lazy" />
                  </a>
                  <ul className="post-tags">
                    <li>{tr(p.tag)}</li>
                  </ul>
                </div>
                <div className="post-item-body">
                  <time>{tr(p.date)}</time>
                  <h2>
                    <a href={`/case-studies/${p.slug}`}>{tr(p.title)}</a>
                  </h2>
                  <p className="post-summary">{tr(p.summary)}</p>
                  <a href={`/case-studies/${p.slug}`} className="readmore-btn">
                    {tr('Read Case Study')} <Icon name="arrow-right" size={14} />
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const tr = useTr();
  return (
    <footer className="main-footer stack" id="contact">
      <div className="container">
        <div className="about-footer">
          <a href="#top" className="footer-logo">
            <Logo />
          </a>
          <div className="about-footer-content">
            <h3>{tr(footer.heading)}</h3>
            <p>{tr(footer.text)}</p>
          </div>
        </div>

        <div className="footer-links-box">
          <div className="footer-links">
            <h3>{tr('quick links')}</h3>
            <ul>
              {footer.quick.map((l) => (
                <li key={l}>
                  <a href={l === 'about us' ? '#about' : l === 'services' ? '#services' : '#contact'}>{tr(l)}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-links">
            <h3>{tr('more services')}</h3>
            <ul>
              {footer.more.map((l) => (
                <li key={l}>
                  <a href="#services">{tr(l)}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-links footer-social">
            <h3>{tr('social media')}</h3>
            <Socials size={20} />
          </div>

          <div className="footer-links">
            <h3>{tr('working hours')}</h3>
            <ul>
              {footer.hours.map((l) => (
                <li key={l}>{tr(l)}</li>
              ))}
            </ul>
          </div>

          <div className="footer-links footer-contact">
            <h3>{tr('Help and Support')}</h3>
            <p>
              <a href={contact.supportPhoneHref}>
                <img src="/images/icon-phone.svg" alt="" width={20} height={20} />
                {contact.supportPhone}
              </a>
            </p>
            {contact.supportEmail && (
              <p>
                <a href={`mailto:${contact.supportEmail}`}>
                  <img src="/images/icon-mail.svg" alt="" width={20} height={20} />
                  {contact.supportEmail}
                </a>
              </p>
            )}
          </div>
        </div>

        <div className="footer-copyright">
          <p className="footer-copyright-text">
            {tr('Copyright')} {new Date().getFullYear()} {brand}. {tr('All Rights Reserved.')}
          </p>
          <p className="footer-disclaimer">
            {tr('Prime Shifa is not an emergency service. In an emergency, call 1122 or go to the nearest hospital.')}
          </p>
          <ul className="footer-terms">
            <li>
              <a href="/privacy">{tr('privacy policy')}</a>
            </li>
            <li>
              <a href="/terms">{tr('terms and conditions')}</a>
            </li>
          </ul>
          <p className="footer-powered">
            {tr('Powered & managed by')}{' '}
            <a href="https://northfoundry.co" target="_blank" rel="noopener noreferrer">
              North Foundry
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
