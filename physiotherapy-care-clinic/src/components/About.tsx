import { aboutList } from '../data';
import { brand } from '../data';
import { Button, Icon, LogoMark, Reveal, SectionTitle } from './ui';

export default function About() {
  return (
    <section className="about-us stack" id="about">
      <div className="container about-grid">
        <div className="about-content">
          <SectionTitle
            eyebrow="About Us"
            title="Caring For You At Home"
            text="Prime Shifa Home Care Nursing Service provides professional care at your doorstep. Whether it is an elderly parent, a patient recovering at home, or a new mother and baby, our team brings dependable nursing care to you."
          />

          <div className="about-extra">
            <ul className="about-list">
              {aboutList.map((item, i) => (
                <li key={item}>
                  <span className="about-list-icon">
                    <img src={`/images/icon-about-list-${i + 1}.svg`} alt="" width={40} height={40} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <Reveal className="about-testimonial-card" delay={150}>
              <img src="/images/about-trusted-customer-img.png" alt="Customers" width={150} height={42} />
              <div className="stars" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Icon key={i} name="star" size={16} filled />
                ))}
              </div>
              <p>Trusted By 4k+ Customers</p>
            </Reveal>
          </div>

          <Reveal className="about-btn" delay={200}>
            <Button href="#appointment">Book Appointment</Button>
          </Reveal>
        </div>

        <div className="about-images">
          {[1, 2, 3, 4].map((n) => (
            <figure className={`about-image about-image-${n}`} key={n}>
              <img src={`/images/about-us-img-${n}.jpg`} alt="Nurse providing home care" loading="lazy" />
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
