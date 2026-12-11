# GUARDIAN — System Architecture & Security Design

## 1. Environment & Stack Rationale
- **Framework & Language:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Framer Motion.
- **Database & ORM:** Prisma ORM (`@prisma/client`) backed by **SQLite (`prisma/dev.db`)** for zero-credential, single-command local competition reproducibility, with portable relational schema ready for **PostgreSQL** (`provider = "postgresql"`) on serverless/cloud production deployments.
- **Authentication & Sessions:** Password hashing with Node `crypto.scrypt` (random 16-byte CSPRNG salt + `crypto.timingSafeEqual`) + HTTP-only `SameSite=Lax` HMAC-SHA256 signed JWT session tokens (`jose`) paired with a server-side `Session` table for immediate revocation.
- **Real-Time SOS Updates:** Server-Sent Events (`/api/sos/stream`) that re-verify active session & responder verification state on every snapshot tick, paired with a deterministic 4-second polling fallback on `/sos` and `/responder` whenever SSE disconnects.
- **Evidence Storage:** Pluggable storage adapter (`src/lib/evidence-storage.ts`) defaulting to non-public local disk (`storage/evidence/`) and supporting private **S3-compatible object storage** (AWS S3, Cloudflare R2, MinIO, Supabase Storage) when `EVIDENCE_STORAGE="s3"`.
- **Mapping:** Leaflet + OpenStreetMap (`leaflet`, rendered client-side only for authorized recipients during active SOS sessions), with manual landmark (`MANUAL_APPROX`) and offline hotline (`OFFLINE_GUIDANCE`) fallbacks.

---

## 2. Core Data Model & Entities
- `User`: Base membership identity, preferences, optional scrypt-hashed `safePinHash` & `duressPinHash`, and optional Nearby Community Alerts settings (`nearbyAlertsEnabled`, `nearbyBaseLat`, `nearbyBaseLng`, `nearbyRadiusKm`). `role` is `MEMBER` (default), `CASE_HANDLER`, `COMMUNITY_LEADER`, or `SUPER_ADMIN`. `institutionScope` defaults to `GENERAL_COMMUNITY` and is used strictly for staff case routing, never for SOS dispatch or member identity.
- `Session`: Server-persisted revocation table (`id`, `userId`, `expiresAt`).
- `TrustedContact`: Up to 3 mutual/opt-outable GUARDIAN accounts designated by a member (`FAMILY`, `LOCAL_FRIEND`, `PARTNER`, `OTHER`) to receive active SOS/Duress precision coordinates & Remote Rescue tools (even from another city).
- `SafetyCheckIn`: Server-side dead-man's switch timer (`ACTIVE` -> `COMPLETED` | `TRIGGERED` | `CANCELLED`) that auto-escalates an SOS using the last recorded coordinates if overdue without confirmation, and supports Duress PIN on stop.
- `ResponderProfile`: Separate optional capability record (`@unique userId`). `verificationStatus` (`PENDING`, `VERIFIED`, `REJECTED`, `SUSPENDED`), `isAvailable`, `baseLat`, `baseLng`, `radiusKm`, `skillsNote`, plus `appliedAt`, `ethicsAcceptedAt`, and `safetyProtocolAcceptedAt` consent timestamps. No government ID documents are stored. Non-verified profiles are forced `isAvailable=false`.
- `SosSession`, `SosDispatch` & `SosCommunityAck`: `alertType` (`SOS_NOW` | `HELP_ALERT`), 10-state machine, temporary coordinates (`latitude`, `longitude`), live GPS breadcrumb trail (`locationTrailJson`, up to 25 points) & `lastLocationAt` (persists last-known coordinates if signal drops), asymmetric `duressTriggered` + `silentMode` flags, `gpsFallbackMode`, 30-minute `expiresAt` (extended to 120 minutes on Duress), `locationSharingEndedAt`, `acceptedByResponderId`, per-responder dispatch rows (`NOTIFIED`, `ACCEPTED`, `DECLINED`, `UNABLE`, `REVOKED`), and `SosCommunityAck` records from opted-in nearby community members.
- `SosAbuseReport`: Participant-submitted abuse flags (`RESPONDER` | `ALERT`) with `OPEN` / `REVIEWED` moderation status managed by `SUPER_ADMIN` via `/api/admin/abuse/[id]`.
- `IncidentReport`, `ReportEvidence`, `CaseNote` & `VictimSafetyReview`: Confidential/minimal/anonymous structured reporting (7 categories, 6 classification types), reporter relationship (`SELF` | `WITNESS` | `FAMILY` | `OTHER`), up to 5 SHA-256-hashed evidence files per report with per-file receipt hash & integrity verification, tracking code (`GRD-YYYY-XXXXXX`), one-time anonymous follow-up access code hash, staff-only `INTERNAL_NOTE` vs reporter-visible `FOLLOW_UP`, and mandatory human `VictimSafetyReview` workflow for third-party reports.
- `SafeZoneLocation`: Community-suggested and Super Admin-verified support facilities (`PENDING` | `VERIFIED` | `REJECTED`) with source attribution.
- `Community`, `CommunityMembership`, `CommunityProposal` & `CommunityProposalEndorsement`: Member-proposed local support communities requiring 5 endorsements from other accounts before `SUPER_ADMIN` approves creation and separately decides `COMMUNITY_LEADER` appointment.
- `PreventionVolunteerApplication`, `PreventionActivity` & `PreventionActivityParticipant`: Separate prevention volunteer capability, community-scoped published activities, registration, and admin/leader-verified attendance.
- `EducationProgress`, `EducationContributorApplication` & `LearningResource`: Five-audience learning library with progress tracking, separate verified education expert capability, and moderated community articles + safe `youtube-nocookie.com` video embeds.
- `RecoveryEntry`: Strictly user-private voluntary mood check-ins and journals (exportable and deletable by the owner; zero staff/responder access).
- `AuditLog`: Append-only security record of auth events, capability reviews, SOS lifecycle transitions, evidence downloads/mismatches, IDOR rejections, and administrative decisions.
- `RateLimitBucket`: Persistent sliding/fixed-window request counter protecting login (per-email and per-device failed attempts), registration, SOS creation, incident reporting, and anonymous follow-up checks.

### 2.1 Membership vs. Capabilities
Membership and specialized capabilities are strictly orthogonal:

| Concept | Stored in | Grants |
|---|---|---|
| Base Member Identity | `User.role = MEMBER` | SOS, help alert, confidential/anonymous reporting, recovery, learning, joining/proposing communities |
| Responder Capability | `ResponderProfile` | Eligibility to receive nearby SOS alerts **only** when `VERIFIED` + `isAvailable = true` |
| Prevention Volunteer | `PreventionVolunteerApplication` | Eligibility to register for published prevention activities & contribute education resources (never SOS dispatch or case access) |
| Education Expert | `EducationContributorApplication` | Eligibility to submit videos and moderate community learning resources (never SOS dispatch or case access) |
| Community Governance | `User.role = COMMUNITY_LEADER` | Dedicated `/admin/community` workspace limited strictly to their own appointed community's members and activities |
| Case & Platform Admin | `CASE_HANDLER` / `SUPER_ADMIN` | Scoped case triage (`CASE_HANDLER`) or platform-wide administration, capability verification, and audit logs (`SUPER_ADMIN`) |

---

## 3. Role-Based & Resource-Level Authorization Matrix

| Capability | `MEMBER` | `MEMBER` + `PENDING` responder | `MEMBER` + `VERIFIED` responder | `CASE_HANDLER` | `COMMUNITY_LEADER` | `SUPER_ADMIN` |
|---|---|---|---|---|---|---|
| Trigger SOS / Cancel / Resolve own SOS | Yes | Yes | Yes | Yes | Yes | Yes |
| Apply / reapply for responder capability | Yes | Reapply after rejection | Already verified | Yes | Yes | Yes |
| Receive Nearby SOS Alerts & Limited Map | No | **No (403 Blocked)** | Only active dispatched/accepted sessions | No | **No (Strictly Blocked)** | Audit view only |
| Toggle responder availability | No | **No (Forced Off-Duty)** | Yes | No | No | No |
| Verify / Reject / Suspend Responders | No | No | No | No | **No** | Yes (platform-wide) |
| Submit Reports (Confidential / Anonymous) | Yes | Yes | Yes | Yes | Yes | Yes |
| View/Manage Confidential Case Reports & Safety Reviews | No | **No** | **No** | Scoped / Assigned | **No (Strictly Blocked)** | Yes (All Scopes) |
| Manage Own Support Community & Activities | No | No | No | No | Own Community Only | Yes (All Communities) |
| Approve Community Proposals & Appoint Leaders | No | No | No | No | No | Yes (Separate Decisions) |
| View Pattern Analyzer (Rule-Based) | No | No | No | Scoped Patterns | No | Platform Patterns |
| View Audit Logs & Review SOS Abuse Reports | No | No | No | No | **No** | Full Access |
| View Public Insights (Threshold `>= 5` Live) | Aggregate only | Aggregate only | Aggregate only | Detailed Scoped | Aggregate only | Detailed Global |

### 3.1 Geo-Based Dispatch
- Discovery queries `ResponderProfile` for `verificationStatus = VERIFIED`, `isAvailable = true`, excluding the requesting member.
- No role check and no institution/community filter participates in dispatch.
- Candidates are distance-ranked via Haversine, capped at `MAX_DISPATCH_RESPONDERS` (5), using `min(RESPONDER_SEARCH_RADIUS_KM, responder.radiusKm)` (default `10 km`, capped at `50 km`).
- If no consented coordinates exist or nobody matches inside the effective radius, the session transitions honestly to `UNANSWERED` with an audit reason.
- Exact victim coordinates are redacted (`null`) until a verified dispatched responder explicitly accepts the assignment, and are immediately cleared on terminal status or expiry.

---

## 4. SOS State Machine (Server-Enforced)
- `CREATED` -> `DISPATCHING` | `CANCELLED` | `EXPIRED`
- `DISPATCHING` -> `RESPONDER_NOTIFIED` | `UNANSWERED` | `CANCELLED` | `EXPIRED` | `ESCALATED`
- `RESPONDER_NOTIFIED` -> `ACCEPTED` | `UNANSWERED` | `CANCELLED` | `EXPIRED` | `ESCALATED`
- `ACCEPTED` -> `ASSISTANCE_IN_PROGRESS` | `RESOLVED` | `CANCELLED` | `ESCALATED` | `EXPIRED`
- `ASSISTANCE_IN_PROGRESS` -> `RESOLVED` | `CANCELLED` | `ESCALATED` | `EXPIRED`
- `UNANSWERED` -> `DISPATCHING` | `ESCALATED` | `CANCELLED` | `EXPIRED` | `RESOLVED`
- `ESCALATED` -> `ACCEPTED` | `ASSISTANCE_IN_PROGRESS` | `RESOLVED` | `CANCELLED` | `EXPIRED`
- Terminal (`RESOLVED`, `CANCELLED`, `EXPIRED`): zero outgoing transitions; `locationSharingEndedAt` is stamped and coordinates are immediately redacted across all endpoints and SSE snapshots.

---

## 5. Security Boundaries
1. **Zero Public Victim Coordinates:** No unauthenticated or public endpoint exposes SOS coordinates.
2. **Short-Lived Location Access & Live SSE Revocation:** Active SOS defaults to 30-minute TTL (`expiresAt`); SSE re-verifies session and responder status every tick so suspended responders or revoked sessions lose access immediately.
3. **Anonymous Reporting Isolation:** When `confidentialityMode = ANONYMOUS` is selected (even by a signed-in user), `reporterId`, `CaseNote`, and `AuditLog.actorId` store no link to the user account; follow-up uses only a hashed one-time secret access code.
4. **CSRF, CSP & Rate Limiting:** Next.js 16 `src/proxy.ts` enforces same-origin CSRF verification on all mutating `/api/*` requests; `next.config.ts` emits `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`; persistent rate-limit buckets protect auth (per-email & per-device failed attempts), SOS, reporting, and follow-up lookups.
5. **Evidence Upload Isolation & Integrity:** Attachments are validated by MIME allowlist + magic bytes (`PNG`, `JPEG`, `WEBP`, `PDF`; up to 5 files per report, `<= 3 MB` each, `<= 10 MB` total; images auto-compressed client-side before upload), SHA-256 hashed at receipt, stored outside `public/` (local or private S3/R2), verified against stored hash on every download (quarantined with `409` on mismatch), and served with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`. Each report's files live in the `ReportEvidence` table; downloads resolve through `/api/reports/[id]/evidence?evidenceId=<id>` so one report's evidence can never be fetched by guessing an id from another report.
6. **Asymmetric Anti-Coercion & Nearby Privacy Separation:** When a member enters their **Duress PIN** to cancel/resolve an SOS or stop a Check-In Timer, the server masks the session as `CANCELLED` (redacted coordinates, zero chimes) on the victim's device and immediately removes it from the public Nearby Community Alerts feed (blocking perpetrator reconnaissance on regular accounts), while silently keeping it `ESCALATED` with `duressActive = true` and live/last-known GPS breadcrumbs for Trusted Contacts and verified responders. Regular opted-in members on Nearby Community Alerts receive only coarse area labels and approximate distances — never victim identity or exact coordinates.
7. **Honest Non-Overclaim Boundaries:** UI clearly states GUARDIAN complements rather than replaces 112/110/119/SAPA 129 emergency services, explicitly documents that hardware Volume-button triggers while screen-locked belong to a future Native Android Companion (not web browsers), never guarantees absolute anonymity, and never assigns guilt via automated analytics.

---

## 6. Database Migrations
- `prisma/migrations/20261207000000_unified_membership/migration.sql`: Unifies legacy account roles into `MEMBER` and separates `ResponderProfile` capability.
- `prisma/migrations/20261210000000_community_governance/migration.sql`: Replaces legacy `INSTITUTION_ADMIN` with `COMMUNITY_LEADER` and introduces community records, memberships, proposals, and endorsements.
