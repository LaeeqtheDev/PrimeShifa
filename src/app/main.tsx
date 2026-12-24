/** The interactive screens: booking, joining, cancelling, staff documents and the owner's admin. */
import { Component, StrictMode, Suspense, lazy, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConvexProvider } from 'convex/react';
import '@fontsource/marcellus/latin-400.css';
import '@fontsource-variable/sora';
import '../site/site.css';
import './app.css';
import { LangProvider } from '../i18n';
import { convexClient } from '../lib/convex';
import { business } from '../site/facts';

const screens: Record<string, () => Promise<{ default: ComponentType }>> = {
  book: () => import('../components/Booking'),
  join: () => import('../components/JoinForm'),
  cancel: () => import('../components/CancelBooking'),
  staff: () => import('../components/StaffPortal'),
  admin: () => import('../components/Admin'),
};

const box = document.getElementById('app')!;
const name = box.dataset.app === 'auto' ? window.location.pathname.split('/')[1] : box.dataset.app!;
const Screen = lazy(screens[name] ?? screens.cancel);
const wait = <div className="wait" aria-hidden="true"><i /><i /><i /><i /></div>;

/** Something on the page failed: say so and give the number, never a blank screen. */
class Safety extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="screen__body"><h1>This page could not load</h1><p>Check your internet and open it again, or message us on WhatsApp: <a className="link" href={`https://wa.me/${business.whatsapp}`}>{business.phone.show}</a></p><p lang="ur" dir="rtl">یہ صفحہ نہیں کھل سکا۔ انٹرنیٹ دیکھ کر دوبارہ کھولیں یا واٹس ایپ کریں۔</p></div>
    );
  }
}

// booking has its own WhatsApp fallback; every other screen needs the database
const offline = (
  <main className="screen__body"><h1>This page is not connected yet</h1><p>Please message us on WhatsApp: <a className="link" href={`https://wa.me/${business.whatsapp}`}>{business.phone.show}</a></p></main>
);
const screen = !convexClient && name !== 'book' ? offline : <Safety><Suspense fallback={wait}><Screen /></Suspense></Safety>;

createRoot(box).render(
  <StrictMode>
    <LangProvider>{convexClient ? <ConvexProvider client={convexClient}>{screen}</ConvexProvider> : screen}</LangProvider>
  </StrictMode>,
);
