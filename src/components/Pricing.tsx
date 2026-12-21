import { useTr } from '../i18n';
import { plans } from '../data';
import { Button, Icon, Reveal, SectionTitle } from './ui';

export default function Pricing() {
  const tr = useTr();
  return (
    <section className="our-pricing stack" id="plans">
      <div className="container pricing-grid">
        <div className="pricing-intro">
          <SectionTitle
            light
            eyebrow="Care Plans"
            title="Care Plans Made For Your Family"
            text="Every family is different. Tell us what you need and we will arrange a care plan and agree the details with you before the first visit."
          />
          <ul className="plan-points">
            <li>
              <Icon name="check" size={18} /> {tr('No fixed packages, you choose what you need')}
            </li>
            <li>
              <Icon name="check" size={18} /> {tr('Rates agreed with you before the first visit')}
            </li>
            <li>
              <Icon name="check" size={18} /> {tr('Available 24 hours, 7 days a week')}
            </li>
          </ul>
          <Button href="#appointment" variant="highlighted">
            Book A Visit
          </Button>
        </div>

        <div className="pricing-cards">
          {plans.map((p, i) => (
            <Reveal key={p.name} delay={i * 120}>
              <div className={`plan-card ${p.recommended ? 'is-featured' : ''}`}>
                {p.recommended && <span className="plan-badge">{tr('Most requested')}</span>}
                <h3 className="plan-name">{tr(p.name)}</h3>
                <p className="plan-tag">{tr(p.price)}</p>
                <p className="plan-text">{tr(p.text)}</p>
                <ul className="plan-list">
                  {p.features.map((f) => (
                    <li key={f}>
                      <span className="plan-check">
                        <Icon name="check" size={14} />
                      </span>
                      {tr(f)}
                    </li>
                  ))}
                </ul>
                <Button href="#appointment" variant={p.recommended ? 'highlighted' : undefined}>
                  Get Started
                </Button>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
