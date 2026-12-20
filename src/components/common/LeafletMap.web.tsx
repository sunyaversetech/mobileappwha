import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { PLACE_ZOOM, leafletHtml, mapCommand, parseMapMessage, type LatLng, type LeafletMapProps } from '@/lib/leaflet';

const same = (a: LatLng, b: LatLng) => Math.abs(a.lat - b.lat) < 1e-7 && Math.abs(a.lng - b.lng) < 1e-7;

/** A Leaflet map in an iframe (web build). See `src/lib/leaflet.ts`. */
export function LeafletMap({ center, zoom = PLACE_ZOOM, interactive = false, onMove, onReady, ref }: LeafletMapProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [html] = useState(() => leafletHtml({ center, zoom, interactive }));
  const shown = useRef(center);
  // The iframe's page shares this origin (srcdoc), so its commands can be called directly.
  const run = (js: string) => {
    const w = frame.current?.contentWindow as (Window & { eval: (s: string) => unknown }) | null | undefined;
    try {
      w?.eval(js);
    } catch {
      // The map hasn't loaded yet.
    }
  };

  useImperativeHandle(ref, () => ({
    zoomIn: () => run(mapCommand.zoomIn),
    zoomOut: () => run(mapCommand.zoomOut),
    setView: (c, z) => {
      shown.current = c;
      run(mapCommand.setView(c, z));
    },
  }));

  useEffect(() => {
    if (same(shown.current, center)) return;
    shown.current = center;
    run(mapCommand.setView(center));
  }, [center]);

  const handlers = useRef({ onMove, onReady });
  useEffect(() => {
    handlers.current = { onMove, onReady };
  });
  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const m = parseMapMessage(e.data);
      if (m?.type === 'ready') handlers.current.onReady?.();
      if (m?.type === 'move') {
        shown.current = { lat: m.lat, lng: m.lng };
        handlers.current.onMove?.(shown.current);
      }
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);

  return (
    <iframe
      ref={frame}
      srcDoc={html}
      title="Map"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, pointerEvents: interactive ? 'auto' : 'none' }}
    />
  );
}
