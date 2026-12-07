# Phase 4: Web Authentication & Core Infrastructure

> **Status update:** The infrastructure in this phase has since been extended with web onboarding and core ride, package, chat, profile, settings, help, and saved-place routes. See [MOBILE_WEB_PARITY.md](./MOBILE_WEB_PARITY.md) for the current route inventory and final verification status. Live Auth/RTDB account verification remains outstanding.

## Implemented

- Added one lazy Firebase Web SDK initializer in `src/lib/firebase/client.ts`. Firebase app, Auth, and RTDB are created on demand in the browser; there is no server-side `window` access.
- Browser Auth uses Firebase's IndexedDB persistence with browser-local persistence fallback. The app observes Firebase auth state once in `AuthProvider` and unsubscribes on unmount.
- Added email/password login, registration, and logout using the mobile app's Firebase Auth methods. Registration keeps the required `driver` / `passenger` role, name constraints, password constraints, display name update, and existing `/users/{uid}/onboardingDraft` path.
- Added reusable RTDB read, write, update, remove, and subscription helpers. Subscriptions return Firebase's unsubscribe callback, writes remove undefined fields, and failures use shared Firebase error mapping.
- Added a protected `/app` foundation route that redirects unauthenticated users to `/login`; it subscribes to the signed-in user's onboarding draft as the RTDB connectivity check.
- Added responsive login and registration pages matching the dark/teal brand palette. Social login buttons and unrelated product features are not present.
- Used the existing `.env.example` browser Firebase config template. A local ignored `.env.local` was populated from the existing Firebase app config; its values are not included in this document or source control.

## Files added or changed

- `src/lib/firebase/client.ts`, `src/lib/firebase/errors.ts`, `src/lib/firebase/sanitize.ts`
- `src/services/auth.ts`, `src/services/rtdb.ts`, `src/services/users.ts`
- `src/providers/AuthProvider.tsx`, `src/hooks/useOnboardingDraft.ts`
- `src/components/auth/AuthLayout.tsx`, `src/components/auth/ProtectedRoute.tsx`
- `src/app/page.tsx`, `src/app/login/page.tsx`, `src/app/register/page.tsx`, `src/app/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`
- `PHASE4_IMPLEMENTATION.md`

No React Native source, backend code, database rules, or RTDB structures were modified.

## Verification

- `tsc --noEmit`: passed.
- ESLint: passed.
- Next production build: passed with `next build --webpack`. The default Turbopack build could not start its CSS worker because this Windows host resolves child `node` processes through an inactive nvm shim; Webpack completed the same production build successfully.
- Browser check: login and registration pages rendered. Visiting `/app` without a signed-in session redirected to `/login`. Empty registration submission showed the expected name validation error and did not contact Firebase.
- Live registration, existing-user login, refresh persistence, logout, and authenticated RTDB read were not exercised. They require a disposable Firebase Auth account or a user-supplied test account session. No test account was created and no external Firebase data was written. RTDB rules require authentication, so an unauthenticated browser cannot confirm an authorized read.

## Remaining verification before Phase 4 is considered fully verified

Run the live Auth and RTDB flow with an approved disposable account: create account, confirm the draft at `/users/{uid}/onboardingDraft`, refresh, log out, confirm `/app` redirects to `/login`, then remove the disposable account and draft. The registration page presents the existing Terms & Privacy agreement notice; submitting the completed form is the account-creation action. Do not use production user data for this check.

## Notes and risks

- The current `/app` route is an infrastructure verification surface only. It is not an implementation of onboarding, rides, packages, or chat.
- Firebase browser configuration is client-visible by Firebase design. Keep service-account keys and other server secrets out of `NEXT_PUBLIC_*` variables.
- A browser session is managed by Firebase's client SDK. Server components cannot independently authorize protected data; future private server routes would need a separately reviewed server-session design.
