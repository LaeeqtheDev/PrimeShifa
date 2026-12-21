import { brand, contact, footer, posts } from '../data';
import { Button, Icon, Logo, Reveal, Socials, SplitText } from './ui';

export function Blog() {
  return (
    <section className="our-blog stack">
      <div className="container">
        <div className="section-row">
          <div className="section-title">
            <h3 className="eyebrow">News &amp; Blog</h3>
            <SplitText text="Our Latest Insights and updates" />
          </div>
          <Button href="#">View All Blog</Button>
        </div>

        <div className="blog-grid">
          {posts.map((p, i) => (
            <Reveal key={p.title} delay={i * 120}>
              <article className="blog-item">
                <div className="post-featured-image">
                  <a href="#" aria-label={p.title}>
                    <img src={`/images/post-${i + 1}.jpg`} alt={p.title} loading="lazy" />
                  </a>
                  <ul className="post-tags">
                    <li>{p.tag}</li>
                  </ul>
                </div>
                <div className="post-item-body">
                  <time>{p.date}</time>
                  <h2>
                    <a href="#">{p.title}</a>
                  </h2>
                  <a href="#" className="readmore-btn">
                    Read More <Icon name="arrow-right" size={14} />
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
  return (
    <footer className="main-footer stack" id="contact">
      <div className="container">
        <div className="about-footer">
          <a href="#top" className="footer-logo">
            <Logo />
          </a>
          <div className="about-footer-content">
            <h3>{footer.heading}</h3>
            <p>{footer.text}</p>
          </div>
        </div>

        <div className="footer-links-box">
          <div className="footer-links">
            <h3>quick links</h3>
            <ul>
              {footer.quick.map((l) => (
                <li key={l}>
                  <a href={l === 'about us' ? '#about' : l === 'services' ? '#services' : '#contact'}>{l}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-links">
            <h3>more services</h3>
            <ul>
              {footer.more.map((l) => (
                <li key={l}>
                  <a href="#services">{l}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-links footer-social">
            <h3>social media</h3>
            <Socials size={20} />
          </div>

          <div className="footer-links">
            <h3>working hours</h3>
            <ul>
              {footer.hours.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>

          <div className="footer-links footer-contact">
            <h3>Help and Support</h3>
            <p>
              <a href={contact.supportPhoneHref}>
                <img src="/images/icon-phone.svg" alt="" width={20} height={20} />
                {contact.supportPhone}
              </a>
            </p>
            <p>
              <a href={`mailto:${contact.supportEmail}`}>
                <img src="/images/icon-mail.svg" alt="" width={20} height={20} />
                {contact.supportEmail}
              </a>
            </p>
          </div>
        </div>

        <div className="footer-copyright">
          <p className="footer-copyright-text">
            Copyright {new Date().getFullYear()} {brand}. All Rights Reserved.
          </p>
          <p className="footer-disclaimer">
            Prime Shifa is not an emergency service. In an emergency, call 1122 or go to the nearest hospital.
          </p>
          <ul className="footer-terms">
            <li>
              <a href="#/privacy">privacy policy</a>
            </li>
            <li>
              <a href="#/terms">terms and conditions</a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
