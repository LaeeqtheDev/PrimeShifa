import { useState } from 'react';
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
  return (
    <section className="therapist-team stack" id="founder">
      <div className="container founder-grid">
        <Reveal className="founder-card-wrap">
          <div className="founder-card">
            <div className="founder-photo">
              <Avatar name={founder.name} photo={founder.photo} />
            </div>
            <div className="founder-caption">
              <h3>{founder.name}</h3>
              <p>{founder.role}</p>
            </div>
          </div>
        </Reveal>

        <div className="founder-content">
          <div className="section-title">
            <h3 className="eyebrow">Meet The Founder</h3>
            <SplitText text="Care led by 13 years of healthcare experience" />
          </div>
          {founder.bio.map((p) => (
            <p key={p} className="founder-bio">
              {p}
            </p>
          ))}
          <ul className="founder-stats">
            {founder.stats.map((s) => (
              <li key={s.label}>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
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
