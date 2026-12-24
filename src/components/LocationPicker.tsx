import { useEffect, useRef, useState } from 'react';
import type { Map as LMap, Marker, TileLayer } from 'leaflet';
import { useLang } from '../i18n';

const TEXT = {
  en: { loading: 'Loading map…', failed: 'Map could not load. You can still type the address.', retry: 'Try again' },
  ur: { loading: 'نقشہ لوڈ ہو رہا ہے…', failed: 'نقشہ لوڈ نہیں ہو سکا۔ آپ پھر بھی پتہ لکھ سکتے ہیں۔', retry: 'دوبارہ کوشش کریں' },
} as const;

const LAHORE: [number, number] = [31.5204, 74.3587];

/** Map pictures come from free public servers. If the first one is blocked or slow on a phone's network, the next one is tried. */
const TILE_SOURCES = [
  { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '© OpenStreetMap', subdomains: 'abc' },
  { url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', attribution: '© OpenStreetMap © CARTO', subdomains: 'abcd' },
  { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', attribution: 'Tiles © Esri', subdomains: 'abc' },
] as const;
const SOURCE_PATIENCE_MS = 6000;

type Props = {
  lat?: number;
  lng?: number;
  /** typed address; used to place the pin when no pin has been chosen yet */
  query: string;
  hint: string;
  /** changes every time "use my location" is pressed, so the pin always flies to the new fix */
  nonce?: number;
  onPick: (lat: number, lng: number, addressText?: string) => void;
};

async function reverse(lat: number, lng: number): Promise<string> {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`);
    const d = (await r.json()) as { display_name?: string };
    return (d.display_name ?? '').split(',').slice(0, 5).join(',').trim();
  } catch {
    return '';
  }
}

/** Uber-style picker: drag the pin or tap the map. OpenStreetMap tiles, no API key. */
export default function LocationPicker({ lat, lng, query, hint, nonce, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const pin = useRef<Marker | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const text = TEXT[useLang().lang];
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // build the map once, only when it scrolls near the screen
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let dead = false;
    const cleanups: (() => void)[] = [];
    const start = async () => {
      try {
        const load = () => Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
        // a flaky mobile connection can drop the script download: try once more before giving up
        const [L] = await load().catch(() => new Promise<Awaited<ReturnType<typeof load>>>((res, rej) => window.setTimeout(() => load().then(res, rej), 1500)));
        if (dead || !box.current) return;
        const m = L.map(box.current, { zoomControl: true, attributionControl: true }).setView(lat != null && lng != null ? [lat, lng] : LAHORE, lat != null ? 17 : 12);
        // show the first map server's pictures; if none arrive, move on to the next server
        let layer: TileLayer | null = null;
        let sourceTimer = 0;
        let loaded = false;
        const useSource = (i: number) => {
          window.clearTimeout(sourceTimer);
          if (layer) m.removeLayer(layer);
          if (i >= TILE_SOURCES.length) {
            if (!dead && !loaded) setFailed(true);
            return;
          }
          const src = TILE_SOURCES[i];
          let errors = 0;
          const next = () => {
            if (!loaded && !dead) useSource(i + 1);
          };
          layer = L.tileLayer(src.url, { maxZoom: 19, attribution: src.attribution, subdomains: src.subdomains }).addTo(m);
          layer.on('tileload', () => {
            loaded = true;
            window.clearTimeout(sourceTimer);
            if (!dead) {
              setReady(true);
              setFailed(false);
            }
          });
          layer.on('tileerror', () => {
            errors += 1;
            if (!loaded && errors >= 3) next();
          });
          sourceTimer = window.setTimeout(next, SOURCE_PATIENCE_MS);
        };
        useSource(0);
        cleanups.push(() => window.clearTimeout(sourceTimer));
        const icon = L.divIcon({ className: 'ps-pin', html: '<span></span>', iconSize: [34, 44], iconAnchor: [17, 42] });
        const mk = L.marker(lat != null && lng != null ? [lat, lng] : LAHORE, { draggable: true, icon, keyboard: true, opacity: lat != null ? 1 : 0.55 }).addTo(m);
        mk.getElement()?.setAttribute('aria-label', hint);
        const moved = async (la: number, ln: number) => {
          mk.setOpacity(1);
          pick.current(la, ln);
          const text = await reverse(la, ln);
          if (text) pick.current(la, ln, text);
        };
        mk.on('dragend', () => {
          const p = mk.getLatLng();
          void moved(p.lat, p.lng);
        });
        m.on('click', (e) => {
          mk.setLatLng(e.latlng);
          void moved(e.latlng.lat, e.latlng.lng);
        });
        map.current = m;
        pin.current = mk;
        window.setTimeout(() => m.invalidateSize(), 200);
      } catch {
        if (!dead) setFailed(true);
      }
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          void start();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => {
      dead = true;
      cleanups.forEach((c) => c());
      io.disconnect();
      map.current?.remove();
      map.current = null;
      pin.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // pin moved from outside (use my location)
  useEffect(() => {
    if (lat == null || lng == null || !map.current || !pin.current) return;
    pin.current.setLatLng([lat, lng]).setOpacity(1);
    map.current.setView([lat, lng], 17, { animate: true });
  }, [lat, lng, nonce]);

  // typed address -> place pin (only while the patient has not chosen a pin)
  useEffect(() => {
    if (lat != null || query.trim().length < 8) return;
    const id = window.setTimeout(async () => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=pk&q=${encodeURIComponent(query + ', Lahore')}`);
        const d = (await r.json()) as { lat: string; lon: string }[];
        if (d[0] && map.current && pin.current) {
          const la = Number(d[0].lat);
          const ln = Number(d[0].lon);
          pin.current.setLatLng([la, ln]).setOpacity(1);
          map.current.setView([la, ln], 17);
          pick.current(la, ln);
        }
      } catch {
        /* ignore: patient can still drag the pin */
      }
    }, 1300);
    return () => window.clearTimeout(id);
  }, [query, lat]);

  return (
    <div className="picker">
      <div className="picker-map" ref={box} aria-label={hint} />
      {!ready && !failed && (
        <div className="picker-loader" role="status" aria-live="polite">
          <span className="picker-spin" />
          <span>{text.loading}</span>
        </div>
      )}
      {failed && (
        <div className="picker-loader">
          <span>{text.failed}</span>
          <button
            type="button"
            className="picker-retry"
            onClick={() => {
              setFailed(false);
              setReady(false);
              setAttempt((n) => n + 1);
            }}
          >
            {text.retry}
          </button>
        </div>
      )}
      <small className="form-hint">{hint}</small>
    </div>
  );
}
