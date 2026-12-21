import { useEffect, useState } from 'react';
import About from './components/About';
import Booking from './components/Booking';
import WhatsAppButton from './components/WhatsAppButton';

const SHOW_WA_FLOAT = true;
import { LogoMark } from './components/ui';
import { Blog, Footer } from './components/BlogFooter';
import Hero from './components/Hero';
import Pricing from './components/Pricing';
import Services from './components/Services';
import Team from './components/Team';
import Testimonials from './components/Testimonials';
import Faq from './components/Faq';
import { Privacy, Terms } from './components/Legal';
import CaseStudy from './components/CaseStudy';
import Admin from './components/Admin';
import { convexClient } from './lib/convex';
import { setPageMeta } from './lib/seo';
import { syncChatWidget } from './lib/chat';
import { brand, posts } from './data';
import { upgradeLegacyHash, useLinkInterceptor, usePath } from './lib/nav';
import CancelBooking from './components/CancelBooking';
import { HowItWorks, Quality, WhyChoose } from './components/Treatment';

function Preloader() {
  const [hidden, setHidden] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const hide = () => setHidden(true);
    const t = window.setTimeout(hide, 250);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!hidden) return;
    const t = window.setTimeout(() => setGone(true), 350);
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

upgradeLegacyHash();

const HOME_DESCRIPTION =
  '24/7 home nursing in Lahore: elder care, post-surgery care, wound dressing, patient and mother & baby care. Founded by Riaz Ahmed, 13 years in healthcare. Book today.';
const HOME_TITLE = 'Home Nursing Service in Lahore | Prime Shifa Home Care';

export default function App() {
  const { path, hash } = usePath();
  useLinkInterceptor();

  useEffect(() => {
    if (path === '/') {
      setPageMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, path });
    } else if (path === '/privacy') {
      setPageMeta({ description: 'How Prime Shifa Home Care collects and protects your booking details.', path });
    } else if (path === '/terms') {
      setPageMeta({ description: 'Terms for booking home nursing visits with Prime Shifa Home Care in Lahore.', path });
    } else if (path.startsWith('/case-studies/')) {
      const post = posts.find((p) => p.slug === path.slice('/case-studies/'.length));
      if (post) setPageMeta({ title: `${post.title} | ${brand}`, description: post.summary, path });
      else setPageMeta({ description: 'Case study not found.', path, noindex: true });
    } else {
      setPageMeta({ description: 'Prime Shifa Home Care', path, noindex: true }); // /admin, /cancel and anything unknown
    }
  }, [path]);

  // chat assistant on public pages only, never on /admin
  useEffect(() => {
    syncChatWidget(path);
  }, [path]);

  // jump to a section such as /#appointment after switching back to the home page
  useEffect(() => {
    if (path !== '/' || !hash) return;
    const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 150);
    return () => window.clearTimeout(t);
  }, [path, hash]);

  if (path.startsWith('/case-studies/')) return <CaseStudy slug={path.slice('/case-studies/'.length)} />;
  if (path === '/admin') return convexClient ? <Admin /> : <main style={{ padding: 40 }}><h1>Bookings page unavailable</h1><p>Set VITE_CONVEX_URL to use the bookings page.</p></main>;
  if (path === '/cancel') return convexClient ? <CancelBooking /> : <main style={{ padding: 40 }}><h1>Online cancelling is not available</h1><p>Please message us on WhatsApp.</p></main>;
  if (path === '/privacy') return <Privacy />;
  if (path === '/terms') return <Terms />;
  return (
    <>
      <Preloader />
      <main>
      <Hero />
      <About />
      <Services />
      <WhyChoose />
      <Quality />
      <HowItWorks />
      <Pricing />
      <Team />
      <Booking />
      <Testimonials />
      <Faq />
      <Blog />
      {SHOW_WA_FLOAT && <WhatsAppButton />}
      </main>
      <Footer />
    </>
  );
}
