import { useTr } from '../i18n';
import { services } from '../data';
import { Button, Reveal, SplitText } from './ui';

export default function Services() {
  const tr = useTr();
  return (
    <>
      <section className="our-services stack" id="services">
        <div className="container">
          <div className="section-row">
            <div className="section-title">
              <SplitText text="We Provide The Best Home Nursing Services In Lahore" />
              <p className="services-intro">
                {tr('Professional nursing and home care, delivered at your doorstep. Choose the care you need and book a visit that suits your family.')}
              </p>
            </div>
            <Button href="#appointment">Make An Appointment</Button>
          </div>

          <div className="services-grid">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={(i % 3) * 120}>
                <article className="service-item">
                  <div className="service-item-image">
                    <img src={`/images/service-img-${i + 1}.webp`} alt={`${s.title} at home in Lahore`} loading="lazy" />
                  </div>
                  <div className="service-icon-box">
                    <img src={`/images/icon-service-${i + 1}.svg`} alt="" width={40} height={40} />
                  </div>
                  <div className="service-body">
                    <h3>{tr(s.title)}</h3>
                    <p>{tr(s.text)}</p>
                    <div className="service-btn">
                      <a href="#appointment" aria-label={`Read more about ${s.title}`}>
                        <img src="/images/arrow-long-white.svg" alt="" width={18} height={18} />
                      </a>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <div className="navy-band stack" aria-hidden="true" />
    </>
  );
}
