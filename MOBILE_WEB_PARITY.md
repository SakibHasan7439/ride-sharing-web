# Web application implementation and verification

This document records the web implementation built on the Phase 3 backend audit and Phase 4 Firebase/auth foundation. The Expo application, server/backend, and Firebase rules were left untouched. The web app continues to use the existing Firebase Authentication and RTDB contracts; it adds no mock services and no new database paths.

## Implemented routes

| Web route | Behavior |
| --- | --- |
| `/login`, `/register` | Email/password Firebase Auth; registration creates the same Auth account and onboarding draft. Google and Apple actions are intentionally absent. |
| `/onboarding/role`, `/onboarding/vehicle-type`, `/onboarding/personal`, `/onboarding/vehicle` | Role-based setup, same profile fields and validation, existing nested draft path, and completion write to `/users/{uid}`. |
| `/app` | Passenger ride request and driver open-request inbox; passenger commute matches, nearby driver cards and saved-place entry; driver package overview. |
| `/app/packages`, `/app/packages/new`, `/app/packages/[id]`, `/app/packages/[id]/edit` | Find-a-ride commute, matching, seat asks, driver package creation/edit/status, accept/reject/confirm/cancel ask flow and package details. |
| `/app/rides` | Existing ride request acceptance, confirmation and cancellation lifecycle. |
| `/app/chat`, `/app/chat/[requestId]` | Confirmed ride/package conversations, realtime message list and sending. Unconfirmed threads remain closed. |
| `/app/profile`, `/app/profile/[id]` | Own profile details/update and public profile views, including vehicle and profile fields available in current RTDB records. |
| `/app/services` | Home, work, and shortcut place manager backed by the same browser storage key and JSON shape as mobile. PlaceSearch offers the saved-place shortcuts on the booking forms. |
| `/app/settings`, `/app/help` | Account controls and support topics. Settings that are placeholders in mobile remain explanatory only; no unsupported preference writes were invented. |

The responsive app shell uses a desktop sidebar and mobile drawer. It does not add a bottom navigation bar.

## Architecture

- `src/lib/firebase/client.ts`: one lazy Firebase app/Auth/RTDB initializer. It only accesses browser services when called in a browser. Auth persistence prefers IndexedDB and falls back to browser local persistence.
- `src/lib/firebase/*.ts`: modular browser RTDB operations preserving existing paths, payloads, status values, transactions, IDs, and cleanup semantics.
- `src/services/auth.ts`, `src/services/users.ts`, `src/services/rtdb.ts`: auth, account profile/draft, and reusable RTDB utilities.
- `src/providers/AuthProvider.tsx`, `src/providers/SessionProvider.tsx`: Firebase auth observation, profile hydration, realtime collection subscriptions and existing session business rules.
- `src/components/places/PlaceSearch.tsx`, `src/components/map/RouteMap.tsx`: browser geolocation, Google Places Autocomplete Data API and Google Routes JavaScript API. Google Maps browser key is configured through `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.
- `src/lib/savedPlaces/storage.ts`, `src/hooks/useSavedPlaces.ts`: browser-local adapter for `jatriya.savedPlaces.v1` (Home/Work singletons and at most 12 shortcuts).

## Browser configuration

Copy `.env.example` to `.env.local` and provide the existing Firebase web app config values. Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` to a browser key restricted by HTTP referrer and by the enabled Maps JavaScript, Places, and Routes APIs. Firebase web config and a browser Maps key are client-visible identifiers; do not put service-account keys or other server secrets in `NEXT_PUBLIC_*` variables. See [Google Maps JavaScript Routes](https://developers.google.com/maps/documentation/javascript/routes/get-a-route) and [Place Autocomplete Data API](https://developers.google.com/maps/documentation/javascript/place-autocomplete-data).

The local `.env.local` file is ignored by git. No credential values are recorded here.

## Data and privacy notes

- The broad collection subscriptions from the current mobile SessionProvider were kept to maintain current client behavior. In particular, `/users` includes profile data and nested onboarding drafts; security depends on the existing RTDB rules. The Phase 3 audit flags overly broad authenticated reads and weak message rules. This implementation does not change those rules.
- Saved places are local browser data and are not synchronized to another device, consistent with the Expo SQLite key/value implementation.
- Firebase Auth state is client-side. Protected routes wait for Firebase auth and profile readiness and redirect signed-out or incomplete users. This is not a server-issued cookie session; future private server APIs must separately verify identity.
- Google Places/Routes require an enabled, referrer-restricted browser key and may incur provider charges under the project’s Google Cloud billing. Location access is requested only after a user presses the current-location control.
- No Firestore, Firebase Storage upload, payment, push notification, safety-contact, or preference backend was found in the audited mobile features. No new behavior for those services was added.

## Verification status

Completed during this implementation:

- Final `next build --webpack`: passed after the route map update; Next ran its TypeScript pass and generated all listed app routes.
- Standalone `tsc --noEmit`: passed.
- ESLint: passed with 3 warnings: React Hook Form `watch()` is not React Compiler memoizable, and two unused-variable warnings in copied Firebase/matching utilities.
- Browser smoke check: login and registration pages rendered; signed-out `/app` returned to `/login`.
- `pnpm`/nvm shims could not select a Node version because nvm needed registry access unavailable in this shell. Checks were run with the installed Node 22 binary directly.

Not verified against the live Firebase project in this run: new account registration, existing account login, refresh persistence with a real user, sign-out, authorized RTDB reads/writes/listener updates, and map provider requests. No test credentials were supplied, and no user account/data was created or modified for testing.

### Steps for live Firebase verification

Use an approved disposable Firebase Auth account, or have the project owner do these steps in a browser with the web app configured:

1. Open `/register`, enter a name, role, email, and password, then finish role onboarding. Registration is a real Firebase write; do not use personal production credentials for a disposable check.
2. In Firebase Console, confirm the Auth account and `/users/{uid}` profile exist; the nested `onboardingDraft` should be cleared after completion.
3. Refresh `/app` and confirm the session/profile load without returning to login.
4. Sign out and confirm opening `/app` returns to `/login`.
5. Sign in again and confirm existing RTDB-backed lists load. Create/update only a test record if approved, then clean up the disposable account and its test data using the project’s normal administrative process.

Live verification is required before calling Phase 4's external Firebase flow fully verified. Browser map verification also requires setting the referrer-restricted Maps key and enabling the named APIs.

## Remaining parity gaps and risks

- Live Firebase authentication, profile onboarding writes and RTDB listener error behavior still need real-project verification. RTDB collection subscriptions currently use Firebase's normal cancellation behavior; write failures surface through form/action errors.
- Mobile profile has a profile completion ring and editable fields vary by flow; the web profile shows the persisted summary and supports name, phone and bio updates, but does not add profile-photo upload because Firebase Storage is not in use.
- Mobile help topic rows are not wired to detail screens. Web help explains the topics instead of implying unsupported help flows.
- The mobile saved-place picker can pass a selected destination directly into booking; web currently exposes Home/Work/shortcut suggestions in place fields and stores the same saved-place record format.
- Google Places/Routes must be tested with a properly configured billing-enabled key. When unavailable, place presets and browser geolocation remain available, while provider search/route errors are shown.
- The Phase 3 audit's broad RTDB read and message-rule risks remain unchanged and need a separately reviewed rules project before any security change.
