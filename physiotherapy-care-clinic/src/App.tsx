import { useEffect, useState } from 'react';
import About from './components/About';
import Booking from './components/Booking';
import WhatsAppButton from './components/WhatsAppButton';
import { LogoMark } from './components/ui';
import { Blog, Footer } from './components/BlogFooter';
import Hero from './components/Hero';
import Pricing from './components/Pricing';
import Services from './components/Services';
import Team from './components/Team';
import Testimonials from './components/Testimonials';
import { Privacy, Terms } from './components/Legal';
import { HowItWorks, Quality, Rehab } from './components/Treatment';

function Preloader() {
  const [hidden, setHidden] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const hide = () => setHidden(true);
    const t = window.setTimeout(hide, 900);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!hidden) return;
    const t = window.setTimeout(() => setGone(true), 600);
    return () => window.clearTimeout(t);
  }, [hidden]);

  if (gone) return null;
  return (
    <div className={`preloader ${hidden ? 'is-hidden' : ''}`} aria-hidden="true">
      <div className="loading-container">
        <div className="loading" />
        <div id="loading-icon">
          <LogoMark />
        </div>
      </div>
    </div>
  );
}

function useRoute() {
  const [route, setRoute] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export default function App() {
  const route = useRoute();
  useEffect(() => {
    if (route !== '#/privacy' && route !== '#/terms') document.title = 'Prime Shifa Home Care Nursing Service | Lahore';
  }, [route]);
  if (route === '#/privacy') return <Privacy />;
  if (route === '#/terms') return <Terms />;
  return (
    <>
      <Preloader />
      <Hero />
      <About />
      <Services />
      <Rehab />
      <Quality />
      <HowItWorks />
      <Pricing />
      <Team />
      <Booking />
      <Testimonials />
      <Blog />
      <Footer />
      <WhatsAppButton />
    </>
  );
}
