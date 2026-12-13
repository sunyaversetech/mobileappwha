# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- API layer in `src/api`: a typed HTTP client for the WHA backend (`EXPO_PUBLIC_API_URL`) that unwraps the mobile envelope, reads every error shape into `ApiError` codes, and refreshes bearer tokens automatically.
- Secure token storage with `expo-secure-store`, React Query for server state, and an auth session store (`useAuth`).
- Real sign in, sign up with the email code, password reset, log out, profile editing and profile photo upload.
- Shared `LoadState` (loading, error with retry, empty) and `useApiMutation`; `Button` gets a `loading` state, `AppImage` and `Avatar` show remote photos.

## [0.1.0] - 2026-12-07

First pre-release: the whole "Mobile app" design page is implemented.

### Added
- Expo Router app structure (`src/app`) with a customer tab bar (Explore, Activity, Profile) using a frosted floating nav.
- Design tokens in `src/theme`: colours, typography (Inter, Space Grotesk, Chakra Petch), spacing, radius, sizes, shadows, motion and an SVG icon set.
- Reusable UI kit in `src/components/ui`: text, icons, buttons, chips, toggles, sheets and sheet buttons, tabs and tab header, form fields, toasts, rows, cards, progress and step bars.
- Shared building blocks in `src/components/common`: coupon card, artwork, map preview, save button, ranked row, chip group, bar chart, choice card, date fields, business identity, booking header, pay totals, pass layout and more.
- Catalog, feed, booking and business data (`src/data`) and an app-wide store (`src/store`).
- Customer screens: Welcome, Sign in / Sign up, Explore with filters, collections, location, saved, deals, rewards, notifications, reviews to write, settings, edit profile, payment methods, notification settings, privacy and help.
- Events: event detail (presale, external and free registration), ticket checkout, payment, confirmation, free registration, my tickets and a ticket pass with QR.
- Services: business profile, the four booking steps (team member, time, review, pay) and a booking pass with booking, details, payment and help tabs.
- Ask WHA chat with suggested prompts, result cards and a voice demo.
- Business accounts: add a business, setup checklist and a business app with Home, Bookings, Scan, Catalog and Menu tabs.
- Business pages: reviews with replies, earnings and payouts, clients, team with roster and time off, reports with a tappable chart, settings (details, photos, location, hours, booking model, rules, cancellation policy, pause, payouts, notifications), and deal and event editors.

### Notes
- The QR scanner shows a mock viewfinder with demo scans. A real camera needs `expo-camera` and a development build.

[Unreleased]: https://github.com/sunyaversetech/mobileappwha/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/sunyaversetech/mobileappwha/releases/tag/v0.1.0
