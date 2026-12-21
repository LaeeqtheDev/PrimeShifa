import { useEffect, useRef, useState } from 'react';
import type { Map as LMap, Marker } from 'leaflet';

const LAHORE: [number, number] = [31.5204, 74.3587];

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
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // build the map once, only when it scrolls near the screen
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let dead = false;
    const start = async () => {
      try {
        const [L] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
        if (dead || !box.current) return;
        const m = L.map(box.current, { zoomControl: true, attributionControl: true }).setView(lat != null && lng != null ? [lat, lng] : LAHORE, lat != null ? 17 : 12);
        const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
        let loaded = false;
        tiles.on('tileload', () => {
          loaded = true;
          if (!dead) {
            setReady(true);
            setFailed(false);
          }
        });
        tiles.on('tileerror', () => {
          if (!dead && !loaded) setFailed(true);
        });
        const icon = L.divIcon({ className: 'ps-pin', html: '<span></span>', iconSize: [34, 44], iconAnchor: [17, 42] });
        const mk = L.marker(lat != null && lng != null ? [lat, lng] : LAHORE, { draggable: true, icon, opacity: lat != null ? 1 : 0.55 }).addTo(m);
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
        window.setTimeout(() => !dead && setReady(true), 6000);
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
      io.disconnect();
      map.current?.remove();
      map.current = null;
      pin.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
          <span>Loading map…</span>
        </div>
      )}
      {failed && <div className="picker-loader">Map could not load. You can still type the address.</div>}
      <small className="form-hint">{hint}</small>
    </div>
  );
}
