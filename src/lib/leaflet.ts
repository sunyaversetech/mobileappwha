import { API_URL } from '@/api/config';
import { palette } from '@/theme';

/**
 * Leaflet maps, drawn in a web view (WebView on phones, an iframe on web).
 * Leaflet and the map tiles load from the internet; while they do, or when
 * they can't, the map shows the design's drawn map underneath.
 */

export type LatLng = { lat: number; lng: number };

/** Commands for a live map (the Choose location zoom buttons). */
export type MapHandle = { zoomIn: () => void; zoomOut: () => void; setView: (c: LatLng, zoom?: number) => void };

export type LeafletMapProps = {
  center: LatLng;
  zoom?: number;
  /** Drag and pinch the map (otherwise it's a still picture). */
  interactive?: boolean;
  /** The map centre after the person drags it. */
  onMove?: (c: LatLng) => void;
  /** Tiles have loaded. */
  onReady?: () => void;
  ref?: React.Ref<MapHandle>;
};

/** Messages from the page. */
export type MapMessage = { type: 'ready' } | { type: 'error' } | { type: 'move'; lat: number; lng: number; zoom: number };

/** Street zoom for one place; city zoom for an area. */
export const PLACE_ZOOM = 15;
export const AREA_ZOOM = 12;

const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist';
const LEAFLET_JS_SRI = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
const LEAFLET_CSS_SRI = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';

/**
 * Tile server: OpenStreetMap's by default. Its policy is for light use with
 * attribution; set `EXPO_PUBLIC_MAP_TILES` (a `{z}/{x}/{y}` URL) to a hosted
 * tile service before release.
 */
const TILES = process.env.EXPO_PUBLIC_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = process.env.EXPO_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** Page address the map loads under, so tile servers see a referrer. */
export const MAP_BASE_URL = API_URL || 'https://localhost';

export const parseMapMessage = (raw: unknown): MapMessage | null => {
  if (typeof raw !== 'string') return null;
  try {
    const m = JSON.parse(raw) as MapMessage;
    return m && typeof m.type === 'string' ? m : null;
  } catch {
    return null;
  }
};

/** Calls a command on the page's `wha` object. */
export const mapCommand = {
  zoomIn: 'wha.zoomIn()',
  zoomOut: 'wha.zoomOut()',
  setView: (c: LatLng, zoom?: number) => `wha.setView(${Number(c.lat)},${Number(c.lng)},${zoom == null ? 'null' : Number(zoom)})`,
};

/** The page: a full-size Leaflet map that reports when it's ready and where it was moved to. */
export function leafletHtml(o: { center: LatLng; zoom: number; interactive: boolean }) {
  const opts = JSON.stringify({ ...o, tiles: TILES, attribution: ATTRIBUTION });
  return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${LEAFLET}/leaflet.css" integrity="${LEAFLET_CSS_SRI}" crossorigin="">
<style>
html,body,#map{margin:0;padding:0;width:100%;height:100%;background:${palette.mapLand}}
.leaflet-control-attribution{font:10px/1.4 -apple-system,Roboto,sans-serif}
</style>
</head><body><div id="map"></div>
<script src="${LEAFLET}/leaflet.js" integrity="${LEAFLET_JS_SRI}" crossorigin=""></script>
<script>
(function () {
  var o = ${opts};
  function send(m) {
    var s = JSON.stringify(m);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.parent !== window) window.parent.postMessage(s, '*');
  }
  if (!window.L) { send({ type: 'error' }); return; }
  var live = o.interactive;
  var map = L.map('map', {
    zoomControl: false, dragging: live, touchZoom: live, scrollWheelZoom: live,
    doubleClickZoom: live, boxZoom: false, keyboard: false, tap: false
  }).setView([o.center.lat, o.center.lng], o.zoom);
  map.attributionControl.setPrefix(false);
  var ready = false;
  L.tileLayer(o.tiles, { maxZoom: 19, attribution: o.attribution })
    .on('load', function () { if (!ready) { ready = true; send({ type: 'ready' }); } })
    .on('tileerror', function () { if (!ready) send({ type: 'error' }); })
    .addTo(map);
  // Dragging moves the point; zooming and moves the app asks for don't.
  var dragged = false;
  map.on('dragstart', function () { dragged = true; });
  map.on('moveend', function () {
    if (!dragged) return;
    dragged = false;
    var c = map.getCenter();
    send({ type: 'move', lat: c.lat, lng: c.lng, zoom: map.getZoom() });
  });
  window.wha = {
    zoomIn: function () { map.zoomIn(); },
    zoomOut: function () { map.zoomOut(); },
    setView: function (lat, lng, z) { map.setView([lat, lng], z == null ? map.getZoom() : z); }
  };
})();
</script>
</body></html>`;
}
