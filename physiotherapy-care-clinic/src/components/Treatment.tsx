import { useState } from 'react';
import { accordion, qualityList, rehab } from '../data';
import { Button, Icon, Reveal, SectionTitle, SplitText, type IconName } from './ui';

export function Rehab() {
  return (
    <section className="care-rehab stack">
      <div className="container">
        <div className="section-row">
          <div className="section-title">
            <h3 className="eyebrow">Why Prime Shifa</h3>
            <SplitText text="Dependable Care, Right At Home" />
          </div>
          <Button href="#appointment">Make An Appointment</Button>
        </div>

        <div className="rehab-grid">
          {rehab.map((r, i) => (
            <Reveal key={r} delay={i * 80}>
              <div className="rehab-item">
                <div className="icon-box">
                  <img src={`/images/icon-rehab-benefits-${i + 1}.svg`} alt="" width={50} height={50} />
                </div>
                <h3>{r}</h3>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Quality() {
  return (
    <section className="quality-treatment stack">
      <div className="qt-image" aria-hidden="true" />
      <div className="container">
        <div className="qt-content">
          <SectionTitle
            eyebrow="Quality Care"
            title="Care You Can Trust"
            text="Being cared for at home is easier on patients and families. We focus on respectful, clear and dependable nursing care."
          />
          <ul className="check-list">
            {qualityList.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
          <Reveal>
            <Button href="#appointment">Make An Appointment</Button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const [open, setOpen] = useState(0);

  return (
    <section className="how-it-work stack" id="how">
      <div className="container how-grid">
        <div className="how-images">
          {[1, 2, 3, 4].map((n) => (
            <figure className={`how-image how-image-${n}`} key={n}>
              <img src={`/images/how-work-img-${n}.jpg`} alt="Nurse providing home care" loading="lazy" />
            </figure>
          ))}
        </div>

        <div className="how-content">
          <SectionTitle eyebrow="How It Works" title="Simple Steps To Book Your Visit" />
          <div className="accordion">
            {accordion.map((a, i) => {
              const isOpen = open === i;
              return (
                <div className={`accordion-item ${isOpen ? 'is-open' : ''}`} key={a.title}>
                  <h3>
                    <button
                      type="button"
                      className="accordion-button"
                      aria-expanded={isOpen}
                      aria-controls={`acc-panel-${i}`}
                      id={`acc-btn-${i}`}
                      onClick={() => setOpen(isOpen ? -1 : i)}
                    >
                      <span className="acc-icon">
                        <Icon name={a.icon as IconName} size={26} />
                      </span>
                      <span className="acc-title">{a.title}</span>
                      <Icon name="chevron-down" size={20} className="acc-chevron" />
                    </button>
                  </h3>
                  <div
                    id={`acc-panel-${i}`}
                    role="region"
                    aria-labelledby={`acc-btn-${i}`}
                    className="accordion-collapse"
                  >
                    <div className="accordion-body">
                      <p>{a.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
