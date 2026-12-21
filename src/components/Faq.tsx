import { useTr } from '../i18n';
import seo from '../seo.json';
import { Reveal, SectionTitle } from './ui';

export default function Faq() {
  const tr = useTr();
  return (
    <section className="faq-section stack" id="faq">
      <div className="container faq-grid">
        <SectionTitle
          eyebrow="FAQs"
          title="Home Nursing In Lahore: Your Questions Answered"
          text="Everything families ask us before booking a nurse at home."
        />
        <Reveal className="faq-list" delay={100}>
          {seo.faqs.map((f) => (
            <details key={f.q} className="faq-item">
              <summary>{tr(f.q)}</summary>
              <p>{tr(f.a)}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
