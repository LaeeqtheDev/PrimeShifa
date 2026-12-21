import { useLang, useTr } from '../i18n';
import { useEffect, useState } from 'react';
import { testimonials } from '../data';
import { Icon, SectionTitle } from './ui';

function usePerView() {
  const [n, setN] = useState(() => (window.matchMedia('(max-width: 767px)').matches ? 1 : 2));
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const on = () => setN(mq.matches ? 1 : 2);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return n;
}

const initials = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');
export default function Testimonials() {
  const tr = useTr();
  const { lang } = useLang();
  const sign = lang === 'ur' ? 1 : -1;
  const perView = usePerView();
  const max = testimonials.length - perView;
  const [i, setI] = useState(0);
  const idx = Math.min(i, max);
  const gap = 30;

  useEffect(() => {
    const t = window.setInterval(() => setI((c) => (c >= max ? 0 : c + 1)), 6000);
    return () => window.clearInterval(t);
  }, [max]);

  return (
    <section className="our-testimonial stack" id="testimonials">
      <div className="container testimonial-grid">
        <div className="testimonial-intro">
          <SectionTitle
            light
            eyebrow="Testimonials"
            title="What Our Clients Say About Us"
            text="At Prime Shifa, we pride ourselves on caring for your family at home. Here is what families say about our service."
          />
          <div className="testimonial-nav">
            <button type="button" aria-label="Previous" onClick={() => setI(idx <= 0 ? max : idx - 1)}>
              <Icon name="chevron-left" size={20} />
            </button>
            <button type="button" aria-label="Next" onClick={() => setI(idx >= max ? 0 : idx + 1)}>
              <Icon name="chevron-right" size={20} />
            </button>
          </div>
        </div>

        <div className="testimonial-slider">
          <div className="testimonial-viewport">
            <div
              className="testimonial-track"
              style={{ transform: `translateX(calc(${idx} * ${sign} * (100% + ${gap}px) / ${perView}))` }}
            >
              {testimonials.map((t, k) => (
                <div
                  className="testimonial-slide"
                  key={k}
                  style={{ flex: `0 0 calc((100% - ${gap * (perView - 1)}px) / ${perView})` }}
                >
                  <div className="testimonial-item">
                    <div className="testimonial-body">
                      <div className="stars" role="img" aria-label="5 out of 5 stars">
                        {Array.from({ length: 5 }).map((_, s) => (
                          <Icon key={s} name="star" size={16} filled />
                        ))}
                      </div>
                      <p>{tr(t.text)}</p>
                    </div>
                    <div className="testimonial-author">
                      <div className={`author-initials c${(k % 4) + 1}`} aria-hidden="true">
                        {initials(tr(t.name))}
                      </div>
                      <div>
                        <h3>{tr(t.name)}</h3>
                        <p>{tr(t.role)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
