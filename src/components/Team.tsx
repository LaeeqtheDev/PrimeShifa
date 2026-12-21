import { useTr } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import { contact, founder } from '../data';
import { Button, Reveal, SplitText } from './ui';

function Avatar({ name, photo }: { name: string; photo: string }) {
  const [missing, setMissing] = useState(false);
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2);
  return missing ? (
    <div className="founder-initials" aria-label={name}>
      {initials}
    </div>
  ) : (
    <img src={photo} alt={name} loading="lazy" onError={() => setMissing(true)} />
  );
}

export default function Team() {
  const tr = useTr();
  return (
    <section className="therapist-team stack" id="founder">
      <div className="container founder-grid">
        <Reveal className="founder-card-wrap">
          <div className="founder-card">
            <div className="founder-photo">
              <Avatar name={founder.name} photo={founder.photo} />
            </div>
            <div className="founder-caption">
              <h3>{tr(founder.name)}</h3>
              <p>{tr(founder.role)}</p>
            </div>
          </div>
        </Reveal>

        <div className="founder-content">
          <div className="section-title">
            <h3 className="eyebrow">{tr('Meet The Founder')}</h3>
            <SplitText text="Care led by 13 years of healthcare experience" />
          </div>
          {founder.bio.map((p) => (
            <p key={p} className="founder-bio">
              {tr(p)}
            </p>
          ))}
          <ul className="founder-stats">
            {founder.stats.map((s) => (
              <li key={s.label}>
                <strong><CountUp value={s.value} /></strong>
                <span>{tr(s.label)}</span>
              </li>
            ))}
          </ul>
          <div className="founder-actions">
            <Button href="#appointment">Book Appointment</Button>
            <Button href={`https://wa.me/${contact.whatsapp}`} variant="highlighted">
              Message On WhatsApp
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CountUp({ value }: { value: string }) {
  const tr = useTr();
  const m = value.match(/^(\d+)(.*)$/);
  const target = m ? Number(m[1]) : 0;
  const [n, setN] = useState(m ? 0 : target);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!target || !ref.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(target);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [target]);
  return <span ref={ref}>{m ? `${n}${m[2]}` : tr(`${value} stat`)}</span>;
}
