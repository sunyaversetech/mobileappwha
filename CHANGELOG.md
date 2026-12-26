# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- API layer in `src/api`: a typed HTTP client for the WHA backend (`EXPO_PUBLIC_API_URL`) that unwraps the mobile envelope, reads every error shape into `ApiError` codes, and refreshes bearer tokens automatically.
- Secure token storage with `expo-secure-store`, React Query for server state, and an auth session store (`useAuth`).
- Real sign in, sign up with the email code, password reset, log out, profile editing and profile photo upload.
- Shared `LoadState` (loading, error with retry, empty) and `useApiMutation`; `Button` gets a `loading` state, `AppImage` and `Avatar` show remote photos.
- Explore loads the What's On feed, collections and categories from the API, with "Use my current location" through `expo-location`. Saved events sync to your account.
- Event pages load by slug with reminders, the organiser follow, and per-ticket waitlists.
- Ticket checkout on the server: tickets are priced and held when you continue, promo codes and points re-price the order, and payment runs through the Stripe PaymentSheet (`@stripe/stripe-react-native`, `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`). Guests can check out with their details.
- Free registration against the API, and the ticket pass shows your real orders, QR codes, used and refunded passes, fees and points.
- Account API: points balance and history, claimed deals, saved cards and alerts.
- Notifications load from the inbox API (personal or the active business), with Today/Earlier groups, mark read, older pages and the unread badge on Profile.
- Rewards and My deals show your real points, history and claimed deals, with pull to refresh.
- Shared `usePullRefresh`, `timeAgo`/`isToday` and `toIconName` helpers; `LoadState` no longer spins for a disabled (signed-out) query.
- Business pages load from the API: services by category, team, opening hours (open now in the business's time zone), portfolio, reviews with replies, current deals and contact details. Deals are claimed on the server, and your own review can be deleted.
- Booking a service: pick a team member, see free times for each day, hold the time, then check out with card, wallet, deposit or pay at the venue, promo codes from your claimed deals and points. Businesses that approve bookings get a request with a card hold.
- The booking pass shows the real booking with payment details, cancels on the business's terms, moves to a new time, and answers a time the business suggested.
- Activity lists your real tickets, registrations and bookings, upcoming and past, with the next one up, "Just booked" for this session, more pages and pull to refresh.
- Reviews post to and edit on the server; To review lists businesses you've completed a booking with and haven't reviewed, and Profile counts them. Review points come from the server.
- Saved lists the events saved on your account (with pull to refresh) and the businesses saved on this device; hearts show an event as saved wherever it appears.
- Ask WHA answers from `POST /ask` near your Explore city or position: the server's steps, picks with the reason for each, a summary and follow-ups that narrow the last answer. Errors (such as asking too often) offer a retry, and recent asks are kept for the session.
- Business pages count views (with where they were opened from: Explore, Ask, Deals or Saved), calls, website visits, directions and Book taps for the business's reports (`POST /track`, best effort).
- Payment methods lists your saved cards from Stripe, adds one through the PaymentSheet's setup mode, and makes a card the default or removes it. Android shows Google Pay as available at checkout.
- Notification settings load and save your push preferences, switching at once and rolling back if saving fails.
- Push notifications with `expo-notifications`: after sign-in the app asks to notify and registers this device's Expo push token; tapping a push opens its link and marks it read. Signing out or deleting the account removes the token. Needs a development build (Expo Go on Android has no push).
- Business accounts on the API: the account switcher lists your businesses and makes one active on the server; Add a business creates a draft business (up to five categories); Business setup follows the server's checklist, saves contact details, uploads photos with the intro, and opens Stripe for payouts and the owner ID check (`expo-web-browser`), then requests verification. The business home shows the real name, logo, status and setup progress, and pausing or resuming bookings saves to the business.
- Shared `combineQueries` for one loading state over several queries, `useMyRatings`/`useToReview` hooks and a `shortName` helper.
- The business Bookings calendar runs on the API: seven days from today with counts per day, filtering by team member, open booking requests to accept or decline, and each booking's payment, note and visit history. Check in, no-show (with the fee recorded), mark as done, message the customer, move to a free time (a time change customers confirm; walk-ins move at once) and cancel with a reason. Add a walk-in or phone booking for a recent customer or a new client at a free time or now. Block time for the whole team or one member, and remove a block from the day's list. Home's today list and the Menu's Calendar count use the same calendar.
- `atZone`, `ymdIn` and `addDaysYmd` time zone helpers; prices with cents show both digits on business bookings.
- The business Event tickets tab lists every upcoming event from the API with tickets sold or registrations, check-ins and revenue. The guest list shows each order's tickets and check-in state, and owners and admins refund an order (or cancel a registration) after a second tap to confirm. Manage messages all guests (a quick message or your own), pauses or resumes sales, moves the event to the same weekday in a later week, and cancels with full refunds; staff can only message.
- Shared `plural` text helper.
- The business scanner reads QR codes with the camera (`expo-camera`, with a permission prompt and the torch) or a typed code, and checks them on the server: deals, tickets, order numbers and registrations, with already used, expired, refunded and another business's codes explained. Redeem a deal or check guests in from the result, and event check-in counts update.
- Earnings load from the API for owners and admins: the next payout and the bank it goes to, what's still pending, this week's earnings by day, recent money in, refunds and payouts, and a Set up payouts link until Stripe payouts are on. The Menu's wallet shows the same payout.
- Reports load each tab and range from the API (hourly today, days, weeks or months), with the business's own tabs, changes on the period before, the tappable chart and breakdown lists. Export shares the report as CSV through the share sheet.
- Business Reviews load the business's real reviews with the average, the star breakdown and a Needs reply filter, and replies post to the server and show publicly. Home's latest review (with its own star rating) and the Menu's rating and reply badge use the same reviews.
- Business Home's figures come from the last 7 days' Overview report (sales, bookings, new clients and rating, or page views, website taps, calls and deals for listed businesses), each with its change on the week before and a link to its detail. Finish your page ticks off details, services, team and hours, payouts, photos, website and phone, and a first deal from the business and its live page.
- Team runs on the API. Members lists owners, admins, staff and open invites with their bookable profiles, and profiles without app access. Add someone to send an invite (admin or staff) or add a bookable profile only; editing changes their role, services, job title and online booking, sends an invite again, cancels it, or removes them. The Roster shows each person's usual hours with this week's changes; a shift saves for that date only or for every week, and Copy this week to next week copies everyone's hours. Business hours for the day come from the live page. Time off loads, adds and removes leave (calendar blocks stay on the calendar). Staff see the member list only.
- Business Settings run on the API for owners and admins: details (with the ABN check and up to five categories), location and travel area, opening hours (including open 24 hours), how customers book and the booking link, booking rules, the cancellation policy shown to customers, GST, and the payout schedule. Only what changed is saved, and the server's field errors show as they come. Photos and the portfolio upload, reorder the cover and remove; the logo changes from the photo library. Payouts show the real bank, and owners open Stripe to set up or change it. Owners close the business, cancelling and refunding what's upcoming, and return to their personal account.
- Shared `useOpenPayouts` hook for Stripe payouts setup and dashboard (Business setup uses it too).
- Catalog services run on the API: the menu by category with search and filters, and owners and admins add, edit, duplicate, hide from online booking (or from the page) and delete services. The service sheet saves the price type, duration, clean-up time, team, how customers pay in the app (at the venue, in the app, either, or a deposit) and how late they can cancel. Categories are the business's own category records, as the website files them: add one from the Add sheet or while editing a service, rename it, or delete it (its services move to Uncategorised). The Menu's Team tile counts the real team.
- `SheetButtons` shows a loading state.
- Catalog events run on the API: the Events tab lists upcoming events with their date, tickets sold or registrations and whether sales are on, paused or in presale, and owners and admins pause or resume sales and cancel an event with full refunds. The four-step event editor creates an event with its cover photo or edits one: name, category and description; date, start time, length, venue and address (or the business's address); paid ticket types (price and quantity, sold tickets kept) on sale now or from a presale date, or free registration with a number of spots; tickets per order, refund policy, age and whether tickets left show. New events are placed on the map from their address.
- `geocode` helper for addresses (`expo-location`).
- Catalog deals run on the API: the Deals tab lists the business's deals with how many were claimed and redeemed and whether each is still running, and owners and admins delete them. The deal editor publishes a new deal with its photo, or saves changes to one: percent off or a free extra, title, what customers get, terms, end date and how many.
- Clients run on the API for owners and admins: everyone with an account who has booked here, searchable and filtered by New, Regulars or Not seen in 60+ days, with their bookings, what they paid in the app, their usual service, no-shows and recent history. Book appointment opens the add-booking sheet with that client picked, and Menu counts them.
- `useBiz` gives the business's time zone; `canManage` is shared by the hooks that only owners and admins can use. `SheetButtons` can disable its first button.
- Team invites for the person invited: the invite email's link (`whamobile://invite`), the invite push and the Switch account sheet open the invite, showing the business, who sent it, the role and when it expires, with Join team or Decline. Signed-out people log in first and come back to it; after joining, Open the business switches to it.
- Real maps with Leaflet (`react-native-webview` on phones, an iframe on web) and OpenStreetMap tiles. Event and business pages show where they are (looking up the address when there are no coordinates), and tapping the map opens directions. On Choose location, drag the map to drop a pin that Explore searches around ("Pinned spot"), and zoom in and out. The drawn map shows while tiles load or offline. Tiles can be changed with `EXPO_PUBLIC_MAP_TILES`.
- Add a business: the business address is searched on OpenStreetMap (through Photon, `EXPO_PUBLIC_GEOCODER_URL`) and only counts once you pick a suggestion. A map then shows the pin, and dragging the map puts it on the exact spot, which is saved as the business's coordinates. Business settings › Location uses the same search and pin, opening on the saved address and pin, and saves the moved pin with the address. The search box and map are a reusable `AddressPicker`; the map card, zoom, expand and hint controls are now part of `MapPreview` (`MapCard`).
- Loading skeletons: pages and lists show pulsing placeholder shapes in the layout of what's loading (rows, avatars, picture cards, event and business pages, forms, stats, time slots, options) instead of a spinner. One reusable `Skeleton` with shape presets, used by `LoadState`, `LoadScreen` and inline loading spots; the fade stops when reduced motion is on. New `colors.skeleton`, `motion.pulse` and `size.hero` tokens.
- Launch screen with the WHA logo (expo-splash-screen config), fading out into the same logo in the app (`BrandSplash`) while a stored session is checked, instead of a blank page.
- EAS Build setup: `eas.json` with development, preview and production profiles, `expo-dev-client` for development builds, and the app ID `com.whaustralia.app` for iOS and Android.
- Continue with Google on the welcome and sign-in screens: Google's account chooser on iPhone and Android (`@react-native-google-signin/google-signin`), then the backend's `/auth/social`, which signs in or creates the account. Clear messages on the web, in Expo Go and in older app builds, where it can't run; signing out forgets the Google account so the chooser shows again. Needs `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. Apple sign-in still says it's coming soon.
- Help & support answers its articles: Popular (tickets, cancelling and rescheduling, refunds, guest orders) and Account & security (cards, password, two-step verification, passkeys, your data) open in a sheet, and the search box filters them by title and text.
- Privacy & security runs on the API (`/me/security`). Change password (or set the first one on a Google account) logs other devices out and keeps this one in. Two-step verification turns on with the password and an emailed code, and off with the password; with it on, password log in asks for a 6-digit emailed code (`/auth/two-step`), with Send a new code. Passkeys (`react-native-passkey`): add one on this phone, see when each was added and last used, remove one, and Log in with a passkey on the log in page. Download my data emails a file of everything on the account. Privacy policy opens the website's page. Signed out, the page shows the policy only.
- Passkeys need a new development build (native module, and the `webcredentials:whaustralia.com` associated domain on iOS) and the server's `APPLE_TEAM_ID` / `ANDROID_APP_CERT_SHA256`; until then the app says they aren't available, and they're hidden in Expo Go and on the web.
- Switching to a business shows a loading screen with its logo and name (`SwitchingScreen`) from the tap until its dashboard is ready, instead of the previous page sitting still.
- Ask WHA suggests names while you type: after a 300 ms pause, up to six upcoming events and businesses that start like the text (`GET /search/suggest`), and tapping one searches for it. Each answer shows what was understood as pills (search words, categories, the day, Free, Deals, top price, sort); tapping a pill searches again without it. Two more starter chips: Free events this weekend and Outdoor activities near me.

### Changed
- Ask WHA's answers come from the server's rules and MongoDB Atlas Search, not a language model: it now understands other days ("tomorrow", "next Friday", "12 Jan", "next week"), and the reason under each pick and the follow-ups are built from the listing and the search.
- Loading retries after a "too many requests" answer instead of failing straight away.
- Saves close their sheet and show their toast as soon as the server confirms; the lists they change refresh in the background instead of holding the button's spinner.
- Refund requests and registration cancellations open an email to the organiser, and ticket downloads and invoices use the share sheet, until the backend has endpoints for them. Wallet passes and ticket transfers say they are coming soon.
- Free registration is one spot per account, as the backend allows; the people count and organiser question are gone.
- A booking is for one service, as the backend books it: add-ons, group class terms and players, booking notes and the service address are gone from the booking steps.
- `dayOffset` counts from today's date instead of the design's fixed date.
- Activity drops the Classes filter: bookings from the API don't say whether a service is a group class.
- A review is a star rating and a comment of 10 to 500 characters, as the backend stores it. Picked tags lead the comment; rating the team member, photos and the anonymous switch are gone.
- Deleting a review refreshes every cached copy of that business.
- Payouts and the owner ID check happen on Stripe's pages instead of bank and ID fields in the app: WHA never stores bank details or ID images.
- Pause options and date pickers count from today instead of the design's fixed date.
- Prices with cents show both digits everywhere (`A$53.90`, not `A$53.9`).
- Reports export through the share sheet instead of an email, which the backend doesn't send.
- Home's "This week" figures are the last 7 days, as the report counts them, and only show for owners and admins.
- Team roles follow the server: owners invite admins or staff, admins invite staff; a member's email comes from their account and can't be changed in the app.
- The Bookings block-time sheet uses the shared date range fields.
- Event messages go to guests' WHA inbox and phone, as the server sends them (not by email). Moving an event keeps its time.
- The event editor drops repeating series, drafts, private events and duplicating, which the backend doesn't have, and needs a cover photo, a description and an address. Delete becomes Cancel event, which refunds everyone. Ticket types with sales can't be removed or cut below what's sold. Events with tickets on another website open in the Catalog but aren't edited in the app.
- The deal editor follows what the backend stores: amount-off and first-visit deals, new customers only, the "More options" rows and custom codes are gone, and a deal needs a description and a photo. Deals can't be paused or duplicated; to stop one early, delete it.
- The service sheet drops group classes, where the service happens, add-ons, the customer question and "Works with deals", which the backend doesn't store; a service's own duration or clean-up time from the website shows as an extra chip. Staff see the catalog without editing.
- Opening hours are one time range a day and there are no special days, as the backend stores hours; a setting saved on the website that isn't one of the chips shows as its own chip.
- Business Notifications list what the team is told about instead of switches: the server always sends business notices, and links to your own notification settings.
- Staff see Team, Notifications and Help in Settings; the rest is for owners and admins, and only owners see Close this business, the payout schedule and Stripe.
- Business staff (not owners or admins) don't see Block time, Move, Cancel or the request buttons, which the server refuses them. Message is off for bookings made without a WHA account, and Call when there's no phone number.
- Add on Clients opens the add-booking sheet for a new client: the backend lists clients from their bookings, so there's no separate client record. Private client notes are gone, as the backend doesn't store them, and the Clients tile only shows for owners and admins.

### Fixed
- Saving a place from an Explore card no longer triggers a browser warning on the web.
- The QR scanner shows one message for a code it can't accept instead of repeating it while the code stays in view, and a redeemed deal's claim count updates.
- Staff no longer see owner tools the server won't let them use: deals, reports, settings, review replies, pausing bookings and Complete setup.
- Card payments that open a bank or wallet page return to the app in Expo Go too.
- Add a business asks a signed-out person to log in first, then returns to it.
- Signing out clears saved places, claimed deals, recent Ask WHA questions and any booking in progress.
- After opening the app offline, the account loads by itself once the connection is back; Personal details waits for it instead of showing an empty form.
- A deleted or blocked account is signed out on its next request, instead of staying half signed in.
- A new message no longer vanishes when it arrives while the last one is fading out.
- Opening hours that close at midnight no longer show as Closed.
- Business settings photos are square tiles that fit three to a row on every phone.
- The contact sheet hides Call or Email when the business hasn't added one, and says so if a link can't open.
- Staff no longer see an error on the business catalog: it groups services by their own category and hides the Deals tab, which only owners and admins can load.
- Pause bookings › Custom days pauses whole days where the business is, from the first day's midnight to the end of the last (a single day was refused and other ranges ran from mid-morning to mid-morning). A pause that has ended no longer shows as Paused on Home and in Settings.
- Events: editing an event of a business with no city no longer fails (an empty city is left out), and a new event whose address can't be found on the map is placed at the business instead of failing.
- Bookings: a booking with a new time waiting for the customer can still be checked in, moved, cancelled or marked as a no-show, as the backend allows.
- Bookings: opening a booking from Home, Block time, and Add or Book appointment from Clients now open their sheet even on the first visit to the Bookings tab.
- Error messages: when a website route reports a list of validation problems (deal and event editors, review replies), the app shows the first problem instead of "Something went wrong". An HTML error page is no longer shown as text.
- The Terms and Privacy links in Settings and under the sign-in buttons open the website's pages. Settings no longer shows a Licences link, which had no page to open.
- Settings › Delete account deletes the account (it only went back to the start screen and left the account signed in), with a spinner and the server's message if it fails.
- Catalog: saving a service, hiding it, or renaming or deleting its category no longer turns a "Rest of the day" service into a fixed-length one (the backend resets the duration type when it isn't sent, so every update now sends it).
- iPhone: a sheet opened from another sheet now appears. iOS refuses to show a sheet while another is still on screen, so the one opened as the first closed never showed and the screen looked stuck: Catalog's ⋯ → Edit service (the "editing services" problem), Delete, Rename and Add service; Add → Service; a booking's Message, Move and Cancel; Team's Remove; the event ticket steps; the scanner's result after a typed code. Sheets now wait for a closing sheet to leave (`sheetLayer`), and the share sheets opened from a sheet (tickets, invoices, booking details) wait the same way (`afterSheetsClose`), so they no longer flash away and leave the screen frozen.
- Profile's My deals badge shows how many active deals you have (it always said 3) and hides at none.
- A booking request paid by card shows the amount as on hold until the business accepts, not "To pay at the venue".
- Select time starts the day strip and month calendar from today where the business is, so a phone in an earlier time zone no longer shows a first day the slot finder refuses as past.
- Checkout: if the card was charged but placing the order or booking then failed, Pay again skips the card sheet (Stripe refuses a finished payment) and finishes the order; the server already treats the retry as the same order.
- Ticket and deal QR codes are real, scannable codes of the ticket or deal code (they were a decorative pattern the business scanner couldn't read), drawn with react-native-svg from the `qrcode` encoder.
- Ask WHA no longer crashes when an answer has deals ("any deals near me?"): deal picks show as coupons that open the business.
- Edit deal: a deal's photo covered the preview at the top of the page instead of sitting under "Photo". Business settings' logo had the same problem next to its buttons. Both images now sit in their own box.
- EAS builds failed at "Install dependencies": the lock file was made with `legacy-peer-deps` from a user-level npm setting that EAS doesn't have. A project `.npmrc` now sets it, so every install matches the lock file.
- Report breakdown bars were always drawn full; they now show each row against the longest.
- The heart on a business page saved the business to the account as an event; businesses now save on the device like their Explore cards.
- Staff could not load services or the team in Bookings and Catalog (the dashboard routes are for owners and admins); they now read them from the business's live page.
- My deals and booking checkout crashed on a claimed deal whose business is no longer on WHA (the server sends no business for it). The deal now shows without the business line.
- Fields stay visible above the keyboard on every page and sheet: `Screen` and `Sheet` move their content up for the keyboard on iOS and Android (edge-to-edge), and the new `KeyboardScrollView` (used by `ScrollBody`, sheets and the business pages) scrolls the field being typed in into view, also when moving between fields. Page-level iOS-only keyboard wrappers are gone.
- Business page services show two lines of their description with "See more", using the new reusable `ExpandableText`; the event page's "Read more" uses it too and only shows when the text is longer than two lines.
- Web: typing in a field crashed ("TextInput.State.currentlyFocusedInput is not a function"); the keyboard scrolling now runs on phones only, as browsers bring the focused field into view themselves.
- Inputs no longer show a focus ring or focus border (`noFocusRing` theme style on every text input, and the Ask WHA box no longer darkens its border).
- Explore: switching between What's On, Events and Services no longer shows the previous tab's cards while the new tab loads; it shows the card skeleton at the top of the new tab, and once a tab has loaded the other two load in the background so switching is usually instant. Changing filters still keeps the cards up while the new results load.
- Complete setup looked like it saved nothing: messages ("Saved" and the server's reasons for refusing) were drawn behind bottom sheets. Toasts now show at the top of an open sheet (`ModalToast`).
- Complete setup › Contact details checks the ABN with the ATO checksum the server uses and explains a wrong one under the field; the server's reason for a refused phone or email shows under that field too. Business settings checks the ABN the same way.
- Photo uploads report photos the server didn't store (it skips failed uploads and still answers OK) instead of saying "Saved".
- Complete setup › Payouts and ID verification show the error with Try again when they can't load, instead of a greyed-out button.
- Bottom sheets rise above the keyboard (they were pinned to the screen's bottom, so the keyboard covered their fields) and shrink to fit below the status bar, scrolling inside.
- Business home: the "Complete setup" button stays inside the setup card on narrower phones (the step count wraps instead).
- Photo uploads failed with "Can't reach WHA" and never reached the server: Expo replaces `fetch` with `expo/fetch`, which can't send React Native's `{ uri, name, type }` file parts and throws on the phone. Photos are now attached as `expo-file-system` `File`s, which it can send. In development, a request that fails before reaching the server logs the reason to Metro.
- Uploads also stay under the server's 10 MB request limit (Next.js cuts the body off at its `proxy.ts`), which several full-size phone photos (3–5 MB each) went over: every picked photo is now resized to 1600 px on its longest side and compressed (`expo-image-manipulator`), a few hundred KB each; PNGs stay PNG.
- Adding photos: one tap opens one picker. Photo buttons are disabled from the tap until the photo is ready (`usePickImage`), with a spinner in the next Complete setup box; Save waits for it.
- Complete setup photo boxes are square, three to a row, with the + centred (exact sizes instead of a % width with a square aspect ratio).
- Ask WHA: the question box stays above the keyboard, and the conversation keeps the latest answer in view when the keyboard opens.
- Welcome page on smaller phones (e.g. iPhone 12): it scrolls instead of running off the screen, and uses a smaller logo, tighter spacing and slightly shorter buttons below Pro Max height.

### Removed
- The placeholder ABN under Settings, until the real one is supplied.
- Mock activity and review items, and the store's local review state.
- Ask WHA's canned scenarios, listings and recent asks.
- Mock business bookings, booking request, move times, add-booking choices and the fixed calendar dates.
- The scanner's mock viewfinder and demo scans.
- Mock earnings, payout, transactions and generated report figures.
- Mock business reviews, ratings and the store's local review replies.
- Mock Home stats, week dates and page tasks.
- Mock team members, services list, roster week, opening hours and time off.
- The mock ticketed event, guest list and new event dates.
- Mock business details, opening hours, special days, photo tiles and payout account.
- Mock catalog services, team names and the service options the backend doesn't have.
- Mock catalog deals and the deal editor's fixed dates.
- Mock catalog events, ticket types, the business address and the event editor's fixed dates.
- Mock clients and their visit history.
- The design's sample catalog (events and services), business templates, promo codes, sample businesses and the photos and artwork only they used. Everything now comes from the API.
- The store's sample points balance, the default ticket order for a sample event, and the session flags for used promo codes, reminders, follows and waitlists, which the server now keeps.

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
