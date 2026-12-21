/** PWA + web push helpers for the admin page. */
const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

export type PushState = 'checking' | 'nokey' | 'unsupported' | 'denied' | 'off' | 'on';

/** Makes the admin page installable (manifest only on /admin, so the public site is not) and registers the worker. */
export function setupPwa() {
  const add = (tag: string, attrs: Record<string, string>) => {
    if (document.head.querySelector(`${tag}[data-pwa="${attrs.rel ?? attrs.name}"]`)) return;
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    el.setAttribute('data-pwa', attrs.rel ?? attrs.name);
    document.head.appendChild(el);
  };
  add('link', { rel: 'manifest', href: '/admin.webmanifest' });
  add('link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'PS Bookings' });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!VAPID;

export async function pushState(): Promise<PushState> {
  if (!VAPID) return 'nokey';
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  const reg = await navigator.serviceWorker.ready;
  return (await reg.pushManager.getSubscription()) ? 'on' : 'off';
}

function keyBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Subscribes this device. With ask=false it only returns an existing subscription. */
export async function enablePush(ask: boolean) {
  if (!supported()) throw new Error('Notifications need VITE_VAPID_PUBLIC_KEY and a supported browser.');
  if (Notification.permission !== 'granted') {
    if (!ask) return null;
    if ((await Notification.requestPermission()) !== 'granted') return null;
  }
  const reg = await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID!) }));
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  return { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth };
}
