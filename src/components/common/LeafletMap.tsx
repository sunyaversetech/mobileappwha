import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Linking, StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { MAP_BASE_URL, PLACE_ZOOM, leafletHtml, mapCommand, parseMapMessage, type LatLng, type LeafletMapProps } from '@/lib/leaflet';

/** The package's default type argument (undefined) makes its props `never` under strict TypeScript. */
type MapWebView = WebView<object>;

const same = (a: LatLng, b: LatLng) => Math.abs(a.lat - b.lat) < 1e-7 && Math.abs(a.lng - b.lng) < 1e-7;

/** A Leaflet map in a WebView (phones). See `src/lib/leaflet.ts`. */
export function LeafletMap({ center, zoom = PLACE_ZOOM, interactive = false, onMove, onReady, ref }: LeafletMapProps) {
  const view = useRef<MapWebView>(null);
  // The page is built once; later centres are sent to it.
  const [html] = useState(() => leafletHtml({ center, zoom, interactive }));
  const shown = useRef(center);
  const run = (js: string) => view.current?.injectJavaScript(`${js};true;`);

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
    view.current?.injectJavaScript(`${mapCommand.setView(center)};true;`);
  }, [center]);

  const onMessage = (e: WebViewMessageEvent) => {
    const m = parseMapMessage(e.nativeEvent.data);
    if (m?.type === 'ready') onReady?.();
    if (m?.type === 'move') {
      shown.current = { lat: m.lat, lng: m.lng };
      onMove?.(shown.current);
    }
  };

  return (
    <WebView<object>
      ref={view}
      source={{ html, baseUrl: MAP_BASE_URL }}
      originWhitelist={['*']}
      onMessage={onMessage}
      // Links on the map (the tile credit) open in the browser.
      onShouldStartLoadWithRequest={(r: ShouldStartLoadRequest) => {
        if (r.url.startsWith(MAP_BASE_URL) || r.url.startsWith('about:') || r.url.startsWith('data:')) return true;
        void Linking.openURL(r.url);
        return false;
      }}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      nestedScrollEnabled
      setSupportMultipleWindows={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      pointerEvents={interactive ? 'auto' : 'none'}
      style={styles.web}
      containerStyle={StyleSheet.absoluteFill}
    />
  );
}

const styles = StyleSheet.create({
  web: { backgroundColor: 'transparent' },
});
