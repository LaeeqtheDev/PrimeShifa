import { useEffect, useState } from 'react';
import { benefits, heroText } from '../data';
import { Header, TopBar } from './Header';
import { Button, SplitText } from './ui';

const slides = ['/images/hero-bg.jpg', '/images/hero-bg-2.jpg'];

export default function Hero() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setActive((a) => (a + 1) % slides.length), 6000);
    return () => window.clearInterval(t);
  }, []);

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
              <SplitText as="h1" text={heroText.title} immediate />
              <p>{heroText.text}</p>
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
                <h3>{b.title}</h3>
                <p>{b.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
