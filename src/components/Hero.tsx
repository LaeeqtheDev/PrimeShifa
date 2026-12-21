import { useTr } from '../i18n';
import { useEffect, useState } from 'react';
import { benefits, heroSlidesText } from '../data';
import { Header, TopBar } from './Header';
import { Button, SplitText } from './ui';

const slides = ['/images/hero-bg.webp', '/images/hero-bg-2.webp'];

export default function Hero() {
  const tr = useTr();
  const [active, setActive] = useState(0);
  // people who ask their device for less motion get a still slideshow they can start themselves
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % slides.length), 6000);
    return () => window.clearInterval(t);
  }, [paused]);

  return (
    <>
      <TopBar />
      <section className="hero-wrap" id="top">
        <Header />
        <div className="hero">
          {slides.map((src, i) => (
            <div
              key={src}
              className={`hero-slide ${i === active ? 'active' : ''}`}
              style={{ backgroundImage: `url(${src})` }}
              aria-hidden="true"
            />
          ))}
          <div className="container">
            <div className="hero-content" key={active}>
              <SplitText as="h1" text={heroSlidesText[active].title} immediate />
              <p>{tr(heroSlidesText[active].text)}</p>
              <div className="hero-buttons">
                <Button href="#services">Explore Services</Button>
                <Button variant="highlighted" href="#appointment">
                  Book Appointment
                </Button>
              </div>
            </div>
          </div>
          <div className="hero-pagination" role="group" aria-label="Hero slides">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className={i === active ? 'active' : ''}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === active}
                onClick={() => setActive(i)}
              />
            ))}
            <button
              type="button"
              className={`hero-pause ${paused ? 'is-paused' : ''}`}
              aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
              onClick={() => setPaused((p) => !p)}
            />
          </div>
        </div>
      </section>

      <section className="our-benefits">
        <div className="container benefits-grid">
          {benefits.map((b, i) => (
            <div className="benefits-item" key={b.title}>
              <div className="icon-box">
                <img src={`/images/icon-benefits-${i + 1}.svg`} alt="" width={44} height={44} />
              </div>
              <div className="benefits-body">
                <h2>{tr(b.title)}</h2>
                <p>{tr(b.text)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
