# Jatriya Web

Separate Next.js App Router project for the planned React Native to web conversion. This phase establishes the foundation and documents the audit; it does not implement the mobile features yet.

The backend and Firebase compatibility review is in [BACKEND_COMPATIBILITY_AUDIT.md](./BACKEND_COMPATIBILITY_AUDIT.md).

## Audit report

The existing mobile app is an Expo SDK 58 / React Native 0.88.1 app using Expo Router. It has auth, onboarding, ride discovery and publishing, passenger ride requests, package details, rider request management, chat, profiles, settings, and help screens. Route groups separate authenticated app and auth flows. Most screen logic lives in `src/screens`, shared state in `src/providers`, and persistence/API logic in `src/lib`.

### Feature and route mapping

| Mobile route or screen                                       | Planned web route                                                                             | Web adaptation                                                                                                                    |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Welcome, login, registration                                 | `/`, `/login`, `/register`                                                                    | Public pages with browser Firebase Auth; email flows first.                                                                       |
| Onboarding: role, personal details, vehicle type and vehicle | `/onboarding/role`, `/onboarding/personal`, `/onboarding/vehicle-type`, `/onboarding/vehicle` | Multi-step forms with desktop progress and responsive form panels.                                                                |
| Passenger and rider package lists / home                     | `/rides`, `/rides/mine`                                                                       | Wide search and result layouts; role aware content.                                                                               |
| Services, saved places and ride search                       | `/search`                                                                                     | Search form and results; saved places move from SQLite KV storage to browser storage or account data after behavior is confirmed. |
| New / edit package                                           | `/rides/new`, `/rides/[id]/edit`                                                              | Responsive forms with web place search and route preview.                                                                         |
| Package details                                              | `/rides/[id]`                                                                                 | Detail view with join and owner actions.                                                                                          |
| Rider package management                                     | `/rides/mine`                                                                                 | Tables or cards for packages and incoming seat requests, preserving accept, decline, withdraw, pause and end behavior.            |
| Chat list and conversation                                   | `/messages`, `/messages/[requestId]`                                                          | Two-column inbox on desktop; stacked conversation on small screens.                                                               |
| Own profile, settings, help                                  | `/profile`, `/settings`, `/help`                                                              | Topbar or sidebar navigation and standard web forms.                                                                              |
| Public profile                                               | `/users/[id]`                                                                                 | Shareable profile detail page.                                                                                                    |

This is a route proposal, not an implementation; route names can be aligned to the current product URL policy before feature work.

### Feature checklist

- [ ] Email/password login and account registration
- [ ] Role, personal, vehicle-type and vehicle onboarding steps
- [ ] Passenger search and active request management
- [ ] Rider packages, incoming seat requests and package status actions
- [ ] Package creation, editing, detail view and map/route preview
- [ ] Chat list and live conversation threads
- [ ] Private and public profiles, settings and help
- [ ] Saved places, quick shortcuts and place search
- [ ] Responsive desktop, tablet and mobile browser layouts
- [ ] Firebase auth/data access behavior checked against existing rules

### Backend and Firebase compatibility

- Firebase Authentication currently supports email/password sign-in and registration. Google and Apple controls are present in the UI, but this audit found no provider sign-in calls; provider flows need product behavior and provider configuration confirmed before claiming parity.
- Firebase Realtime Database is the active backend. Existing service modules cover users/onboarding drafts, needs, packages, ride requests, seat requests, and messages. The database rules are in the repository root and define authenticated reads with per-record write checks. Preserve the current paths, IDs, payloads, status transitions, and rules.
- Current RTDB top-level paths include `users`, `needs`, `packages`, `seatRequests`, `requests`, and `messages`.
- The current Firebase Auth initializer uses `getReactNativePersistence` with `expo-sqlite/kv-store`. This is platform-specific and cannot be carried into a browser bundle. The web project needs a separate Firebase initializer using browser persistence, while reusing the app config and service contracts.
- Firebase Storage and Firestore are not used by the current source scan. Do not add either unless the feature audit finds a live use.
- Maps/search use Google Places API (New), Google Geocoding/Directions, with Nominatim and OSRM fallbacks. The request shapes and fallback behavior should be carried over. Browser API keys are public by design; keep them in `NEXT_PUBLIC_*` environment variables and restrict them to the intended web origins and APIs. Never place service-account credentials in the client.
- Saved places use local SQLite KV storage and will need a browser storage implementation or an account-backed alternative. Keep existing saved-place types and validation behavior.
- Existing package, ride, geo and saved-place types, matching, labels, error handling, Firebase sanitization and ID helpers appear platform independent and are candidates for reuse. Screen components, Expo Router, React Native controls, bottom sheets, native map views, haptics and platform-specific storage are not directly reusable.
- The app includes email/password auth screens and a reusable OTP input, but no phone-auth flow or Google/Apple provider sign-in calls were found in the audited screens. Confirm whether the social controls are intended to be functional before mapping them as working mobile features.
- No separate REST backend endpoints were found in the audited source; data operations go through Firebase RTDB and third-party map/geocoding APIs.

### Dependencies selected for the web foundation

- `next` 16.5.0, `react` / `react-dom` 19.3.1, TypeScript, ESLint
- Tailwind CSS 4 and its PostCSS plugin
- shadcn/ui CLI/configuration, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`
- `lucide-react`
- Firebase JS SDK 13, React Hook Form, `@hookform/resolvers`, and Zod
- Zustand is omitted for now because no web state store is needed in the setup-only phase. Add it if the feature implementation demonstrates a shared client-state need.

The root Expo package uses React 19.3 and Firebase 13. The separate web package uses the current stable Next.js line checked during setup. The mobile app manifest and lockfiles were not changed.

## Project layout

```text
web/
├── src/
│   ├── app/                 # Next.js App Router routes and global styles
│   ├── components/          # shared web UI; shadcn components in ui/
│   ├── features/            # feature modules (auth, rides, chat, profile)
│   ├── hooks/               # shared React hooks
│   ├── lib/                 # Firebase, API adapters, utilities
│   ├── services/            # domain operations separated from UI
│   └── types/               # shared or web-specific types
├── .env.example
├── components.json
└── ...                      # Next, TypeScript, Tailwind and lint configuration
```

`features/`, `services/`, and `types/` are prepared as implementation boundaries; only the initial App Router page is present today.

## Implementation roadmap

1. Confirm proposed browser URLs and audit every screen interaction, including empty/loading/error states and authorization checks.
2. Add a web Firebase initializer using the same Firebase project and Realtime Database URL, browser auth persistence, and the existing RTDB service contracts. Verify auth domain and approved web origins in Firebase Console.
3. Extract or mirror platform-independent types, validation, sanitization, matching and ID logic without changing the mobile app or database contract.
4. Build auth and onboarding routes, then the responsive authenticated shell with desktop navigation.
5. Convert ride search, passenger requests, rider package and seat-request management, package details and create/edit flows; retain live RTDB subscriptions and state transitions.
6. Convert inbox/chat, profile/public profile, settings and help. Replace native map and saved-place storage with browser equivalents while preserving data formats and fallbacks.
7. Complete feature parity checks against the mobile flows, then check desktop/tablet/mobile browser layouts, Firebase rules behavior, Google OAuth domains, API key restrictions, and production build configuration.

## Local setup

1. Copy `.env.example` to `.env.local` and fill in the Firebase web app configuration and restricted Google Maps browser key.
2. Install dependencies with `pnpm install` from this directory after registry access is available.
3. Run `pnpm dev`.

No real secrets or Firebase credentials are included in `.env.example`.
