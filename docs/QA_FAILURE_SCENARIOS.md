# QA, Pentest & Failure-Scenario Verification Report

**Branch:** `feat/safe-zone-safeguarding-qa`  
**Scope:** Safe Zone inaccuracy reporting (`ZONE-003` / `ZONE-006`), Safeguarding Protocol (`/safeguarding`), SOS & Safe Zone failure fallbacks, mobile responsiveness (`375x812`), and pragmatic security hardening.

---

## 1. Failure-Scenario & Safety Verification Matrix

| Scenario | Expected Behavior | Verified Implementation & Test Coverage | Status |
| :--- | :--- | :--- | :--- |
| **Safe Zone facility closed / phone inactive / changed details** | Verified members can flag inaccurate facilities; public card shows *Under re-verification*; Super Admin can dismiss or resolve & remove from public directory. | `POST /api/safe-zones/[id]/report-issue`, `PATCH /api/admin/safe-zones/issues/[issueId]`, native `<dialog>` in `src/app/safe-zone/page.tsx`, moderation queue in `src/app/admin/safe-zones/page.tsx`. Verified in Vitest (`tests/safe-zone-and-safeguarding.test.ts` Tests 1-2) and Playwright (`e2e/safe-zone-safeguarding-qa.spec.ts` Test 1). | **PASS** |
| **Safe Zone low-connectivity / offline (`ZONE-006`)** | Previously loaded verified directory remains viewable offline from local storage with an explicit last-updated timestamp banner. | Local cache `"guardian:safe-zone-cache:v1"` in `src/app/safe-zone/page.tsx`. Verified in Playwright (`e2e/safe-zone-safeguarding-qa.spec.ts` Test 3) by aborting `/api/safe-zones` network calls. | **PASS** |
| **SOS browser GPS denied or missing coordinates** | Falls back cleanly to `MANUAL_APPROX` without crashing; server returns `400` if `GPS` mode lacks coordinates, or transitions `MANUAL_APPROX` to honest `UNANSWERED` with `dispatchedCount: 0` and emergency hotline guidance. | `src/app/sos/page.tsx` + `src/lib/sos-service.ts`. Verified in Vitest (`tests/safe-zone-and-safeguarding.test.ts` Test 3) and Playwright (`e2e/safe-zone-safeguarding-qa.spec.ts` Test 3 with mocked `PERMISSION_DENIED`). | **PASS** |
| **SOS out-of-range / no available responders** | Never fakes an incoming responder; transitions to `UNANSWERED` and logs `SOS_NO_ELIGIBLE_RESPONDERS` in `AuditLog`. | `src/lib/sos-service.ts`. Verified in Vitest (`tests/safe-zone-and-safeguarding.test.ts` Test 3). | **PASS** |
| **Browser offline state on `/sos` + static PWA emergency page** | `/sos` immediately surfaces an offline alert banner with `112` / `110` / `119` / `SAPA 129` links and link to `/offline-emergency.html`; `/offline-emergency.html` renders direct `tel:` links without network. | `src/app/sos/page.tsx` + `public/offline-emergency.html` + `public/sw.js`. Verified in Playwright (`e2e/safe-zone-safeguarding-qa.spec.ts` Test 3). | **PASS** |
| **Safeguarding & honest prototype boundaries (`/safeguarding`)** | Documents minor protection, no-auto-family-notification rule, role limits, escalation flow, prototype limits, and Indonesian regulatory baseline with accessible accordion. | `src/app/safeguarding/page.tsx` linked from `Navbar.tsx`, `Footer.tsx`, `support/page.tsx`, and `safe-zone/page.tsx`. Verified in Playwright (`e2e/safe-zone-safeguarding-qa.spec.ts` Test 2). | **PASS** |
| **Mobile viewport (`375x812`) & modal `Esc` safety** | Zero horizontal overflow across core routes; native `<dialog>` fits inside `375px` width; rapid `Esc` closes dialog without triggering double-`Esc` Hide Screen (`DiscreetSafetyControls`). | `src/app/globals.css`, `src/app/safe-zone/page.tsx`, `src/components/DiscreetSafetyControls.tsx`. Verified in Playwright (`e2e/safe-zone-safeguarding-qa.spec.ts` Test 4). | **PASS** |

---

## 2. Security & Pentest Hardening Matrix

| Attack / Edge Case | Defense Verified | Test Coverage | Status |
| :--- | :--- | :--- | :--- |
| **Unauthenticated / forged session / cross-origin / `sec-fetch-site: cross-site`** | Rejected with `401` / `403`; non-`SUPER_ADMIN` blocked on admin queue & moderation with `SAFE_ZONE_ISSUE_REVIEW_ACCESS_DENIED` audit log. | Vitest Test 1, 2, 4 & Playwright Test 5 (`/admin/safe-zones` non-admin guard). | **PASS** |
| **Mass assignment & malformed/oversized inputs** | Zod strict allowlist rejects malformed JSON, `null`/`[]`, whitespace-only details, >600 chars (`400`), and ignores injected `status`/`reportedById`/`reviewedById`. | Vitest Test 4. | **PASS** |
| **Duplicate/race condition & stale-facility flagging** | `$transaction` enforces single `OPEN` report per member (`409`); facilities with missing/`>365`-day `lastVerifiedAt` return `404`. | Vitest Test 1 & 4. | **PASS** |
| **Moderation replay & sibling open-flag cleanup** | `$transaction` `updateMany(..., status: "OPEN")` blocks replay (`409`); suspending a facility closes remaining sibling `OPEN` flags (`RESOLVED`). | Vitest Test 4. | **PASS** |
| **Abuse throttling & audit trail** | 11th report/hour triggers `429` and records `SAFE_ZONE_ISSUE_RATE_LIMITED` (`RATE_LIMITED`) in `AuditLog`. | Vitest Test 4. | **PASS** |
| **XSS / SQLi payloads & poisoned `localStorage` cache** | Escaped safely in React/Prisma; `toSafeHttpUrl` & `sanitizeCachedLocations` block `javascript:` links and tolerate missing fields without crashing (`0` page errors, `0` script dialogs). | Vitest Test 4 & Playwright Test 5. | **PASS** |
| **Stale HTTP caching on public Safe Zone feed** | `GET /api/safe-zones` uses `Cache-Control: no-store` and client fetches with `{ cache: "no-store" }` so newly flagged or removed facilities update immediately. | `src/app/api/safe-zones/route.ts` & `src/app/safe-zone/page.tsx`. | **PASS** |

---

## 3. Automated Verification Commands

- `npm run lint` (`eslint .`): passed (0 errors, 0 warnings).
- `npm run typecheck` (`next typegen && tsc --noEmit`): passed.
- `npm test` (`vitest run`): **33 passed** across 2 test files (`tests/guardian.test.ts`: 29, `tests/safe-zone-and-safeguarding.test.ts`: 4).
- `npm run build` (`next build`): passed (74 routes built).
- `npm run test:e2e` (`npm run e2e:db && playwright test`): **10 passed** (`e2e/demo.spec.ts`: 5, `e2e/safe-zone-safeguarding-qa.spec.ts`: 5).

---

## 4. Anti-Conflict Boundary Check

Changes on `feat/safe-zone-safeguarding-qa` intentionally leave all files touched by `origin/form_pengaduan` (`src/app/report/*`, `src/app/api/reports/*`, `src/app/api/cases/*`, `src/components/CaseManagementWorkspace.tsx`, `src/lib/i18n/*`, `src/lib/constants.ts`, `prisma/seed.ts`, `tests/guardian.test.ts`, `README.md`, `ARCHITECTURE.md`) untouched, and isolate `prisma/schema.prisma` edits to `User` relations and `SafeZoneLocation` / `SafeZoneIssueReport`. Simulated merge via `git merge-tree --write-tree HEAD origin/form_pengaduan` exits `0` with zero conflicts.
