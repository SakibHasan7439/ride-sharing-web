# Phase 3: Backend and Firebase Compatibility Audit

## Scope and outcome

Read-only review of the existing Expo app's Firebase, data, and network code before web feature work. No mobile source, backend, or Firebase rules were changed. No feature code was added.

The app's live data backend is Firebase Authentication plus Firebase Realtime Database (RTDB). Google Maps Platform and OpenStreetMap services provide place search, geocoding, and routes. Firestore, Firebase Storage, and Convex are not active integrations in the audited application source.

## 1. Firebase service inventory

| Service | Mobile implementation and current contract | Reuse in Next.js | Web-specific work |
| --- | --- | --- | --- |
| Firebase App | `config/firebase.ts` initializes one default app with `getApps()` / `getApp()` and a static Firebase web configuration. `src/lib/firebase/database.ts` creates RTDB with that app and configured database URL. | App identity/config shape and app-level RTDB operations are reusable. No service-account credential is present in this client initializer. | Put the same Firebase web config values in the web environment. Initialize one app idempotently in a browser-only module; do not import a privileged Admin SDK or secrets into the client. |
| Firebase Authentication | Modular JS SDK (`firebase/app`, `firebase/auth`, package `firebase`). Implemented flows are email/password sign-in, email/password account creation, `updateProfile` for the display name, and sign-out. Auth errors pass through `authErrors.ts`. | Email/password calls, Firebase `User` identity and error-code mapping can be reused. | Replace Expo persistence with browser persistence and isolate browser-only initialization from server rendering. The Google and Apple buttons have no provider implementation or callback wired in the current login screen. No phone-auth, password-reset or email-verification call was found. |
| Authentication persistence | `initializeAuth()` uses `getReactNativePersistence()` with `expo-sqlite/kv-store`; a catch falls back to `getAuth()` for an already-initialized app. | Auth lifecycle concepts and `onAuthStateChanged` consumer logic are reusable. The persistence adapter itself is native-only. | Use the Firebase browser SDK persistence (`browserLocalPersistence`, or an approved IndexedDB/local fallback) in a client-only provider. `getAuth()` uses platform defaults; custom `initializeAuth()` is available when persistence and resolver dependencies need to be explicit. Keep this initialization out of server-rendered module paths. |
| Firebase Realtime Database | Modular SDK (`firebase/database`) used through `getDatabase`, `ref`, `get`, `onValue`, `set`, `update`, `remove`, and `runTransaction`. The service modules below define the current tree and behavior. | These SDK calls, types, parsers, sanitizers, IDs, and domain operations are JavaScript/platform independent and can be reused with the same app/database configuration. Preserve the existing paths and value shapes. | Use the browser RTDB SDK from client components/hooks. No RTDB disk persistence configuration was found; the current code relies on live SDK calls/listeners. Browser RTDB also does not persist data offline outside the session. Handle browser disconnects and listener errors in the UI. |
| Cloud Firestore | No `firebase/firestore` import or Firestore client use found. | Nothing to port. | Do not initialize or add Firestore for this conversion unless a later source audit finds an actual feature dependency. |
| Firebase Storage | No `firebase/storage` import or upload/download operation found. `storageBucket` appears only as Firebase app configuration. | No active Storage behavior to port. | Do not treat the configured bucket field as evidence of a Storage feature. |
| Convex | Root dependencies include `convex`, but `convex/` contains only generated API/server types; the generated API type declares no modules. No Convex client/provider/query/mutation use found in app source. | No active Convex behavior to port. | Do not add a Convex provider or endpoint as part of parity work without finding and approving a real function dependency. |

Firebase web setup uses the modular SDK, and Firebase documents browser persistence separately from React Native persistence. Next.js Client Components are the boundary for browser APIs such as `window` and browser storage. ([Firebase web setup](https://firebase.google.com/docs/web/setup), [Firebase Auth dependency setup](https://firebase.google.com/docs/auth/web/custom-dependencies), [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components))

### Current RTDB structure and business operations

All Firebase paths below are relative to the configured RTDB root. The audit found no REST endpoint layer around these operations: the app uses the Firebase SDK directly, which supplies the signed-in user's Firebase credentials. There are no manually-authored `Authorization` headers or application server endpoints.

| RTDB path | Shape and operations observed |
| --- | --- |
| `/users/{uid}` | `UserProfile`: uid, role (`driver` or `passenger`), name, phone, email, onboarding flag, and optional driver vehicle/license and profile metadata. `setUserProfile()` replaces the whole node; `updateUserProfile()` patches it. `onboardingDraft` is nested under this same node. `parseUserProfile()` returns complete profiles and omits the nested draft from the typed profile. |
| `/users/{uid}/onboardingDraft` | Partial `OnboardingDraft` (role, name, phone, license, vehicle type/details). Read errors return `{}`; set/remove failures are logged and swallowed to avoid blocking signup. Session hydration merges remote draft with in-memory draft and Firebase `displayName`, then writes the merged draft back. Completing onboarding writes the full profile and removes the nested draft. |
| `/needs/{passengerUid}` | One `FindARide` value: passengerId, origin/destination `Place`, preferred `HH:mm`, weekdays and `updatedAt`. Set to upsert, remove to clear; listened to only for the signed-in passenger when their role is passenger. |
| `/packages/{packageId}` | `RidePackage`: rider identity/name, vehicle type, from/to places, trip/time/weekdays/length, weekly price/currency, seats/seatsLeft, status, start/end and timestamps. Create writes a complete value. Edit reads then replaces the value; status changes use update. `runTransaction()` adjusts seatsLeft within 0..seats and only reserves while status is live. Joinability checks live status, remaining seats and end time. |
| `/requests/{requestId}` | `RideRequest`: passenger identity/name, pickup/dropoff, fare/currency, status, optional driver identity/name, timestamp. Create starts `open`; accept/reject/confirm/cancel update status. Statuses are `open`, `accepted_by_driver`, `confirmed`, `rejected`, `cancelled`. |
| `/seatRequests/{requestId}` | `SeatRequest`: package/passenger/rider IDs and names, route labels, weekly price/currency, status and timestamp. Create re-reads the package and verifies joinability. Accept reserves a package seat transactionally, transitions status, and releases the seat if the status race is lost. Cancel transitions and releases reserved seats. Pause/end cascades through related open/accepted requests. |
| `/messages/{requestId}/{messageId}` | Message value: requestId, sender role/name, text, createdAt; message ID is the child key. Send trims text and writes one child. Parsers sort messages by timestamp. |

Shared wire types are in `src/types/ride.ts` and `src/types/geo.ts`; `stripUndefined()` removes unsupported undefined values recursively before writes. IDs are generated client-side with time and random suffixes (`req_`, `pkg_`, `seat_`, `msg_`). Keep those details and status transitions unchanged if reusing the services.

### Authentication and session lifecycle

1. The root layout mounts `AuthProvider` outside `SessionProvider`.
2. `AuthProvider` subscribes with `onAuthStateChanged`, exposes `{user, isAuthenticated, isReady}`, cleans up the observer on unmount, and has an 8-second ceiling so a delayed auth callback does not hold the native splash forever. An observer error before the first event sets the user to null and marks auth ready.
3. Once auth is ready, `SessionProvider` fetches `/users/{uid}`. A complete profile is set directly; otherwise it fetches and merges the onboarding draft. It then attaches a per-user profile listener.
4. Authenticated sessions attach collection-level listeners for requests, messages, users, packages, and seat requests. Passenger profiles additionally subscribe to their own Find-a-Ride value. Sign-out resets session/profile state and the effect cleanup detaches subscriptions.
5. Expo Router layouts redirect between public/auth, incomplete onboarding, and complete-app routes using the authenticated state, profile completion and draft. The web equivalent needs the same readiness ordering to avoid briefly rendering the wrong route.

The observer/subscription model and cleanup pattern are reusable. The Expo splash, Expo Router redirects and SQLite-backed persistence are not. Firebase Auth state is client state in this application; no server-issued session cookie, Admin SDK, or server verification endpoint was found.

### Existing RTDB listeners

Every listener uses `onValue()` and returns its unsubscribe function. The current session attaches these paths while signed in:

| Listener | Path | Current use |
| --- | --- | --- |
| User profile | `/users/{uid}` | Keep the current profile synchronized. |
| All users | `/users` | Build user/profile lookup and nearby rider data. |
| Requests | `/requests` | Maintain all ride requests; parsed newest first. |
| Messages | `/messages` | Read every thread, flatten and sort by timestamp. A per-thread subscriber also exists but the shared session uses the whole-tree subscriber. |
| Packages | `/packages` | Maintain all packages; parsed newest first and marks packages ready after first value. |
| Seat requests | `/seatRequests` | Maintain all seat requests; parsed newest first. |
| Find a Ride | `/needs/{uid}` | Passenger-only current search criteria. |

No query limits, pagination or listener cancel/error callbacks are passed to these `onValue()` calls. Current rules allow the reads, but this makes transfer size grow with the entire data tree. Firebase recommends attaching value listeners at the lowest location needed; any later narrowing needs a behavior/security review because the app currently derives global matches and lookups from those snapshots. ([RTDB web read/write and listeners](https://firebase.google.com/docs/database/web/read-and-write), [RTDB `onValue` reference](https://firebase.google.com/docs/reference/js/database#onvalue))

### RTDB security rules observed (not changed)

`database.rules.json` grants authenticated reads at each top-level collection (`users`, `needs`, `packages`, `requests`, `seatRequests`, `messages`). Writes are checked at child paths:

- Users and needs: only the matching authenticated UID can write its child.
- Packages: owner can write; the alternate path permits authenticated seat-count updates while checking several package identity/pricing fields and bounding `seatsLeft`.
- Requests: creation requires the passenger UID; updates require the existing passenger/driver or the driver assignment case.
- Seat requests: creation requires the passenger UID; updates require existing passenger or rider identity.
- Messages: all authenticated users can read the collection; any authenticated user can write a message child if `senderName` and `text` are strings. The message rule does not check that the writer belongs to that request/thread.

Because `/users` is readable by any signed-in user, that read includes stored profile nodes and nested onboarding drafts (which can include phone, email, license number and vehicle fields). App-side projection to `PublicUserProfile` does not restrict what the SDK has already read. Messages are also readable across threads under these rules. These are properties of the current rules and current broad subscriptions; this audit leaves them untouched. Treat rules as the server-side authorization boundary and do not rely on hidden web UI or client checks as security controls.

## 2. Backend API inventory

No separate first-party HTTP API, Axios client, custom backend URL, bearer token, or Convex function call was found. The Firebase service layer above is the app's application backend integration. The other network integrations are direct `fetch()` calls to Google and OpenStreetMap public services.

| Service and endpoint | Method, headers, request | Response consumed | Auth and error/fallback behavior |
| --- | --- | --- | --- |
| Places API (New) autocomplete — `https://places.googleapis.com/v1/places:autocomplete` | POST JSON. Headers: `Content-Type: application/json`, `X-Goog-Api-Key`. Body: input, English language, Bangladesh region restriction, 35 km Dhaka location bias, optional session token. | `suggestions[].placePrediction`: placeId, text, structured main/secondary text. Normalized to `PlacePrediction` (`source: google`). | API key only; no user credential. Non-2xx throws API error message/status. Outer autocomplete catches errors and falls back to Nominatim; queries shorter than 2 return an empty list. |
| Places API (New) details — `https://places.googleapis.com/v1/places/{placeId}` | GET. Headers: `X-Goog-Api-Key`, `X-Goog-FieldMask: id,displayName,formattedAddress,shortFormattedAddress,location`. Optional query params sessionToken and `languageCode=en`. | ID, display name/address, lat/lng normalized to app `Place {id,name,subtitle,coordinate}`. | API key only. Non-2xx or missing coordinates throws. Outer resolver falls back to coordinates carried in an OSM prediction; otherwise returns a generic failure. |
| Google Geocoding API — `https://maps.googleapis.com/maps/api/geocode/json` | GET query: `latlng`, API key, `language=en`, result-type filter (`street_address|route|neighborhood|sublocality|locality`). | `status`, first result's place ID, formatted address, geometry and address components; chooses a neighborhood/locality name and creates `Place`. | API key in query; no auth header. Non-OK status, empty result, parse/network errors fall back to Nominatim reverse geocoding. |
| Google Directions API — `https://maps.googleapis.com/maps/api/directions/json` | GET query: origin and destination lat/lng, `mode=driving`, API key. | `status`; first route overview polyline; first leg distance and duration. Polyline is decoded into app coordinates. | API key in query; no auth header. Missing key, non-OK payload, missing polyline or thrown error returns null so routing tries OSRM. The current function does not first check HTTP `res.ok`. |
| Nominatim search — `https://nominatim.openstreetmap.org/search` | GET query: entered text with `Dhaka, Bangladesh`, `format=jsonv2`, `addressdetails=1`, `limit=6`, `countrycodes=bd`, Dhaka `viewbox`, `bounded=1`. Headers: identifying `User-Agent`, `Accept: application/json`. | Array containing `place_id`, lat/lon strings, display_name, optional name/type/address; normalized with `osm_` place IDs and coordinates. | No auth. Non-2xx throws with status; outer autocomplete uses this only as fallback when Google is disabled, errors or returns no predictions. |
| Nominatim reverse — `https://nominatim.openstreetmap.org/reverse` | GET query: lat, lon, `format=jsonv2`, `addressdetails=1`, `zoom=18`. Same `User-Agent` and `Accept` headers. | Nominatim result shape; converted to `Place`. | No auth. Non-2xx throws; an error body or missing lat/lon throws. Google reverse-geocode fallback delegates here. |
| OSRM route — `https://router.project-osrm.org/route/v1/driving/{fromLng},{fromLat};{toLng},{toLat}` | GET with `overview=full&geometries=geojson`; no custom headers or auth. | `code`, first route distance/duration and GeoJSON coordinate pairs (lng,lat), converted to app `DrivingRoute`. | Non-2xx, non-`Ok`, missing route/geometry or fewer than two coordinates throws. It is fallback after Google Directions; if it fails the caller returns a straight-line Haversine estimate at a fixed 22 km/h. |

Google Places API (New) is documented as a server web service; Google directs browser applications that want JavaScript Places features to Maps JavaScript API. Google also recommends a secure proxy for web-service calls when using browser clients. This is a material transport/key decision for conversion: a direct browser call cannot safely treat the mobile pattern as-is. ([Places API (New) platform guidance](https://developers.google.com/maps/documentation/places/web-service/quick-reference), [Google Maps Platform security guidance](https://developers.google.com/maps/api-security-best-practices), [Google Maps FAQ](https://developers.google.com/maps/faq))

The Nominatim public service asks for an identifying Referer or User-Agent, a maximum of one request per second, and attribution. A browser cannot reliably set the app-specific `User-Agent` header currently sent by the native fetch call; MDN notes that Chrome silently drops this header from Fetch requests. The production origin/referrer and request rate must satisfy Nominatim's policy or a permitted server-side intermediary/provider must be selected. The public OSRM demo is best-effort and limited to reasonable/non-commercial use with a one-request-per-second cap; it should not be treated as a production SLA. ([Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/), [MDN forbidden request header guidance](https://developer.mozilla.org/en-US/docs/Glossary/Forbidden_request_header), [OSRM demo server policy](https://github.com/Project-OSRM/osrm-backend/wiki/Api-usage-policy))

## 3. Mobile-to-web compatibility analysis

### Reusable without changing contracts

- RTDB service operations and their path/data contracts in `src/lib/firebase/*` (after separating the Firebase app initializer from its Expo persistence import).
- Types in `src/types/ride.ts`, `src/types/geo.ts`, and `src/types/savedPlace.ts`.
- Domain helpers such as `stripUndefined`, IDs, package date/label logic, package-match scoring, auth error mapping, and Google/OSM response-to-`Place` normalization.
- Firebase Auth email/password flow and RTDB status transitions. These use the modular Firebase JS SDK already present in the web project.
- `fetch()` request/response logic as a reference for app-level place/route contracts; browser network constraints still apply to the upstream services.

### Requires a browser/platform adapter

- Firebase initialization/Auth persistence: remove `expo-sqlite/kv-store` from the web dependency path and initialize browser Auth in a client-only provider.
- Navigation/session gates: replace Expo Router redirects and splash readiness with Next App Router client-side auth/session guards, preserving the same signed-in → onboarding → app decision flow.
- Saved places: replace `expo-sqlite/kv-store` with browser local persistence (e.g. `localStorage`/IndexedDB), preserving key `jatriya.savedPlaces.v1`, JSON format, normalization, home/work singleton rules, and 12-shortcut cap. It remains browser/device-local unless an existing server sync is found (none was found).
- Map views: `react-native-maps`/native map preview has no web implementation in the audit. A browser map renderer and corresponding attribution/tiles decision are required; this is not a Firebase service.
- Maps/geocoding requests: Places REST, Google service web calls, Nominatim header/rate policy and browser CORS must be resolved. An adapter can continue returning the same internal `Place`, `PlacePrediction`, and `DrivingRoute` shapes.
- Realtime data lifecycle: subscribe only after auth readiness, normalize snapshots as current parsers do, unsubscribe on route/provider teardown, and expose read/write/listener errors instead of losing them.

### Request contract boundary

Firebase's current web/native SDK contract can be retained directly: same Firebase project, RTDB root paths, data fields and status transitions; no new REST backend is needed for those operations. The map-provider integration is different: using Google's browser JavaScript libraries changes the upstream request mechanism, while proxying the existing Places/Geocoding/Directions web-service calls through a Next Route Handler can preserve the upstream method, URL, headers and payload while keeping a server key private. A proxy is an additional Next server endpoint and deployment responsibility. No proxy, alternate provider, or endpoint was added in this audit; choose and approve that boundary before feature work.

## 4. Recommended authentication and session architecture

1. Create a web-specific Firebase client module that reads only `NEXT_PUBLIC_FIREBASE_*` client configuration. It may reuse the same non-secret Firebase web app settings, but must not import the mobile `config/firebase.ts` because that module imports Expo SQLite.
2. Make initialization idempotent for Next development reloads. Initialize Auth only on the client using browser persistence; if a later approved social-auth flow is implemented, add the browser popup/redirect resolver only where needed.
3. Mount a client `AuthProvider` inside the root App Router layout. Mirror current `user`, `isAuthenticated`, and `isReady` state, and unsubscribe from `onAuthStateChanged` on cleanup. Avoid rendering protected client data until Auth is ready.
4. Mount a session/data provider below AuthProvider. Hydrate the same `/users/{uid}` profile and onboarding draft, preserve merge/complete/reset semantics, then attach RTDB listeners after authenticated identity is known. Tear down all listeners when UID changes or the provider unmounts.
5. Keep existing domain operations as services; UI should call those operations rather than reimplementing RTDB writes. Preserve IDs, payload fields, sanitizer, seat transactions and status checks.
6. Treat RTDB security rules as the authorization boundary. Client-side route guards improve navigation only. The current app has no Firebase server-cookie/session flow; do not add Admin SDK, service account, or a new auth endpoint as part of this phase.

This baseline is a client-rendered authenticated experience. If true server-side route protection or private SSR data is later required, that needs a separately approved server-session design and trusted server credential/endpoint; it cannot be created safely by copying client auth state into a cookie.

## 5. Migration risks and decisions before implementation

1. **Broad RTDB reads:** collection-level subscriptions read all users, packages, requests, seat requests and messages. Current rules allow authenticated reads at those collection roots. This exposes more data to a signed-in client than the UI displays, includes nested onboarding drafts in `/users`, transfers growing trees, and means UI filtering is not a privacy boundary.
2. **Message authorization:** the current message write rule checks only that sender name and text are strings; it does not establish thread membership or sender UID. Preserve current rules per constraint, but record this as an existing risk rather than assuming the web UI can enforce it securely.
3. **Listener failures:** RTDB `onValue` subscriptions do not supply cancel callbacks in the current helpers. Permission/network errors can leave screens waiting or stale; web UX needs explicit error state without changing database schema.
4. **Concurrency/transaction dependence:** seat availability depends on `runTransaction`, read permissions, write permissions, rollback after a race, and update ordering. Replacing a transaction with plain `set`/`update` would change correctness.
5. **Browser persistence differs:** native auth survives via SQLite KV; browser auth uses browser storage and can be blocked/cleared by browser privacy settings. RTDB itself has no configured disk cache. Saved-place data is local to each platform and is not synced.
6. **SSR boundary:** Firebase Auth persistence and browser APIs must not be evaluated during server rendering. Client guards cannot enforce authorization for data already exposed by broad RTDB rules.
7. **Auth initializer fallback:** the mobile initializer catches any `initializeAuth()` error and retries `getAuth()`, not only an already-initialized-app case. That can hide a real persistence/init failure; the web initializer should make duplicate-init handling explicit.
8. **Third-party maps:** Places API (New) is documented for backend use; direct Google calls expose an API key and may be blocked by browser/CORS restrictions. Nominatim's app-specific User-Agent cannot be reliably carried over in a browser and usage is rate-limited; the public OSRM demo has no service guarantee. A provider/adapter/proxy choice is needed before map parity work.
9. **Map renderer/data policy:** no web map implementation or tile provider was found. Choose a browser renderer and confirm attribution/licensing before showing map tiles/routes.
10. **Social auth scope:** Google/Apple buttons render without callbacks; do not silently claim or add those flows as mobile parity without a product decision and OAuth domain/provider setup.
11. **Public profile shape:** the public profile projection includes phone and vehicle information, while the raw user collection is broadly readable by the current rules. Web visibility should preserve intended behavior but must not be mistaken for server-side field protection.

## Source files reviewed

- `config/firebase.ts`, `src/lib/firebase/database.ts`, `src/providers/AuthProvider.tsx`, `src/providers/SessionProvider.tsx`
- `src/lib/firebase/users.ts`, `needs.ts`, `packages.ts`, `requests.ts`, `seatRequests.ts`, `messages.ts`, `ids.ts`, `sanitize.ts`
- `database.rules.json`, `src/types/ride.ts`, `src/types/geo.ts`, `src/types/savedPlace.ts`
- `src/lib/google/config.ts`, `places.ts`, `directions.ts`, `placesErrors.ts`; `src/lib/geo/nominatim.ts`, `routing.ts`
- Auth screens, app/auth route layouts, saved-place storage and generated Convex API declarations

## Approval boundary

This audit is complete. No feature implementation, backend change, RTDB rules change, alternate provider, or proxy has been started. Review the Google/OpenStreetMap browser transport decision and the noted existing RTDB access risks before authorizing the next implementation phase.
