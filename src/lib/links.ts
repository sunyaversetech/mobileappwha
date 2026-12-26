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

/** Opens the mail app with a prepared message. */
export function mailTo(email: string, subject: string, body = '') {
  return Linking.openURL(`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
}

/** Opens a web page (external ticket sellers, booking links). */
export function openUrl(url: string) {
  return Linking.openURL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
}

/** WHA's website, for pages the app links to rather than shows. */
export const SITE_URL = 'https://whaustralia.com';

export const LEGAL_URLS = {
  terms: `${SITE_URL}/terms-and-conditions`,
  privacy: `${SITE_URL}/privacy-policy`,
} as const;
