/**
 * Icon registry — the exact 24×24 artwork from the WHA design.
 *
 * Each entry is SVG child markup. Stroke icons inherit stroke colour/width from
 * the <Icon> component; `filled` icons are painted with the colour instead.
 * `currentColor` inside markup is replaced with the icon colour.
 * `multicolor` icons keep their own colours.
 */
export type IconDef = { markup: string; filled?: boolean; multicolor?: boolean };

const p = (d: string): IconDef => ({ markup: `<path d="${d}"/>` });
const fillP = (d: string): IconDef => ({ markup: `<path d="${d}"/>`, filled: true });

export const icons = {
  // Navigation & actions
  close: p('M6 6l12 12M18 6L6 18'),
  chevronRight: p('M9 6l6 6-6 6'),
  chevronLeft: p('M15 18l-6-6 6-6'),
  back: p('M15 6l-6 6 6 6'),
  chevronDown: p('M6 9l6 6 6-6'),
  chevronUp: p('M6 15l6-6 6 6'),
  arrowRight: p('M4 12h14M13 6l6 6-6 6'),
  arrowDown: p('M12 5v14M5 12l7 7 7-7'),
  arrowUp: p('M12 19V5M5 12l7-7 7 7'),
  arrowUpRight: p('M7 17L17 7M9 7h8v8'),
  external: p('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'),
  plus: p('M12 5v14M5 12h14'),
  minus: p('M5 12h14'),
  check: p('M5 12.5l4.5 4.5L19 7.5'),
  tick: p('M5 12l5 5 9-10'),
  more: p('M5 12h.01M12 12h.01M19 12h.01'),
  moreVertical: { markup: '<circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/>', filled: true },
  search: { markup: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>' },
  searchAlt: p('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3'),
  sliders: { markup: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>' },
  share: p('M12 3v12M7 8l5-5 5 5M5 14v6h14v-6'),
  copy: { markup: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>' },
  download: p('M12 4v11M7 10l5 5 5-5M5 20h14'),
  refresh: p('M3 12a9 9 0 1 0 3-6.7M3 4v5h5'),
  history: { markup: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>' },
  reschedule: p('M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5'),
  switchAccount: p('M7 7h11l-3-3M17 17H6l3 3'),
  expand: p('M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'),
  shrink: p('M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7'),
  move: p('M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20'),
  logout: p('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9'),
  trash: p('M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'),
  pause: { markup: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>' },

  // Tab bar
  compass: p('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM16 8l-2 6-6 2 2-6 6-2z'),
  calendarCheck: p('M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M9 15l2 2 4-4'),
  user: p('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6'),
  home: p('M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'),
  list: p('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'),
  qr: p('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2M20 14v2M14 18v2h2M18 18h2v2'),

  // Objects
  calendar: p('M4 5h16v15H4zM4 10h16M9 3v4M15 3v4'),
  clock: p('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'),
  clockAlt: p('M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'),
  clockCircle: { markup: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
  timer: { markup: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>' },
  ticket: p('M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM13 6v12'),
  tag: p('M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01'),
  document: p('M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6'),
  heart: p('M12 20s-7-4.4-9-8.6C1.6 8.4 3.6 5 7 5c2 0 3.3 1 5 3 1.7-2 3-3 5-3 3.4 0 5.4 3.4 4 6.4-2 4.2-9 8.6-9 8.6z'),
  star: p('M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z'),
  starFilled: fillP('M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z'),
  starOutline: p('M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z'),
  points: p('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5l1.3 2.7 3 .4-2.2 2.1.5 3L12 14.3l-2.6 1.4.5-3-2.2-2.1 3-.4z'),
  gift: p('M20 12v8H4v-8M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z'),
  bell: p('M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0'),
  settings: p('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'),
  users: p('M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3 2.9-5.5 6.5-5.5s6.5 2.5 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.8.8 3 2.4 3 5.2'),
  building: p('M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6'),
  creditCard: p('M3 6h18v12H3zM3 10h18M7 15h3'),
  card: p('M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18'),
  idCard: p('M3 6h18v12H3zM8 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 17c.5-1.7 1.6-2.5 3-2.5s2.5.8 3 2.5M14 10h4M14 14h3'),
  camera: p('M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z'),
  cameraAlt: p('M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'),
  torch: p('M9 2h6v5l-2 3v12h-2V10L9 7z'),
  globe: p('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z'),
  flag: p('M5 21V4h11l-1 4 4 4H5'),
  checkSquare: p('M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9'),
  lines: p('M4 6h16M4 12h16M4 18h10'),

  // Communication
  mail: p('M3 6h18v12H3zM3 7l9 6 9-6'),
  mailAlt: p('M3 5h18v14H3zM3 7l9 6 9-6'),
  mailRounded: { markup: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>' },
  phone: p('M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2'),
  message: p('M4 5h16v11H8l-4 4z'),
  chat: p('M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.2A8 8 0 1 1 21 12z'),
  mic: p('M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3'),
  micAlt: { markup: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>' },
  help: p('M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01'),
  info: p('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v5M12 16h.01'),
  alert: { markup: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01"/>' },
  thumbsUp: p('M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7'),
  thumbsDown: p('M17 13V4h3v9zM17 13l-4 8a2 2 0 0 1-2-2v-4H5a2 2 0 0 1-2-2.3l1.2-7A2 2 0 0 1 6.2 4H17'),

  // Place
  pin: p('M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z'),
  mapPin: p('M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'),
  location: { markup: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>' },
  locationAlt: p('M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'),
  directions: p('M3 11l18-8-8 18-2-8z'),
  crosshair: { markup: '<path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>' },

  // Security
  lock: p('M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4'),
  lockRounded: { markup: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>' },
  shield: p('M12 2l7 4v6c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z'),
  shieldCheck: { markup: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>' },

  // AI
  sparkle: fillP('M12 2l1.8 5.6L19.5 9.5l-5.7 1.9L12 17l-1.8-5.6L4.5 9.5l5.7-1.9zM19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z'),
  sparkles: p('M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8zM5 3l.6 1.4L7 5l-1.4.6L5 7l-.6-1.4L3 5l1.4-.6z'),

  // Categories
  eye: p('M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'),
  cash: p('M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4'),
  smile: p('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.5s1.2 1.8 3.5 1.8 3.5-1.8 3.5-1.8M9 9.5h.01M15 9.5h.01'),
  book: p('M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z'),
  megaphone: p('M3 11l15-6v14L3 13zM7 12v6a2 2 0 0 0 4 0v-4'),
  chart: p('M3 3v18h18M7 15l4-4 3 3 6-6'),
  profileCard: p('M3 5h18v14H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 19c1-2 3.3-3 6-3s5 1 6 3'),
  scissors: p('M6 6l12 12M6 18L18 6M8 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM8 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0z'),
  flame: p('M12 2c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8zM6 22h12'),
  music: p('M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'),
  musicAlt: p('M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'),
  palette: p('M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.9 1-1.7-.6-1-.2-2.3 1-2.3H17a4 4 0 0 0 4-4c0-5-4-10-9-10zM7.5 11h.01M10 7h.01M15 7h.01'),
  party: p('M4 20l4-12 12 4zM8 8l2-5M14 3l1 3M19 7l2-1'),
  food: p('M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2.5-3 6h3v12'),
  utensils: p('M4 3v8a3 3 0 0 0 6 0V3M7 3v18M17 3c-2 0-3 2-3 6s1 5 3 5v7'),
  moon: p('M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z'),
  community: p('M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M17 11a3 3 0 1 0 0-6M21 20c0-2.6-1.6-4.2-4-4.8'),
  kids: p('M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M17 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 20c0-2 1-3.3 2-3.3s4 .8 4 3.3'),
  family: p('M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-5 6-5s6 1.7 6 5'),
  activity: p('M3 12h4l3-7 4 14 3-7h4'),
  ball: p('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.5 5.5c3 3 3 10 0 13M18.5 5.5c-3 3-3 10 0 13'),
  heartFamily: p('M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z'),
  drop: p('M12 3c3 4 5 6.5 5 10a5 5 0 0 1-10 0c0-3.5 2-6 5-10z'),
  graduation: p('M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5'),
  temple: p('M12 3v4M8 7h8l-1 4H9zM6 21v-6l6-4 6 4v6zM10 21v-4h4v4'),
  cleaning: p('M3 11l9-7 9 7v9H3zM9 20v-6h6v6'),
  wrench: p('M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z'),
  culture: p('M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10l10-6 10 6z'),
  outdoors: p('M12 3v2M5.6 5.6l1.4 1.4M3 12h2M19 12h2M17 7l1.4-1.4M8 12a4 4 0 0 1 8 0M2 18h20M6 21h12'),

  // Brand / multicolour
  apple: fillP('M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8c1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-1-2.4-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z'),
  google: {
    multicolor: true,
    markup:
      '<path fill="#4285F4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.6a4.8 4.8 0 0 1-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.6z"/><path fill="#34A853" d="M12 22c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.2 13.6a6 6 0 0 1 0-3.8V7.1H2.7a10 10 0 0 0 0 9z"/><path fill="#EA4335" d="M12 6c1.5 0 2.9.5 4 1.5l3-3A10 10 0 0 0 2.7 7.1l3.5 2.7C7 7.8 9.3 6 12 6z"/>',
  },
  verified: {
    multicolor: true,
    markup:
      '<path fill="#3771DB" d="M12 2l2.4 2.1 3.2-.4.9 3.1 2.8 1.6-1.1 3 1.1 3-2.8 1.6-.9 3.1-3.2-.4L12 22l-2.4-2.1-3.2.4-.9-3.1-2.8-1.6 1.1-3-1.1-3 2.8-1.6.9-3.1 3.2.4z"/><path d="M8 12.5l2.6 2.5L16 9.5" stroke="#FFFFFF" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof icons;

/** Narrows an icon name sent by the server, falling back when the app has no such icon. */
export const toIconName = (name: string | null | undefined, fallback: IconName = 'bell'): IconName => (name && name in icons ? (name as IconName) : fallback);
