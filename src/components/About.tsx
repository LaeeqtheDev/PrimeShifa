import { useTr } from '../i18n';
import { aboutList } from '../data';
import { brand } from '../data';
import { Button, Icon, LogoMark, Reveal, SectionTitle, useInView } from './ui';

export default function About() {
  const tr = useTr();
  const [imgRef, imgIn] = useInView<HTMLDivElement>(0.15);
  return (
    <section className="about-us stack" id="about">
      <div className="container about-grid">
        <div className="about-content">
          <SectionTitle
            eyebrow="About Us"
            title="Hospital-Standard Care, Delivered To Your Home"
            text="Prime Shifa was founded by Riaz Ahmed, who has spent 13 years in healthcare working in some of Lahore's larger, most trusted and best-equipped hospitals. He started Prime Shifa to bring that same standard of nursing to your family at home: elder care, post-surgery recovery, wound dressing, and care for new mothers and babies."
          />

          <div className="about-extra">
            <ul className="about-list">
              {aboutList.map((item, i) => (
                <li key={item}>
                  <span className="about-list-icon">
                    <img src={`/images/icon-about-list-${i + 1}.svg`} alt="" width={40} height={40} />
                  </span>
                  <span>{tr(item)}</span>
                </li>
              ))}
            </ul>

            <Reveal className="about-testimonial-card" delay={150}>
              <div className="avatar-stack" aria-label="Happy customers">
                {['AK', 'SF', 'MH', 'RN'].map((n, i) => (
                  <span key={n} className={`avatar-chip c${i + 1}`}>
                    {n}
                  </span>
                ))}
              </div>
              <div className="stars" role="img" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Icon key={i} name="star" size={16} filled />
                ))}
              </div>
              <p>{tr('Trusted By 4k+ Customers')}</p>
            </Reveal>
          </div>

          <Reveal className="about-btn" delay={200}>
            <Button href="#appointment">Book Appointment</Button>
          </Reveal>
        </div>

        <div className={`about-images ${imgIn ? 'is-in' : ''}`} ref={imgRef}>
          {['service-img-1.webp', 'about-us-img-2.jpg', 'about-us-img-3.jpg', 'service-img-5.webp'].map((file, k) => (
            <figure className={`about-image about-image-${k + 1}`} key={file}>
              <img src={`/images/${file}`} alt="Home care nurse caring for a patient at home in Lahore" loading="lazy" />
            </figure>
          ))}
          <div className="about-circle-logo">
            <LogoMark />
            <span>{brand}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
