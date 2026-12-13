/**
 * Vector artwork from the WHA design, used as a fallback where a photo is missing.
 * Rendered with react-native-svg's SvgXml through <AppImage>.
 */
export const illustrations = {
  galleryLakeDusk: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3F7A"/><stop offset="0.55" stop-color="#C77DA8"/><stop offset="1" stop-color="#F6B78A"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D99AB8"/><stop offset="1" stop-color="#3A4E86"/></linearGradient></defs><rect width="400" height="250" fill="url(#d)"/><path d="M0 230c60-60 120-90 190-70s130 10 210-20v100H0z" fill="#1E2A4A"/><rect x="262" y="70" width="8" height="140" fill="#1E2A4A"/><rect x="252" y="110" width="28" height="22" rx="4" fill="#1E2A4A"/><path d="M266 40v30" stroke="#1E2A4A" stroke-width="4"/><rect y="245" width="400" height="155" fill="url(#w)"/><g stroke="#F6D2B8" stroke-width="3" opacity="0.7" stroke-linecap="round"><path d="M240 270h52M232 300h70M250 330h40"/></g></svg>`,
} as const;

export type IllustrationName = keyof typeof illustrations;
