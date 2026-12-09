# GUARDIAN — Anti-Bullying & Community Protection Platform

GUARDIAN is a full-stack community safety, bullying prevention, confidential incident reporting, case triage, and verified nearby SOS alerting web application built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Prisma ORM**, **SQLite**, and **Leaflet / OpenStreetMap**.

Every account is an **Anggota GUARDIAN (GUARDIAN Member)**. Being a responder is an optional, verified capability layered on top of membership — not an account type, and never a separate registration path. Members can always send their own SOS and submit reports, including while they are verified responders.

---

## Five Integrated Protection Pillars

1. **SOS Nearby (`/sos` & `/responder`)**
   - Two clearly separated tiers: **SOS NOW** (immediate physical threat) and **HELP ALERT** (urgent safety assistance / accompaniment).
   - Captures browser GPS with explicit pre-share privacy acknowledgment, automatic fallback to **Manual Approximate Landmark (`MANUAL_APPROX`)** if GPS is denied/unavailable, and visible offline official emergency contacts (**112**, **110**, **SAPA 129**, **118/119**).
   - Proximity Haversine discovery of **verified + available responder capability holders** sorted by distance, using a configurable platform radius (`RESPONDER_SEARCH_RADIUS_KM`, default `10 km`, capped at `50 km`) intersected with each responder's own coverage radius. No institution/campus filter is applied.
   - Honest fallback: if the member shares no consented coordinates, or no verified available responder is inside the effective radius, the session becomes `UNANSWERED` with clear next-step guidance instead of leaking coordinates to unverified or off-duty accounts.
   - Server-enforced 10-state machine (`CREATED` -> `DISPATCHING` -> `RESPONDER_NOTIFIED` -> `ACCEPTED` -> `ASSISTANCE_IN_PROGRESS` -> `RESOLVED` / `CANCELLED` / `EXPIRED` / `UNANSWERED` / `ESCALATED`), SSE live updates (`/api/sos/stream`), duplicate-active-SOS prevention, atomic concurrent acceptance locking, 30-minute auto-expiry, and immediate coordinate redaction upon resolution/cancellation/expiry.

2. **Safe Confidential Reporting (`/report`)**
   - Guided incident intake covering 7 categories (`PHYSICAL`, `VERBAL`, `PSYCHOLOGICAL`, `SOCIAL_EXCLUSION`, `CYBERBULLYING`, `SEXUAL_HARASSMENT`, `OTHER_SAFETY`) and distinguishing **Interpersonal Conflict** from **Repeated Bullying / Harassment**.
   - Supports `CONFIDENTIAL_IDENTIFIED` and `CONFIDENTIAL_MINIMAL` (minimized reporter identity in staff queue) with explicit non-absolute confidentiality acknowledgment.
   - Optional evidence upload (`PNG`, `JPEG`, `WEBP`, `PDF`, <= 2 MB) verified via MIME + magic bytes and stored outside `public/` under `storage/evidence/`, downloadable only via authorized `/api/reports/[id]/evidence` with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.

3. **Practical Support Center (`/support`)**
   - Situation-filtered trauma-informed guides (physical threat, verbal/psychological/exclusion, cyberbullying, witness/bystander intervention, factual evidence preservation, emergency escalation) paired with direct emergency hotlines and clear non-replacement medical/legal disclaimers.

4. **Prevention & Scenario Education (`/learn`)**
   - Five role-tailored interactive learning paths (*Experiencing Bullying*, *Witnesses & Peers*, *Parents & Supporters*, *Educators & Staff*, *General Community*) with scenario progress persisted in Prisma (`POST /api/education/progress`).

5. **Scoped Case Triage, Rule-Based Pattern Analyzer & Insights (`/cases`, `/admin`, `/insights`)**
   - Case Handlers & Institution Admins review scoped cases, classify conflict vs bullying, assign handlers, record status updates vs staff-only `INTERNAL_NOTE`s, and inspect transparent rule-based pattern grouping (`/api/patterns`) that explicitly **never assigns guilt or ranks individuals**.
   - Admins review platform-wide **Responder Capability Applications** (`PENDING` -> `VERIFIED` / `REJECTED` / `SUSPENDED`) without collecting government citizen IDs, plus SOS Abuse Reports and Security Audit Logs (`/api/admin/audit`).
   - Public `/insights` displays strictly de-identified aggregate statistics explicitly disclosed as combining seeded synthetic demo records with live submissions.

---

## Unified Membership & Responder Capability Model

- **Single identity:** `User.role` is `MEMBER | CASE_HANDLER | INSTITUTION_ADMIN | SUPER_ADMIN`; registration always creates a `MEMBER` in `GENERAL_COMMUNITY`.
- **Optional capability:** `/responder` lets a member apply, accept the ethics and safety protocol, and enter `PENDING`. Only an administrator can move the separate `ResponderProfile` to `VERIFIED`; `REJECTED` and `SUSPENDED` profiles are never dispatchable and can be reapplied after rejection.
- **Availability:** the duty toggle exists only for verified capability holders. Pending, rejected, or suspended profiles are forced off-duty by the server.
- **No privilege inversion:** responders keep all member rights (send SOS, submit reports) and may decline a request. Being `VERIFIED` grants alert access, never administrative case access.
- **Coordinates stay private:** victim coordinates are returned only to the accepted responder on that active session. Unverified, off-duty, non-dispatched, and non-participating accounts receive none.
- **Case administration is separate:** `CASE_HANDLER`, `INSTITUTION_ADMIN`, and `SUPER_ADMIN` keep scoped case access. `GENERAL_COMMUNITY` cases are visible platform-wide to staff where appropriate, and `SUPER_ADMIN` sees all scopes. Institution scope no longer influences SOS dispatch.

---

## Local Setup & Installation

### Prerequisites
- Node.js 20.9+ (verified on Node.js v24.22.0) and npm

### 1. Configure Environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default `.env` variables:
- `DATABASE_URL="file:./dev.db"` (Prisma resolves relative to `prisma/schema.prisma`, creating `prisma/dev.db`)
- `SESSION_SECRET="replace-with-32-plus-char-random-secret-key"`
- `NEXT_PUBLIC_APP_NAME="GUARDIAN"`
- `RESPONDER_SEARCH_RADIUS_KM="10"` (platform-wide geo discovery radius; the effective radius is `min(platform radius, responder.radiusKm)` and the platform value is capped at `50 km`)
- `TRUST_PROXY_HEADERS="false"` (set to `true` only behind a trusted reverse proxy; otherwise `X-Forwarded-For`/`X-Real-IP` are ignored for rate limiting)
- `ENABLE_HSTS="false"` (set to `true` on HTTPS deployments to emit `Strict-Transport-Security`)

> **Evidence storage:** uploads are written to `storage/evidence/` by default. For serverless/PaaS deployments set `EVIDENCE_STORAGE="s3"` and provide `S3_BUCKET`, `S3_REGION`, optional `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`. This works with AWS S3, Cloudflare R2, MinIO, or any S3-compatible store. The bucket can stay private: downloads are proxied through the authenticated evidence API, so no public URLs are exposed.

### 2. Install, Push Schema, and Seed Demo Data
```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
```
> **Upgrading an existing database:** `prisma/migrations/20261207000000_unified_membership/migration.sql` performs the safe unified-membership upgrade (role collapse, general-community scope, responder capability columns, forced off-duty for non-verified profiles, orphan-profile cleanup). Run the SQL with `sqlite3 prisma/dev.db < prisma/migrations/20261207000000_unified_membership/migration.sql`, then `npx prisma db push` to confirm the schema is in sync.

### 3. Run in Development or Production
```bash
npm run dev
# or production build & start:
npm run build
npm run start
```
Open `http://localhost:3000`.

### 4. Verification Commands
```bash
npm run typecheck   # next typegen + tsc --noEmit
npm run lint        # ESLint (Next.js core-web-vitals + TypeScript)
npm test            # vitest run (19-scenario unified membership & security suite)
npm run build       # next build
npm run db:cleanup  # optional: prune expired sessions & stale rate-limit buckets
```

---

## Seeded Competition Demo Accounts

All seeded accounts use the password: **`GuardianDemo2026!`** (and are also available via the one-click **Role Switcher** on `/` and `/login`):

| Membership / Capability | Email | Notes |
| --- | --- | --- |
| `MEMBER` | `user@guardian.local` | Ordinary member in `GENERAL_COMMUNITY`; sends SOS/reports, receives no responder alerts |
| `MEMBER` + `PENDING` responder capability | `pending.responder@guardian.local` | Applicant who accepted the ethics/safety protocol; blocked (`403`) from SOS alerts and forced off-duty |
| `MEMBER` + `VERIFIED` responder capability | `responder@guardian.local` | Verified and available at `-6.2005, 106.8170` (5 km coverage) |
| `MEMBER` + `VERIFIED` responder capability | `responder2@guardian.local` | Second verified responder at `-6.2020, 106.8190` (5 km coverage) |
| `CASE_HANDLER` | `handler@guardian.local` | Scoped case queue, notes, pattern analyzer |
| `INSTITUTION_ADMIN` | `admin@guardian.local` | Platform-wide responder capability review, abuse reports, audit logs |
| `SUPER_ADMIN` | `superadmin@guardian.local` | Global governance across all case scopes |

---

## Competition Demo Flow (Synthetic Data Scenario)

> **Synthetic Data Disclosure:** The 6 seeded incident reports (`GRD-2026-1001` through `GRD-2026-1006`) are synthetic demonstration records and are visibly badged in both `/cases` and `/insights`.

1. **Unified Registration & Pending Capability (`pending.responder@guardian.local`):** Every account is a member. From `/responder`, apply to become a responder, accept the ethics and safety protocol, and observe `PENDING` status with availability locked off. `/api/responder/alerts` returns `403`, and no SOS coordinates are ever exposed.
2. **Admin Capability Approval (`admin@guardian.local`):** Open `/admin` -> review the pending capability application platform-wide -> approve it. `ResponderProfile.verificationStatus` becomes `VERIFIED`, availability is unlocked, and `RESPONDER_VERIFIED` is written to `AuditLog`. Rejection keeps the member account intact and allows reapplication later.
3. **Geo SOS Lifecycle (`user@guardian.local` -> `responder@guardian.local`):**
   - Open `/sos`, keep the demo coordinates or test **Deny / Manual Landmark**, check the privacy disclosure, and press **SOS NOW**.
   - Dispatch is distance-ranked across all verified + available responders within the effective radius, with no institution filter. Verified responder opens `/responder`, sees the approximate distance and **Accept & View Location** -> Leaflet map renders the active pin only after acceptance.
   - A second verified responder can decline; the requester can resolve. Requester marks **Resolved (Stop Sharing)** -> session enters terminal `RESOLVED`, `locationSharingEndedAt` is recorded, and responder location access closes.
4. **Confidential Reporting & Case Triage (`user@guardian.local` -> `handler@guardian.local`):**
   - Open `/report`, submit a `CONFIDENTIAL_MINIMAL` report with PNG/PDF evidence -> tracking code `GRD-2026-...` issued.
   - Sign in as Case Handler (`/cases`) -> reporter identity shows `Confidential Reporter (Minimized)`, add an `INTERNAL_NOTE` (hidden from reporter) and `FOLLOW_UP` (visible to reporter), and review explainable keyword/area clusters in the Pattern Analyzer.
5. **Auditability (`admin@guardian.local`):** Open `/admin` to inspect recorded `SUCCESS`, `DENIED`, and `RATE_LIMITED` security events alongside `/insights` aggregate metrics.
