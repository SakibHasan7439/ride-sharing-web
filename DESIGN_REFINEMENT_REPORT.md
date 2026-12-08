# Jatriya web: design refinement and product upgrade report

Scope: the Next.js 16 / React 19 / Tailwind v4 / Firebase web client in this repository. The stack, Firebase data paths, auth flow, service functions and API contracts are unchanged. No dependencies were added. No database schema was changed.

---

## 1. What was wrong (audit summary)

**Code quality and maintainability**

- Most pages and components were minified onto one or a few very long lines, which made review and edits impractical.
- Many class names referenced utilities and tokens that were never defined in `globals.css`, so parts of the UI rendered unstyled.
- `src/components/ui/` was empty (only `.gitkeep`). Every page hand-rolled its own buttons, inputs, cards and badges, which looked inconsistent.
- `src/hooks/useOnboardingDraft.ts` was dead code (never imported).

**Fake or misleading data**

- `src/lib/firebase/users.ts` invented defaults for every driver: rating 4.8, ETA 6 min, fare 300, 1.5 km, "member since 2024". These appeared in the UI as if they were real.
- Nearby drivers were sorted by that fabricated ETA.

**Functional bugs**

- Place search showed its dropdown permanently and wasn't keyboard or screen-reader accessible.
- The route map recomputed the route on every render (its effect depended on new object references each time) and didn't reinitialize after places were cleared.
- The driver packages page counted the wrong collection for pending join requests.
- Package "joinable" checks were inconsistent between the list and the detail page.
- Optional profile fields couldn't be cleared: RTDB `update()` rejects `undefined`.
- Destructive actions used `window.confirm`, and most async actions gave no success or failure feedback.

**Product and UX gaps**

- No landing page (`/` was a bare redirect), no SEO metadata, no robots/sitemap, no custom 404 or error boundary.
- Arial/system font, a flat visual hierarchy, and weak empty and loading states.
- No password reset or password change, and no way for drivers to edit their vehicle after onboarding.
- No unread indicators for messages and no overview of what needs the user's attention.

---

## 2. Completed work

### 2.1 Design system

Defined in `src/app/globals.css` (Tailwind v4 `@theme`) and `src/components/ui/`.

- **Color tokens:** a dark, low-glare palette. `canvas` / `surface` / `surface-2` / `surface-3`, `line` / `line-strong`, `fg` / `fg-muted` / `fg-subtle`, a teal `accent` (plus `accent-strong` and `accent-fg`), and semantic `success`, `warning`, `danger`, `info`. Text tokens were chosen for AA contrast on the surfaces.
- **Typography:** Inter via `next/font` (self-hosted, no layout shift), a tight type scale, and `.tabular` for numbers.
- **Elevation and motion:** `popover` and `dialog` shadows, shimmer skeletons, and short fade/slide transitions. Everything is disabled under `prefers-reduced-motion`.
- **Components:**
  - `Button`: primary, secondary, ghost, danger and link variants; sizes; a loading state.
  - `Card` (header, body, footer), `Badge` / `CountBadge`, `Alert`, `Avatar`.
  - `Field`, `Input`, `Textarea`, `Select`, with label, hint and error wired through `aria-describedby` and `aria-invalid`.
  - `PasswordInput` (show/hide), `Skeleton` / `ListSkeleton`, `EmptyState`, `PageHeader`.
  - `Tabs`: WAI-ARIA tabs with arrow-key navigation.
  - Toasts (`useToast`, aria-live).
  - Confirm dialogs (`useConfirm`, built on native `<dialog>` with focus trapping and Escape handling).
  - `FullPageLoader`, plus brand `Logo` / `LogoMark` and an SVG favicon.

### 2.2 Pages redesigned

- **Public:**
  - Landing page `/`: hero, a clearly labelled example package, how it works for each role, features, CTA, footer. Signed-in users are still redirected to `/app`, as before.
  - `/login`, `/register`, `/forgot-password` (new): split auth layout.
  - Custom 404.
- **Onboarding** (role → vehicle type → personal → vehicle): shared frame with progress, consistent step counts (driver 4, passenger 2), a sign-out option, and choice cards.
- **App shell:**
  - Sidebar navigation with live attention badges, a role-specific quick action, and a user card.
  - Mobile drawer (`<dialog>`), skip link, and route fade-in.
- **App pages:**
  - Home: separate passenger and driver dashboards. Driver stats are computed from real data (live packages, seats filled, join requests, open ride requests), and an "Needs your attention" list sits alongside.
  - Ride requests: Active / History tabs.
  - Packages: driver list, a passenger commute search with match-factor chips, package detail, and new/edit with ended, not-owner and not-found states.
  - Messages: conversation list plus a two-pane thread. Includes a participant check, a read-only view when the trip is no longer confirmed, Enter to send, and day separators.
  - Profile: details form and vehicle form.
  - Public profile: no fake rating; a chat link appears only when there's a shared confirmed trip.
  - Saved places: Home/Work slots plus up to 12 destinations.
  - Settings: account links, change password, send a reset link, and sign-out confirmation.
  - Help: FAQ and status glossary.
  - An app-level error boundary.

### 2.3 Features added

All of these use existing Firebase capabilities and none are faked.

| Feature                   | How it works                                                                                                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Forgot password           | `sendPasswordResetEmail`. Doesn't reveal whether an account exists.                                                                                                   |
| Change password           | Re-authenticates with the current password, then calls `updatePassword`.                                                                                              |
| Edit vehicle              | Drivers update make/model, color and plate through the existing `updateUserProfile`.                                                                                  |
| Unread message counts     | Device-local "last seen" timestamps (`src/lib/chat/readState.ts`). Clearly device-local; no backend read receipts.                                                    |
| Attention badges and list | Derived from existing request, seat-request and package data (`useAttention`).                                                                                        |
| Weekday presets           | Mon–Fri, Sun–Thu, Every day, Clear.                                                                                                                                   |
| Place search              | ARIA combobox: saved places, Dhaka presets, Google predictions, current location, full keyboard support.                                                              |
| Route map                 | Dark style, fit to bounds, distance and duration chip, error state. Recomputed only when coordinates change.                                                          |
| SEO                       | Per-route titles (`%s · Jatriya`), description, Open Graph and Twitter tags, `robots.txt`, `sitemap.xml` (uses `NEXT_PUBLIC_SITE_URL`). Private routes are `noindex`. |

### 2.4 Technical, accessibility and reliability improvements

- Pages and components rewritten as readable, typed code. Shared logic moved into hooks: `useAction`, `useSeatAskActions`, `useConversations`, `useAttention`.
- Forms use react-hook-form with zod and `useWatch` (React Compiler-safe). Shared validators live in `src/lib/validation.ts`, and focus moves to the first invalid field.
- Fabricated profile defaults removed. Missing data now shows as "New on Jatriya" or "No ratings yet". Nearby drivers are sorted by real rating, then trips.
- `updateUserProfile` maps `undefined` to `null`, so optional fields can be cleared.
- Every mutation shows a loading state and a success or error toast. Destructive actions use the accessible confirm dialog.
- Accessibility:
  - landmarks and a skip link; labelled icon buttons
  - `aria-current` on navigation; ARIA tabs and combobox
  - visible focus rings, live regions for toasts, errors announced with `role="alert"`
  - reduced-motion support
- Route-level metadata comes from small server `layout.tsx` files, so client pages keep working and titles still render on the server.
- The `/app` and onboarding gates are unchanged in behavior. Client guards are UX only; RTDB rules remain the authorization boundary.
- Secrets: only `NEXT_PUBLIC_*` browser keys are read, as before. `.env.example` was restored with empty values and now includes `NEXT_PUBLIC_SITE_URL`.

---

## 3. Files

**Created**

- `src/components/ui/`:
  - `alert.tsx`, `avatar.tsx`, `badge.tsx`, `button.tsx`, `card.tsx`, `dialog.tsx`, `empty-state.tsx`, `field.tsx`
  - `full-page-loader.tsx`, `page-header.tsx`, `password-input.tsx`, `skeleton.tsx`, `tabs.tsx`, `toast.tsx`
- `src/components/`:
  - `brand/Logo.tsx`, `marketing/SignedInRedirect.tsx`, `app/AppGate.tsx`, `auth/PasswordChecklist.tsx`
  - `onboarding/OnboardingFrame.tsx`, `onboarding/OnboardingStep.tsx`
  - `rides/StatusBadge.tsx`, `rides/RouteText.tsx`, `rides/RideRequestItem.tsx`
  - `packages/SeatAskItem.tsx`, `chat/ConversationList.tsx`
- `src/hooks/`: `useAction.ts`, `useAttention.ts`, `useConversations.ts`, `useSeatAskActions.ts`
- `src/lib/`: `chat/readState.ts`, `format.ts`, `site.ts`, `validation.ts`
- `src/app/`:
  - `forgot-password/page.tsx`, `not-found.tsx`, `robots.ts`, `sitemap.ts`, `icon.svg`, `app/error.tsx`
- Metadata-only `layout.tsx` files:
  - `login`, `register`, `forgot-password`
  - `app/packages`, `app/packages/new`, `app/packages/[id]`, `app/packages/[id]/edit`
  - `app/rides`, `app/chat`, `app/profile`, `app/profile/[id]`, `app/services`, `app/settings`
- `.claude/launch.json` (dev-server preview config)
- This report

**Modified**

- Every page under `src/app/` (landing, auth, onboarding, all `/app` routes) and both layouts
- `src/app/globals.css`, `src/app/layout.tsx`
- `src/components/`:
  - `app/AppShell.tsx`, `auth/AuthLayout.tsx`, `auth/ProtectedRoute.tsx`
  - `map/RouteMap.tsx`, `packages/PackageEditor.tsx`, `packages/WeekdayPicker.tsx`, `places/PlaceSearch.tsx`
- `src/lib/firebase/users.ts`: fake defaults removed; undefined becomes null on update
- `src/lib/google/maps.ts`: bounds types and `fitBounds`
- `src/providers/SessionProvider.tsx`: driver sort order
- `src/services/auth.ts`: `sendPasswordReset`, `changePassword`
- `src/types/ride.ts`: rating, ETA, fare and distance are now optional
- `eslint.config.mjs`: unused-vars rule allows `_`-prefixed names and rest siblings
- `.env.example`: restored, plus `NEXT_PUBLIC_SITE_URL`

**Removed**

- `src/hooks/useOnboardingDraft.ts` (unused)
- `src/components/ui/.gitkeep` (folder now has real files)

Note: `package-lock.json` was already modified before this work started. It only re-hoists the transitive `ajv` package and wasn't touched here.

---

## 4. Verification

| Check                        | Result                                                                                          |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `npx tsc --noEmit`           | Pass, 0 errors                                                                                  |
| `npx eslint .`               | Pass, 0 errors, 0 warnings                                                                      |
| `npx next build` (Turbopack) | Pass. 22 pages generated; 25 route entries including `robots.txt`, `sitemap.xml` and `icon.svg` |
| Automated tests              | None: the project has no test suite or test runner                                              |

Browser checks on the dev server, desktop 1440×900 and mobile 375×812:

- Landing page renders correctly at both widths with no horizontal overflow.
- Login and register: empty submit shows inline errors and focuses the first invalid field (email on login; the role picker on register).
- Forgot-password page and 404 page (served with HTTP 404) render correctly.
- Signed out, `/app/packages` redirects to `/login`.
- Server-rendered titles are correct: `Home · Jatriya`, `Packages · Jatriya`, `Settings · Jatriya`, `Set up your account · Jatriya`, `Log in · Jatriya`, and the landing page title.
- `robots.txt` disallows `/app`, `/onboarding` and `/forgot-password`. `sitemap.xml` is empty until `NEXT_PUBLIC_SITE_URL` is set.
- No console errors other than the expected 404 on the not-found page.

**Signed-in pass (driver test account).** The owner approved a disposable test account on the live Firebase project (`jatriya.qa.driver.20261208@example.com`, driver, bio "QA test account, safe to delete."; the owner typed the password). Results:

- **Sign-up and onboarding:** the account was created, then all four driver steps were completed. Onboarding validation shows inline errors and focuses the first bad field. The name entered at sign-up carries over, and onboarding finishes on `/app`.
- **Pages rendered:** Home (driver stats are real and all 0), Packages, New package, Ride requests (Active/History), Messages, Saved places, Profile, Public profile, Settings and Help. Also checked: a package link and a chat link that don't exist (both show "not found" states), and every tab title.
- **Phone width (375px):** no sideways scrolling. The menu opens as a modal with focus inside, and it navigates and closes.
- **Writes that were tested:**
  - Saved places: set Home, then remove it through the confirm dialog (Escape cancels and returns focus).
  - Profile: save a bio, clear it (persisted; this confirms the undefined→null fix), and add it back.
  - Vehicle: change the color and save.
  - All of these showed success toasts.
- **Checked only as far as validation:** the package editor (publishing is blocked without a route, and focus moves to From, then To), change password (inline errors, focus on Current password), and the sign-out dialog (opens and cancels).
- **Place search:** the Dhaka presets, Google predictions ("Mirpur 10" returned 5 results) and keyboard selection all work.

**Deliberately not done on live data:** publishing a package, sending ride or seat requests, chatting, actually changing the password, and sending a reset email. Real users would see these, or they need a second account. The chat thread page and the request/seat flows with real data are therefore still untested in a browser.

**Fixed during the signed-in pass:**

1. Tab titles under nested layouts (`/app/packages/new`, `/app/packages/[id]`, `.../edit`, `/app/profile/[id]`) lacked the "· Jatriya" suffix. The `app`, `packages`, `packages/[id]` and `profile` layouts now re-declare the title template.
2. Register: the role picker didn't receive focus on an empty submit (RHF can't focus radio groups). It does now.
3. **Sign-up race (in the original code):** Firebase reports the new user before the onboarding draft is saved. Two things followed. The register page sent signed-in users to `/app` right away, and the session loaded the still-empty draft, then wrote it back over the saved one. Onboarding then opened without the chosen role preselected (here it showed "Step 1 of 2" until a reload). The redirect now waits while sign-up is submitting, and on success the role and name go straight into the session draft. _This needs another new sign-up to confirm, which wasn't done._
4. Package editor: the From/To errors appeared, but focus stayed on Publish. Focus now moves to the first invalid place field.
5. Route map: the raw Google error (`ROUTES_COMPUTE_ROUTES: PERMISSION_DENIED`) was shown to users across the bottom of the map, covering a marker. It's now a short top-left chip ("Road route unavailable. Showing start and end points."), with the raw error logged as a console warning.

**Configuration issue found (not code):** the Google Maps browser key in `.env` isn't allowed to call the **Routes API**. Requests fail with `PERMISSION_DENIED` (browser shows 403), so no road route, distance or duration is drawn; markers and Places search still work. Fix: in Google Cloud console, enable the Routes API for the project and add it to that key's API restrictions.

**Test data left in Firebase:** one Auth user and one `users/<uid>` record for the account above. Nothing else (no packages, requests or messages). Delete both in the Firebase console when you're done.

---

## 5. Known limitations and backend work still needed (recommendations, not done)

1. **Remaining manual QA:** test the passenger role, and the multi-account flows (publish a package → a passenger asks to join → accept → confirm → chat; ride request → accept → confirm). Do this ideally against a separate dev Firebase project so real users don't see test data. Re-test sign-up once to confirm the draft-race fix.
1. **Enable the Google Routes API** for the Maps key (see section 4).
1. **RTDB security rules:** `users`, `packages` and `requests` are readable by any signed-in user, and message write rules don't check that the writer is a confirmed participant. The client now hides these cases, but only the rules can enforce them. Tighten them in the Firebase console.
1. **Ratings, ETA and fare:** the UI now shows these only when real values exist. Computing them needs a backend (completed-trip records, a rating flow, a pricing model).
1. **Unread messages:** read state is stored per device. Cross-device unread counts and push or email notifications need a server-side read-receipt field and Cloud Functions / FCM.
1. **Saved places:** stored in `localStorage` only, matching the mobile app. Syncing would need a `users/$uid/savedPlaces` path and rules.
1. **Email change** isn't offered. It needs `verifyBeforeUpdateEmail` plus an update of the email copy in RTDB.
1. **Map fallbacks:** the Nominatim/OSRM fallbacks described in the README aren't implemented in this web client. Google Places and Routes are required.
1. **No automated tests:** recommended next step is Vitest + Testing Library for `lib/` (matching, validation, formatting) and Playwright smoke tests for the auth pages.
1. **Notifications, privacy and safety settings:** the Settings page says these aren't available yet. They need backend support.
