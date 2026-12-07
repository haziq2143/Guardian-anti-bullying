# GUARDIAN — Project Progress & Validation Report

**Last Updated:** 2026-12-07

## Unified Membership & Capability-Based Geo Dispatch (Phase 10)

### What Changed
- **One membership model:** Removed `REGULAR_USER`, `COMMUNITY_RESPONDER`, and `VERIFIED_RESPONDER` account types. `User.role` is now `MEMBER` (default), `CASE_HANDLER`, `INSTITUTION_ADMIN`, or `SUPER_ADMIN`. Registration no longer asks for a community/institution scope and defaults members to `GENERAL_COMMUNITY`.
- **Responder as optional capability:** Added `POST /api/responder/apply` with ethics + safety-protocol acceptance. Applications enter `PENDING`; administrators review platform-wide at `/admin` and set `VERIFIED`, `REJECTED`, or `SUSPENDED`. Rejection preserves membership and allows reapplication. Pending/rejected/suspended profiles are forced off-duty; only verified capability holders can toggle availability.
- **Responders remain members:** Verified responders can still send SOS and submit reports, and can decline dispatched requests.
- **Geo-based discovery:** `src/lib/sos-service.ts` now selects verified + available capability holders by Haversine distance, sorted nearest-first, with a configurable platform radius (`RESPONDER_SEARCH_RADIUS_KM`, default `10 km`, capped `50 km`) intersected with each responder's coverage radius. Institution/campus filtering was removed from dispatch.
- **Honest no-responder path:** Missing consented coordinates or zero in-radius matches produce `UNANSWERED` with explicit audit reasons. There is no institution fallback and no coordinate leakage to unverified accounts.
- **Staff access unchanged:** `CASE_HANDLER`, `INSTITUTION_ADMIN`, and `SUPER_ADMIN` retain scoped case administration through `canStaffAccessScope()` / `staffScopeWhere()`; `GENERAL_COMMUNITY` cases are platform-wide for staff, and `SUPER_ADMIN` sees all scopes.
- **UI & i18n:** `/register` is a single membership path; `/` shows a member responder-status card; `/responder` handles apply, pending, rejected, suspended, verified, duty toggle, and reapplication. EN/ID dictionaries were updated with structural parity and the obsolete account-type copy was removed.
- **Safe migration:** `prisma/migrations/20261207000000_unified_membership/migration.sql` collapses roles, assigns general-community scope, rebuilds `ResponderProfile` with consent timestamps, forces non-verified profiles off-duty, and skips orphaned profiles. Demo users, reports, SOS history, and audit logs are preserved. Backup: `prisma/dev.db.pre-unified-membership.bak`.
- **Demo data:** `prisma/seed.ts` now seeds all demo people as `MEMBER` in `GENERAL_COMMUNITY`; pending and verified responder profiles are represented only in `ResponderProfile`.

### Automated Coverage (`tests/guardian.test.ts`, 12 tests)
Covers unified membership/RBAC, member SOS and reporting, zero responder alerts for ordinary members, PENDING application and unverified coordinate denial, approval/rejection/reapply, verified geo dispatch with distance ordering and radius intersection, no institution filter, decline, responder self-SOS, off-duty no-alert behavior and audit, staff scope separation, evidence/confidentiality/patterns/insights, rate limiting/CSRF/malformed JSON/audit outcomes, SSE capability gating, preferences, and EN/ID dictionary parity.

### Final Verification Commands (Executed After Last Code Edit)
- `sqlite3 prisma/dev.db < prisma/migrations/20261207000000_unified_membership/migration.sql` -> Applied safe unified-membership upgrade; orphaned legacy responder profiles removed.
- `npx prisma generate` -> Prisma client regenerated.
- `npx prisma db push --skip-generate` -> Database schema in sync.
- `npm run db:seed` -> `Seed complete.`
- `npx tsc --noEmit` -> Exit code `0` (0 TypeScript errors).
- `npm test` -> `Test Files 1 passed (1)`, `Tests 12 passed (12)` in `5.33s`.
- `npm run build` -> Exit code `0`, Next.js 15.5.29 production build generated 31 routes + `34.1 kB` middleware.

---

## End-to-End Validation & Security Review Summary

### 1. Features Verified in a Real Browser (`http://localhost:3000`)
- **Public Landing & Responsive Navigation (`/`):** Verified at desktop (`1280x800`) and mobile (`390x844`, `375.2px` content width with zero horizontal overflow, working hamburger menu, `0` console/hydration errors). Verified prominent SOS CTA, clear `SOS NOW` vs `HELP ALERT` explanation, and 5-pillar navigation.
- **Responder Registration & Unverified Gating (`/register`, `/responder`):** Registered two separate responder applicants (`e2e.resp.b@guardian.local`, `e2e.resp.c@guardian.local`) in the browser; confirmed both started in `PENDING` state with `Verification: PENDING` and received HTTP `403` restriction on `/api/responder/alerts`. Post-fix verification also confirmed `pending.responder@guardian.local` renders the HTTP `403` restriction banner immediately on `/responder` load without manual refresh.
- **Administrator Verification & Audit Trail (`/login`, `/admin`):** Signed in as `admin@guardian.local`, approved User B (role upgraded to `VERIFIED_RESPONDER`, `AuditLog` recorded `RESPONDER_VERIFIED`), confirmed User C stayed `PENDING`, and verified inline `Reject` reason input (zero `window.prompt` dialogs).
- **SOS NOW & HELP ALERT Full User Journeys (`/sos`, `/responder`):**
  - Pre-share privacy disclosure checkbox validation tested (`Please acknowledge the pre-share privacy disclosure...`).
  - Live Browser GPS capture verified (`Use Live Browser GPS` resolved without hanging; also verified `Offline Guidance Mode`, `Deny / Manual Landmark`, and `Reset Demo Campus GPS`).
  - `SOS NOW` (GPS `-6.2, 106.8167`) & `HELP ALERT` (`MANUAL_APPROX`, `Library West Exit`) created active sessions (`RESPONDER_NOTIFIED`), blocked unverified User C (`403` + zero alert exposure), dispatched to verified User B (`< 250 m` / `Same scope (GPS unavailable)` with coordinates `null` and caller anonymized pre-accept), rendered interactive Leaflet maps upon acceptance, synced `ACCEPTED` status back to User A, and cleared active alerts / redacted location sharing upon `RESOLVED`.
- **Other Core Pages Inspected in Real Browser:**
  - `/support`: Situation tabs, emergency contacts (`112`, `110`, `SAPA 129`, `118/119`), and non-replacement disclaimer.
  - `/learn`: Interactive scenario completion (`1 / 6` persisted feedback).
  - `/report`: Confidential report form & User A's 6 seeded submissions (`GRD-2026-1001`–`1006`).
  - `/cases`: Case Handler queue, history, and transparent rule-based Pattern Analyzer.
  - `/insights`: De-identified aggregate visualizations and synthetic demo disclosure.

### 2. Features Verified Through Automated Tests & Live Multi-Session HTTP/SSE Script
- **Live 3-Session Simultaneous SSE & Concurrency Script (`verify-live-sse.mjs` against `http://localhost:3000`):**
  - Opened 3 concurrent `/api/sos/stream` connections (`user@guardian.local`, `responder@guardian.local`, `pending.responder@guardian.local`).
  - Confirmed User B's already-open SSE stream received `RESPONDER_NOTIFIED` in real time (pre-accept coordinates `null`), while User C received `0` alerts.
  - Disconnected and reconnected User B's SSE stream and confirmed exact single-session recovery with zero duplicates.
  - Fired concurrent `Promise.all` acceptances from `responder@guardian.local` and `responder2@guardian.local`: exact `[200, 409]` atomic race outcome, followed by immediate `ACCEPTED` delivery on User A's open SSE stream, and automatic alert removal on User B's stream upon `RESOLVED`.
  - Confirmed cross-origin `POST` (`Origin: https://evil.example`) rejected by Next.js middleware with HTTP `403`.
- **Vitest Security & Functional Suite (`tests/guardian.test.ts` — 7 test suites, 18 numbered coverage areas):**
  - Registration, login, session revocation on logout, 6-role RBAC matrix, responder verification gating, full SOS state machine + invalid transitions (`409`), `MANUAL_APPROX`, `OFFLINE_GUIDANCE`, `UNANSWERED`, duplicate active SOS (`409`), TTL `EXPIRED` auto-transition, SOS & Report IDOR (`403` + `AuditLog(DENIED)`), SOS & registration rate limiting (`429`), spoofed `.exe`/MIME upload rejection (`400`), private evidence storage outside `public/` + authorized download headers, `CONFIDENTIAL_MINIMAL` redaction, `INTERNAL_NOTE` isolation from reporters, rule-based pattern analyzer, and security regressions (`isSameOriginMutation`, XFF anti-spoofing, cross-scope admin SOS denial, malformed JSON `400`).

### 3. Scenarios Encountered With Failures or Friction During Validation
- **Single-Tab Sequential vs Simultaneous Browser Contexts:** The interactive browser subagent tested multi-user roles sequentially (signing out cleanly between User A, User B, User C, and Admin). Real-time simultaneous SSE delivery across concurrent open sessions was instead verified via the live multi-connection SSE script (`verify-live-sse.mjs`) against `http://localhost:3000`.
- **First Browser `SOS NOW` Trigger Returned `UNANSWERED` (Expected Geo Behavior, UX Ambiguity Fixed):** Clicking `Use Live Browser GPS` resolved host IP geolocation to `-6.021, 106.0497` (~87 km from Jakarta demo responders at `-6.2, 106.8167` with 5 km radius), causing `dispatchedCount: 0` (`UNANSWERED`). Improved GPS capture feedback to display captured coordinates explicitly and added timeout handling.
- **Navbar Right-Side Micro-Wrap at `1280px`:** Observed on `/admin` during post-fix check (`Sign out` wrapped onto two lines); resolved afterward in `Navbar.tsx` (`shrink-0 whitespace-nowrap`, verified by clean build — not visually re-screenshotted post-micro-edit).
- **Edge Runtime Warning in `next build` (Fixed):** `src/lib/security.ts` initially imported `crypto` alongside Edge-executed `middleware.ts`. Extracted Edge-safe `src/lib/csrf.ts`; subsequent `next build` compiled with zero warnings.

### 4. Security Findings Categorized by Severity
- **[High — Fixed] Broken Real-Time SSE Event Contract:** `src/app/api/sos/stream/route.ts` emitted named `event: sos`, while `/sos` and `/responder` used `es.onmessage` and `/sos` read `payload.created` instead of `payload.ownSessions`, silently dropping real-time updates. Fixed to emit standard SSE `data:` payloads matching client listeners.
- **[High — Fixed] Rate-Limit Bypass via Spoofable `X-Forwarded-For` Header:** `/api/auth/register` previously keyed only on raw `x-forwarded-for`. Replaced with `getRateLimitClientKey(req)` (ignoring `x-forwarded-for` unless `TRUST_PROXY_HEADERS=true`) plus per-email throttling.
- **[Medium — Fixed] Cross-Origin CSRF Defense on State-Changing `/api/*` Routes:** Added Edge middleware (`src/middleware.ts` + `src/lib/csrf.ts`) rejecting `POST`/`PUT`/`PATCH`/`DELETE` requests with `Sec-Fetch-Site: cross-site` or `Origin`/`Host` mismatch (`403`).
- **[Medium — Fixed] Pre-Accept Caller Identity Exposure in `/api/responder/alerts`:** Previously exposed `requesterName` to `NOTIFIED` responders before acceptance. Restricted to `"Community Member (Verified Alert)"` until `dispatchStatus === "ACCEPTED"` and location sharing is active.
- **[Medium — Fixed] Cross-Institution Admin Scope on `GET /api/sos/[id]`:** Scoped `INSTITUTION_ADMIN` read access to matching `institutionScope` (`SUPER_ADMIN` remains global).
- **[Low — Fixed] Unhandled Malformed JSON in `POST /api/sos/[id]/abuse` & Arbitrary `targetUserId`:** Added `try/catch` returning `400` and validated/resolved `targetUserId` strictly against SOS participants.
- **[Low — Fixed] Blocking Native `window.prompt` Dialogs:** Replaced prompt dialogs on `/responder` and `/admin` with accessible inline forms.

### 5. Bugs Fixed During Validation
- `src/app/api/sos/stream/route.ts`, `src/app/sos/page.tsx`, `src/app/responder/page.tsx`: Aligned SSE format and snapshot listeners (`ownSessions` & `responderAlerts`), added SSE connection status indicators and disconnect-safe diffing.
- `src/app/sos/page.tsx`: Added `gpsRequestIdRef` + 4.5s geolocation timeout fallback so `Use Live Browser GPS` never hangs indefinitely, explicit coordinate feedback, and an explicit `Offline Guidance Mode` control.
- `src/app/responder/page.tsx`: Wrapped profile/alert `fetch` calls in `try/catch` with transient-abort recovery so `403` restriction banners never drop during redirects.
- `src/components/Navbar.tsx`: Adjusted desktop nav breakpoint to `xl` (`1280px+`) and added `shrink-0 whitespace-nowrap` on links and user/sign-out controls.
- `src/app/admin/page.tsx` & `src/app/responder/page.tsx`: Replaced native `window.prompt` dialogs with inline forms.
- `src/lib/csrf.ts`, `src/lib/security.ts`, `src/middleware.ts`: Isolated Edge-safe CSRF logic from Node `crypto` helpers.

### 6. Remaining Limitations (Competition MVP)
- Responder verification is simulated via an administrator approval workflow without real government ID/KTP document verification.
- Single-node SQLite (`prisma/dev.db`) + local filesystem (`storage/evidence/`) deployment; multi-instance cloud hosting should migrate to PostgreSQL + private object storage (S3/R2).
- SSE real-time updates operate via periodic server snapshot polling inside long-lived streams (`2.5s` interval) rather than Redis pub/sub push.
- File upload & case triage submission UI interactions on `/report` (`FormData`) and `/cases` (`PATCH`) were verified via Vitest API integration tests rather than mutating cases/files inside the browser subagent pass.

### 7. Exact Commands and Latest Verification Results
All executed cleanly after the final code edit (`exit code 0`):
- `sqlite3 prisma/dev.db "DELETE FROM User WHERE email IN ('e2e.resp.b@guardian.local', 'e2e.resp.c@guardian.local'); DELETE FROM SosSession; DELETE FROM RateLimitBucket;"` -> Cleaned temporary E2E records cleanly.
- `npm run db:seed` (`tsx prisma/seed.ts`) -> `Seed complete.` (7 demo accounts across 6 roles, 6 synthetic demo cases).
- `npx tsc --noEmit` -> Exit code `0` (0 TypeScript errors).
- `npm test` (`vitest run`) -> `Test Files 1 passed (1)`, `Tests 7 passed (7)` in `4.99s`.
- `npm run build` (`next build` Next.js 15.5.29) -> Compiled cleanly with **0 warnings**, generated 28 routes + `34.1 kB` Middleware (`34.1 kB`).
- `node ".../scratch/verify-live-sse.mjs"` -> Executed against live `http://localhost:3000` dev server (`exit code 0`), verifying CSRF rejection, 3 simultaneous SSE streams, reconnect recovery, `[200, 409]` concurrent accept race, and resolution cleanup.

---

## Competition-Grade UX & Product Experience Refinement (Phase 8)

### UX Improvements Implemented
1. **Design System & Navigation Architecture (`src/app/globals.css`, `src/app/layout.tsx`, `src/components/Navbar.tsx`, `src/components/Footer.tsx`, `src/components/LoadingSkeleton.tsx`):**
   - Warm protective palette (`#f6f7f5` canvas, deep slate `#0f172a`, deep teal `#0f766e` / `#115e59`, crimson `SOS NOW`, amber `HELP ALERT`), unified keyboard `focus-visible` outline rings, gentle `animate-sos-beacon` pulse reserved strictly for active `SOS NOW` alerts, and reusable `PageSkeleton` loading states across protected and async views.
   - Separated primary navigation from **Role Workspace** strip (`Responder Console`, `Case Triage`, `Admin & Audit`) at `xl:` (`>= 1280px`) and added a sticky mobile quick-safety bottom dock (`SOS Now`, `Report`, `Support`) below `sm` (`< 640px`), ensuring crisp layout across `390x844`, `1024x768`, and `1280x800`.
2. **First-Time Onboarding & Role Dashboards (`src/app/page.tsx`, `src/app/login/page.tsx`, `src/app/register/page.tsx`, `src/components/DemoQuickLogin.tsx`):**
   - Added empathetic **"Not sure where to start? Choose what fits right now"** 4-situation triage cards + 3-step protection summary on `/`, role-aware quick workspace panel, and structured `DemoQuickLogin` with active-account highlighting and judge walkthrough guidance.
   - Upgraded `/login` split security explanation card and added 1-click Jakarta demo campus zone presets (`Main Courtyard`, `Library Commons`, `Engineering Wing`) on `/register`.
3. **Refined SOS Journey (`src/app/sos/page.tsx`):**
   - Added 4-stage visual progress stepper (`1. Alert Created` -> `2. Responders Alerted` -> `3. Helper Accepted` -> `4. Assisting / Safe`), plain-language status explanations (`STATUS_EXPLANATION`), hidden-by-default advanced coordinate editor (`Show / edit exact coordinates`), explicit `tel:` hotline links, and green **Session Termination Confirmation** banner confirming immediate coordinate revocation on Resolve/Cancel.
4. **Focused Responder Workspace (`src/app/responder/page.tsx`):**
   - Added one-click **Duty: Available / Off-Duty** quick toggle button saving directly to `/api/responder/profile`, live SSE status pill, 3-point responder safety protocol banner, left urgency border accent (`SOS NOW` crimson vs `HELP ALERT` amber), pre-accept privacy explanation notice, and structured empty state card.
5. **Polished Secondary Modules (`src/app/report/page.tsx`, `src/app/support/page.tsx`, `src/app/learn/page.tsx`, `src/app/cases/page.tsx`, `src/app/admin/page.tsx`, `src/app/insights/page.tsx`):**
   - Organized Safe Reporting into 3 guided sections (`01 Incident Context`, `02 Time/Location/Evidence`, `03 Confidentiality & Disclosure`) with file KB size preview; added `tel:` click-to-call emergency cards on `/support`; added overall completion progress bar on `/learn`; added KPI badges and outcome filter (`ALL`, `SUCCESS`, `DENIED`, `RATE_LIMITED`) on `/cases` and `/admin`.

### Browser Verification Results (Post-UX Refinement)
- **Desktop (`1280x800`) & (`1024x768`) + Mobile (`390x844`):**
  - Verified `/`, `/register` (campus presets), `/login`, `/admin` (KPI strip + outcome filters), `/sos`, `/responder`, `/report`, `/support`, `/learn`, `/cases`, and `/insights`.
  - Confirmed `SOS NOW` (GPS) and `HELP ALERT` (`MANUAL_APPROX` fallback) full regressions end-to-end across requester & verified responder accounts, Leaflet maps, duty availability toggle, and termination confirmation banner.
  - Confirmed **0 horizontal overflow** across all mobile (`390x844` -> `375.2px` content width), `1024x768`, and `1280x800` viewports, and **0 header overlap** at `1024x768` (`376.14px` gap after brand) and `1280x800` (`193.48px` gap before `SOS Nearby`) after setting primary desktop nav breakpoint to `xl:`.
- **Remaining UX/Demo Limitations:**
  - During Next.js dev mode (`next dev`), rapid redirects occasionally trigger transient dev-chunk aborts or one-time `SyntaxError` on uncached HMR chunk reload (`resolved by navigation/reload`; eliminated in `next build` + `next start` production mode).
  - Multi-user browser testing ran sequentially in a single tab (concurrent 3-session SSE delivery verified via `verify-live-sse.mjs`).
  - Demo campus coordinates remain Jakarta-centered (`-6.2000, 106.8167`) unless overridden in `/sos` or `/register`.

---

## Interaction & Multilingual Experience Overhaul (Phase 9)

### Implemented Changes & Translation Coverage
- **Centralized EN/ID i18n Dictionary (`src/lib/i18n/types.ts`, `src/lib/i18n/en.ts`, `src/lib/i18n/id.ts`, `src/lib/i18n/index.ts`):**
  - Strictly typed parity across **English (`en`)** and **Bahasa Indonesia (`id`)** covering every page (`/`, `/login`, `/register`, `/sos`, `/responder`, `/report`, `/support`, `/learn`, `/cases`, `/admin`, `/insights`, `/settings`), navigation, footer, emergency tiering, all 6 Support Guides, all 5 Prevention Learning Paths, enum labels (`ROLES`, `SOS_STATUSES`, `CASE_STATUSES`, `INCIDENT_CATEGORIES`, `CLASSIFICATION_TYPES`, `AREA_CLUSTERS`, `AUDIT_OUTCOMES`), validation/error notices, and Leaflet popup text (`ScopedSosMap.tsx`).
- **Database Preference Persistence & Settings Page (`prisma/schema.prisma`, `/api/user/preferences`, `/settings`, `src/components/PreferencesProvider.tsx`):**
  - Added `preferredLanguage`, `reducedMotion`, `soundAlertsEnabled`, and `browserNotificationsEnabled` to Prisma `User`, returned on `/api/auth/me`, `/api/auth/login`, `/api/auth/register`, and updated via `PATCH /api/user/preferences` with `AuditLog` (`USER_PREFERENCES_UPDATED`).
  - Guest preferences persist in `localStorage`; authenticated users sync seamlessly to SQLite and restore on login.
  - `/settings` delivers live instant language preview, saved feedback banner & toast, Reduced Motion override (`MotionConfig reducedMotion={reducedMotion ? "always" : "user"}`), real Web Audio alert chime (`src/lib/alerts-feedback.ts`) + browser Notification API permission check wired to live SSE updates, and account/session controls.

### Interaction & Framer Motion Overhaul
- Added `framer-motion` with reusable accessible primitives (`src/components/MotionPrimitives.tsx`): `PageTransition`, `StaggerGrid`, `StaggerCard`, `AnimatedNumber` (live `/api/insights` count-up on `/` and `/insights` + KPI counters on `/admin`), and `ExpandableSection`.
- Added active route `layoutId` pill animations on `Navbar.tsx` and `support/page.tsx`, smooth mobile drawer transitions, `AnimatePresence` toast notification stack, animated SOS 4-stage progress bar (with **zero artificial delay** on emergency dispatch buttons), 4-step animated Safe Reporting wizard (`01 Context -> 02 Evidence -> 03 Confidentiality -> 04 Review & Submit`), and interactive Category filter + hoverable Time-of-Day bars on `/insights`.

### Browser Verification Results (Production `next start` at `http://localhost:3000`)
- **All 5 Required Viewports Tested (`0` horizontal overflow, `0` element overlap, `0` console/hydration errors):**
  - `1440x900` (`/` EN, `/admin` ID)
  - `1280x800` (`/`, `/admin` ID, `/settings`, `/sos`, `/responder`, `/report`, `/support`, `/learn`, `/insights`)
  - `1024x768` (`/admin` in EN & ID)
  - `390x844` (`/`, `/sos`)
  - `375x812` (`/`, `/sos`)
- **Language & SOS Regressions Verified:**
  - Confirmed guest local persistence on `/settings` across `page.reload()`, confirmed DB persistence for `user@guardian.local` across logout/re-login, verified Indonesian UI across routes, verified `SOS NOW` & `HELP ALERT` (`MANUAL_APPROX`) flows in Bahasa Indonesia + verified responder acceptance/resolution, and restored `user@guardian.local` back to default English cleanly.
  - Localized final edge strings spotted during ID audit (`ScopedSosMap` popup text, localized date/time formatting on `/sos`, Step 4 review label on `/report`, and mode labels). *(Note: `/sos` & `/report` final micro-copy edits ran through `tsc`, `vitest`, and `next build` after the browser run.)*

### Remaining Limitations
- Seeded demo account display names in SQLite (`Alya Pratama (Regular User)`, etc.) and seeded synthetic demo incident report descriptions (`GRD-2026-1001`–`1006`) remain stored as English seed database content.
- Internal enum/action log tokens in AuditLog (`USER_PREFERENCES_UPDATED`, `RESPONDER_VERIFIED`) remain technical English identifiers for audit consistency.

### Final Verification Commands (Executed After Last Code Edit)
- `npx tsc --noEmit` -> Exit code `0` (`0` errors).
- `npm test` (`vitest run`) -> `Test Files 1 passed (1)`, `Tests 9 passed (9)` in `5.35s` (Tests `1–18` security/RBAC/SOS/reporting + Test `19` DB preference persistence + Test `20` EN/ID structural dictionary parity).
- `npm run build` (`next build` Next.js 15.5.29) -> Exit code `0`, **0 warnings**, 30 routes (`/settings` + `/api/user/preferences` included) + `34.1 kB` Middleware.
