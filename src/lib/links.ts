import { Linking, Platform } from 'react-native';

/** Open an address in Apple Maps, Google Maps or the platform default. */
export function openMaps(address: string, app?: 'apple' | 'google') {
  const q = encodeURIComponent(address);
  const url =
    app === 'google'
      ? `https://www.google.com/maps/search/?api=1&query=${q}`
      : app === 'apple' || Platform.OS === 'ios'
        ? `http://maps.apple.com/?q=${q}`
        : `geo:0,0?q=${q}`;
  return Linking.openURL(url);
}
