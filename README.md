# GUARDIAN — Anti-Bullying & Community Protection Platform

> **IT Competition 2026 (Web Development) — Politeknik Negeri Indramayu**  
> **Tema Utama:** *Empowering Innovation Through Technology*  
> **Subtema:** **Pelayanan Publik** *(turut mendukung Pendidikan & Literasi keselamatan komunitas)*

GUARDIAN is a full-stack community safety, bullying prevention, confidential/anonymous incident reporting, case triage, recovery support, and verified nearby SOS alerting web application built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Prisma ORM**, **SQLite / PostgreSQL-ready**, and **Leaflet / OpenStreetMap**.

Every account is an **Anggota GUARDIAN (GUARDIAN Member)**. Being a responder, prevention volunteer, or education expert is an optional, administrator-verified capability layered on top of membership — never a separate registration path. Members can always send their own SOS and submit reports, including while they are verified responders.

### Daftar Isi

- [Delapan Modul Perlindungan Terintegrasi](#eight-integrated-protection-modules)
- [Model Keanggotaan & Kapabilitas Responder](#unified-membership--responder-capability-model)
- [Setup Lokal & Instalasi](#local-setup--installation)
- [Alur Kerja Tim](#team-workflow)
- [Akun Demo Lomba](#seeded-competition-demo-accounts)
- [Alur Demo Lomba](#competition-demo-flow-synthetic-data-scenario)

### Dokumentasi

| Dokumen | Isi |
| --- | --- |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Stack, model data, matriks otorisasi, state machine SOS, dan batas keamanan |
| [PRD.md](./PRD.md) | Kebutuhan produk, persona, dan lingkup rilis |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Alur branch, Pull Request, dan review tim |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Panduan deploy VPS (SQLite + Caddy) atau serverless (Postgres + S3) |
| [docs/QA_FAILURE_SCENARIOS.md](./docs/QA_FAILURE_SCENARIOS.md) | Skenario kegagalan yang diuji untuk Safe Zone dan safeguarding |

---

## Eight Integrated Protection Modules

1. **GUARDIAN Pulse — Anti-Coercion SOS & Nearby Community Protection (`/sos`, `/responder`, `/settings`)**
   - Two clearly separated tiers: **SOS NOW** (immediate physical threat) and **HELP ALERT** (urgent safety assistance / accompaniment), plus installable **PWA Manifest** (`/manifest.webmanifest` with 1-tap `Quick SOS` home-screen shortcut).
   - **3-Layer Anti-Coercion Protection:**
     - *Layer 1 (Zero-Touch Dead-Man's Switch):* **Safety Check-In Timer** (`/api/sos/check-in`) auto-escalates an SOS on the server using last recorded coordinates if overdue without confirmation — even if the phone is taken or powered off.
     - *Layer 2 (Discreet Triggers):* **Camouflage Study Notes Mode + 5-Tap Discreet Trigger** and optional **Shake-to-SOS** (`DeviceMotionEvent`) fire Silent SOS with zero flash and zero audio.
     - *Layer 3 (Server-Enforced Asymmetric Duress PIN):* Optional **Safe PIN** & **Duress PIN** in `/settings`. Entering Duress PIN shows a convincing `CANCELLED` screen on the victim's phone and hides the session from nearby regular members, while silently escalating (`duressActive = true`, 2-hour TTL) for **Trusted Contacts** & **Verified Responders**.
   - **Continuous Live GPS Breadcrumbs & 3-Channel Distribution:** Streams live GPS updates (`PATCH /api/sos/[id]/location`, up to 25 breadcrumbs) while preserving last-known coordinates if signal drops (`signalStale` indicator), distributing simultaneously to: (1) **Trusted Contacts** (1–3 family/local friends with **Remote Rescue Card**: Google Maps, nearest Police/Hospital to the victim's coordinates, and copyable 110/112 dispatch script for *anak rantau*), (2) **Verified Responders** (Haversine geo-dispatch), and (3) **All Opted-In Nearby Regular Members** (coarse area + approximate distance only, 3D safe bystander tips, and `"Saya Siaga Membantu"` acknowledgment — zero special role required).
   - Server-enforced 10-state machine (`CREATED` -> `DISPATCHING` -> `RESPONDER_NOTIFIED` -> `ACCEPTED` -> `ASSISTANCE_IN_PROGRESS` -> `RESOLVED` / `CANCELLED` / `EXPIRED` / `UNANSWERED` / `ESCALATED`), live SSE stream (`/api/sos/stream`) with per-tick session re-verification and automatic 4-second polling fallback, duplicate-active-SOS prevention, atomic concurrent acceptance locking, auto-expiry, and immediate coordinate redaction upon resolution/cancellation/expiry.

2. **Witness Mode — Safe Confidential & Anonymous Reporting (`/report`)**
   - Guided 4-step incident intake covering 7 categories (`PHYSICAL`, `VERBAL`, `PSYCHOLOGICAL`, `SOCIAL_EXCLUSION`, `CYBERBULLYING`, `SEXUAL_HARASSMENT`, `OTHER_SAFETY`), reporter relationship (`SELF`, `WITNESS`, `FAMILY`, `OTHER`), and distinguishing **Interpersonal Conflict** from **Repeated Bullying / Harassment**.
   - Supports `CONFIDENTIAL_IDENTIFIED`, `CONFIDENTIAL_MINIMAL` (minimized reporter identity in staff queue), and `ANONYMOUS` (no account link stored in report, case notes, or audit logs; status follow-up via a hashed one-time access code at `/api/reports/follow-up`).
   - Optional evidence upload (`PNG`, `JPEG`, `WEBP`, `PDF`; up to 5 files, 3 MB each, 10 MB total per report; images auto-compressed client-side) verified via MIME + magic bytes, SHA-256 hashed at receipt, verified on every download, stored outside `public/` (local disk or private S3/R2), and downloadable only via authorized `/api/reports/[id]/evidence?evidenceId=<id>`.

3. **Practical Support Center & Discreet Safety Controls (`/support`)**
   - Situation-filtered trauma-informed guides paired with direct emergency hotlines and clear non-replacement medical/legal disclaimers, plus global **Quick Exit** and **Hide Screen** (`Shift+Esc` / double-`Esc`) controls.

4. **Safe Zone Directory (`/safe-zone`)**
   - Administrator-verified directory of official protection, healthcare, security, and social services with source links and verification dates, community facility suggestion workflow (`/admin/safe-zones`), and external map search with clear non-verification disclaimers.

5. **Recovery Journey (`/recovery`)**
   - Strictly private, voluntary mood check-ins and personal journal notes accessible only to the owning member (exportable as JSON and deletable individually or in full), plus copyable cyberbullying take-down request templates.

6. **GUARDIAN Academy — Prevention Education (`/learn`)**
   - Five audience-tailored article and video collections (*Experiencing Bullying*, *Witnesses & Peers*, *Parents & Supporters*, *Educators & Staff*, *General Community*) with saved completion progress.
   - Members may submit articles for moderation; administrators and approved prevention volunteers or education experts may submit articles and validated YouTube videos embedded via `youtube-nocookie.com`.
   - Prevention volunteer (`/admin/volunteers`) and education expert (`/admin/education/contributors`) are separate administrator-verified capabilities.

7. **Community Network & Support Communities (`/community` & `/communities`)**
   - Members can apply as prevention volunteers or education experts, join scheduled prevention activities (attendance verified by leaders/admins), join active support communities, and propose new local support communities requiring 5 endorsements from other accounts before Super Admin approves creation and appoints a Community Leader separately.

8. **Case Transparency, Pattern Analyzer & Early Warning Insights (`/cases`, `/admin`, `/insights`)**
   - Case Handlers review scoped cases, record mandatory human **Victim Safety Reviews** for third-party reports, assign handlers, record staff-only `INTERNAL_NOTE`s vs reporter-visible `FOLLOW_UP`s, and inspect transparent rule-based pattern grouping (`/api/patterns`) that explicitly **never assigns guilt or ranks individuals**.
   - `SUPER_ADMIN` uses `/admin` for platform-wide responder/volunteer/expert/safe-zone/education/community governance, reviewing SOS abuse reports (`/api/admin/abuse/[id]`), and inspecting audit logs. `COMMUNITY_LEADER` uses `/admin/community` exclusively for their own community's members and activities.
   - Public `/insights` displays strictly de-identified aggregate trends computed from live submissions only with a minimum privacy threshold of `>= 5` (excluding synthetic demo records from public charts), alongside an Annual Transparency Report summary in EN and ID.

---

## Unified Membership & Responder Capability Model

- **Roles:** `User.role` is `MEMBER | CASE_HANDLER | COMMUNITY_LEADER | SUPER_ADMIN`; registration always creates a `MEMBER` in `GENERAL_COMMUNITY`.
- **Optional capability:** `/responder` lets a member apply, accept the ethics and safety protocol, and enter `PENDING`. Only an administrator can move the separate `ResponderProfile` to `VERIFIED`; `REJECTED` and `SUSPENDED` profiles are never dispatchable and can be reapplied after rejection.
- **Availability:** the duty toggle exists only for verified capability holders. Pending, rejected, or suspended profiles are forced off-duty by the server.
- **No privilege inversion:** responders keep all member rights (send SOS, submit reports) and may decline a request. Being `VERIFIED` grants alert access, never administrative case access.
- **Coordinates stay private:** victim coordinates are returned only to the accepted responder on that active session. Unverified, off-duty, non-dispatched, and non-participating accounts receive none.
- **Case administration is separate:** `CASE_HANDLER` receives scoped case access and `SUPER_ADMIN` sees all scopes. A Community Leader can manage only their appointed community and has no access to case, evidence, audit, responder-verification, or victim-location data. Institution scope no longer influences SOS dispatch.
- **Community membership:** accounts can join active communities, and proposal endorsers become members on approval. Leaders can manage membership and activities only within their community.

---

## Local Setup & Installation

### Prerequisites
- Node.js 20.9+ (declared in `package.json` `engines`; CI runs on Node.js 22) and npm

### 1. Configure Environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default `.env` variables:
- `DATABASE_URL="file:./dev.db"` (Prisma resolves relative to `prisma/schema.prisma`, creating `prisma/dev.db`)
- `SESSION_SECRET="replace-with-32-plus-char-random-secret-key"`
- `NEXT_PUBLIC_APP_NAME="GUARDIAN"`
- `NEXT_PUBLIC_ENABLE_DEMO_LOGIN="true"` (set to `false` in production to hide the one-click demo role switcher)
- `RESPONDER_SEARCH_RADIUS_KM="10"` (platform-wide geo discovery radius; the effective radius is `min(platform radius, responder.radiusKm)` and the platform value is capped at `50 km`)
- `TRUST_PROXY_HEADERS="false"` (set to `true` only behind a trusted reverse proxy; otherwise `X-Forwarded-For`/`X-Real-IP` are ignored for rate limiting)
- `ENABLE_HSTS="false"` (set to `true` on HTTPS deployments to emit `Strict-Transport-Security`)
- `EVIDENCE_STORAGE="local"` (set to `"s3"` for S3-compatible object storage; requires the `S3_*` variables below)

> **Evidence storage:** uploads are written to `storage/evidence/` by default. For serverless/PaaS deployments set `EVIDENCE_STORAGE="s3"` and provide `S3_BUCKET`, `S3_REGION`, optional `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`. This works with AWS S3, Cloudflare R2, MinIO, or any S3-compatible store. The bucket can stay private: downloads are proxied through the authenticated evidence API, so no public URLs are exposed.

### 2. Install, Push Schema, and Seed Demo Data
```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
```
> **Upgrading an existing database:** for a database created by the previous `prisma db push` setup, run `sqlite3 prisma/dev.db < prisma/migrations/20261210000000_community_governance/migration.sql`, then `npx prisma db push` and `npx prisma generate`. This migration renames legacy institution-admin roles and creates their community records without deleting users or activities. Fresh databases can use the regular `db push` and seed commands above.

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
npm test            # vitest run (28-scenario membership, anti-coercion SOS, privacy, governance & security suite)
npm run test:e2e    # Playwright demo flows (uses isolated prisma/e2e.db)
npm run test:e2e:full # build + Playwright demo flows
npm run build       # next build
npm run db:cleanup  # optional: prune expired sessions & stale rate-limit buckets
```

## Team Workflow

- Catat setiap pekerjaan sebagai GitHub Issue, lalu bagi satu Issue kepada satu penanggung jawab.
- Kerjakan melalui branch dan Pull Request; jangan push langsung ke `main`.
- Minta minimal satu review rekan tim dan tunggu CI lulus sebelum merge.
- Gunakan [panduan kontribusi](./CONTRIBUTING.md), [template bug](./.github/ISSUE_TEMPLATE/bug_report.yml), [template fitur](./.github/ISSUE_TEMPLATE/feature_request.yml), dan [template Pull Request](./.github/pull_request_template.md).
- Maintainer dapat membuat GitHub Project dengan kolom `Backlog`, `Ready`, `In Progress`, `Review`, dan `Done`. Aturan perlindungan branch diatur di GitHub repository settings.
- Jika satu pekerjaan dikerjakan bersama, cantumkan kontributor lain sebagai co-author di pesan commit:

  ```text
  feat: ringkasan perubahan

  Co-authored-by: Nama <email@github.com>
  ```

  GitHub menampilkan co-author pada commit dan Pull Request, asalkan email tersebut terdaftar di akun GitHub kontributor.

> **Deployment:** see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for a VPS + SQLite + Caddy walkthrough, the serverless/Postgres + S3 option, backups, and a post-deploy checklist.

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
| `COMMUNITY_LEADER` | `admin@guardian.local` | Community dashboard for own community activities and membership |
| `SUPER_ADMIN` | `superadmin@guardian.local` | Platform dashboard for global management, responder review, abuse reports, and audits |

---

## Competition Demo Flow (Synthetic Data Scenario)

> **Synthetic Data Disclosure:** The 6 seeded incident reports (`GRD-2026-1001` through `GRD-2026-1006`) are synthetic demonstration records, are visibly badged in `/cases`, and are excluded from public `/insights` trend charts (which only display live de-identified aggregates meeting the minimum privacy threshold of `>= 5`). The seed script also populates verified official Safe Zone entries, upcoming prevention activities, moderated learning articles, and an open community proposal for immediate evaluation.

1. **Unified Registration & Pending Capability (`pending.responder@guardian.local`):** Every account is a member. From `/responder`, apply to become a responder, accept the ethics and safety protocol, and observe `PENDING` status with availability locked off. `/api/responder/alerts` returns `403`, and no SOS coordinates are ever exposed.
2. **Admin Capability Approval (`superadmin@guardian.local`):** Open the platform dashboard at `/admin` -> review the pending capability application platform-wide -> approve it. `ResponderProfile.verificationStatus` becomes `VERIFIED`, availability is unlocked, and `RESPONDER_VERIFIED` is written to `AuditLog`. Rejection keeps the member account intact and allows reapplication later.
3. **Support Community Proposal:** Open `/communities` as a member, submit a proposal, and have five other accounts endorse it. Super Admin can approve the community and appoint its proposer separately from `/admin/community/proposals`.
4. **Geo SOS Lifecycle (`user@guardian.local` -> `responder@guardian.local`):**
   - Open `/sos`, keep the demo coordinates or test **Deny / Manual Landmark**, check the privacy disclosure, and press **SOS NOW**.
   - Dispatch is distance-ranked across all verified + available responders within the effective radius, with no institution filter. Verified responder opens `/responder`, sees the approximate distance and **Accept & View Location** -> Leaflet map renders the active pin only after acceptance.
   - A second verified responder can decline; the requester can resolve. Requester marks **Resolved (Stop Sharing)** -> session enters terminal `RESOLVED`, `locationSharingEndedAt` is recorded, and responder location access closes.
5. **Confidential Reporting & Case Triage (`user@guardian.local` -> `handler@guardian.local`):**
   - Open `/report`, submit a `CONFIDENTIAL_MINIMAL` report with PNG/PDF evidence -> tracking code `GRD-2026-...` issued.
   - Sign in as Case Handler (`/cases`) -> reporter identity shows `Confidential Reporter (Minimized)`, add an `INTERNAL_NOTE` (hidden from reporter) and `FOLLOW_UP` (visible to reporter), and review explainable keyword/area clusters in the Pattern Analyzer.
6. **Auditability (`superadmin@guardian.local`):** Open `/admin` to inspect recorded `SUCCESS`, `DENIED`, and `RATE_LIMITED` security events alongside `/insights` aggregate metrics.
