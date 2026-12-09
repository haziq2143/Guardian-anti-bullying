# GUARDIAN — System Architecture & Security Design

## 1. Environment & Stack Rationale (Phase 1 Decision)
- **Framework & Language:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4.
- **Database & ORM:** Prisma ORM backed by **SQLite (`prisma/dev.db`)** for zero-credential, single-command local competition reproducibility.
  - *PostgreSQL Note:* Local inspection verified PostgreSQL 18 on `:5432` requires superuser credentials not stored in the workspace and Docker Desktop daemon is stopped. Prisma schema is designed with portable relational types and can target PostgreSQL in production by updating `provider = "postgresql"` and `DATABASE_URL` in `.env`.
- **Authentication & Sessions:** Password hashing with Node `crypto.scrypt` (`bcryptjs` fallback-free native CSPRNG salt) + HTTP-only `SameSite=Lax` HMAC-SHA256 signed session tokens (`jose`) paired with a server-side `Session` table for immediate revocation.
- **Real-Time SOS Updates:** Server-Sent Events (`/api/sos/stream`) combined with deterministic polling fallback on active SOS & Responder views.
- **Mapping:** Leaflet + OpenStreetMap (`leaflet`, rendered client-side only for authorized recipients during active SOS sessions), with full offline/GPS-denied landmark and emergency-contact fallback.

---

## 2. Core Data Model & Entities
- `User`: Account credentials and membership identity. `role` is `MEMBER` (default), `CASE_HANDLER`, `INSTITUTION_ADMIN`, or `SUPER_ADMIN`. `institutionScope` defaults to `GENERAL_COMMUNITY` and is retained only for staff case routing, never for SOS dispatch.
- `Session`: Server-persisted revocation table (`id`, `userId`, `expiresAt`).
- `ResponderProfile`: Separate optional capability record, one per user (`@unique userId`). `verificationStatus` (`PENDING`, `VERIFIED`, `REJECTED`, `SUSPENDED`), `isAvailable`, `baseLat`, `baseLng`, `radiusKm`, `skillsNote`, plus `appliedAt`, `ethicsAcceptedAt`, and `safetyProtocolAcceptedAt` consent timestamps. No government ID documents are stored. Pending/rejected/suspended profiles are forced `isAvailable=false`; approval sets it true.
- `SosSession`: `alertType` (`SOS_NOW` | `HELP_ALERT`), `status`, temporary coordinates (`latitude`, `longitude`), `gpsFallbackMode`, `expiresAt`, `locationSharingEndedAt`, `acceptedByResponderId`.
- `SosDispatch`: Links notified capability holders to a specific active `SosSession` with `approxDistanceMeters` and dispatch response state (`NOTIFIED`, `ACCEPTED`, `DECLINED`, `UNABLE`, `REVOKED`).
- `SosAbuseReport`: Mechanism to flag abusive responders or suspicious SOS misuse.
- `IncidentReport` & `CaseNote`: Confidential structured reporting (`PHYSICAL`, `VERBAL`, `PSYCHOLOGICAL`, `SOCIAL_EXCLUSION`, `CYBERBULLYING`, `SEXUAL_HARASSMENT`, `OTHER_SAFETY`), `classificationType` distinguishing ordinary conflict from repeated bullying/harassment/immediate threats, validated attachment metadata, tracking code (`GRD-2026-XXXX`), `caseStatus`, `assignedHandlerId`, `institutionScope`.
- `EducationProgress`: Scenario completion per learning path (`victim`, `witness`, `parent`, `educator`, `community`).
- `AuditLog`: Immutable append-only record of auth events, responder applications/approvals, SOS lifecycle transitions and dispatch/no-dispatch reasons, location views/denials, IDOR rejections, report submissions, and case updates.
- `RateLimitBucket`: Persistent sliding-window request counter protecting SOS creation, report submission, and login endpoints.

### 2.1 Membership vs. Capability
Membership and responder capability are orthogonal:

| Concept | Stored in | Grants |
|---|---|---|
| Member identity | `User.role = MEMBER` | SOS, help alert, reporting, education, witness support |
| Responder capability | `ResponderProfile` | Eligibility to receive nearby alerts **only** when `VERIFIED` + available |
| Case administration | `User.role` + `institutionScope` | Scoped case review, notes, patterns, audit, capability review |

A verified responder is still a member and may send SOS. The server derives capabilities with `buildMemberCapabilities()` instead of storing a second account type.

---

## 3. Role-Based & Resource-Level Authorization Matrix

| Capability | `MEMBER` | `MEMBER` + `PENDING` capability | `MEMBER` + `VERIFIED` capability | `CASE_HANDLER` | `INSTITUTION_ADMIN` | `SUPER_ADMIN` |
|---|---|---|---|---|---|---|
| Trigger SOS / Cancel / Resolve own SOS | Yes | Yes | Yes | Yes | Yes | Yes |
| Apply / reapply for responder capability | Yes | Reapply only after rejection | Already verified | Yes | Yes | Yes |
| Receive Nearby SOS Alerts & Limited Map | No | **No (Strictly Blocked)** | Only active dispatched/accepted sessions | No | Escalation summary/audit | Audit view |
| Toggle responder availability | No | **No (Forced Off-Duty)** | Yes | No | No | No |
| Verify / Reject / Suspend Responder Capability | No | No | No | No | Yes (platform-wide) | Yes (platform-wide) |
| Submit Incident Report & View Own Tracking Status | Yes | Yes | Yes | Yes | Yes | Yes |
| View/Manage Assigned Confidential Case Reports | No | **No (Strictly Blocked)** | **No (Strictly Blocked)** | Scoped / Assigned | Scoped Institution | Yes |
| View Pattern Analyzer (Rule-Based) | Non-identifying trends only | Non-identifying trends only | Non-identifying trends only | Scoped Patterns | Scoped Patterns | Platform Patterns |
| View Audit Logs | No | No | No | Case-specific history | Scoped Audit Logs | Full Audit Logs |
| View Community Insights (De-identified) | Yes | Yes | Yes | Yes | Yes | Yes |

### 3.1 Geo-Based Dispatch
- Discovery queries `ResponderProfile` for `verificationStatus = VERIFIED`, `isAvailable = true`, excluding the requesting member.
- No role check and no institution/campus filter participates in dispatch.
- Each candidate must have valid base coordinates. Distance uses the Haversine formula and candidates are sorted ascending by distance, capped at `MAX_DISPATCH_RESPONDERS` (5).
- Effective radius is `min(RESPONDER_SEARCH_RADIUS_KM, responder.radiusKm)`. The platform value defaults to `10 km` and is capped at `50 km`.
- If the member has no consented coordinates, or nobody matches, the session transitions to `UNANSWERED` with an audit reason (`NO_CONSENTED_COORDINATES_FOR_GEO_DISCOVERY` or `NO_VERIFIED_AVAILABLE_RESPONDER_IN_RADIUS`). There is no legacy institution fallback.
- SSE snapshots and `/api/responder/alerts` gate alert payloads on verified capability + active dispatch; coordinates remain `null` until the responder accepts.

---

## 4. SOS State Machine (Server-Enforced)
- `CREATED` -> `DISPATCHING` | `CANCELLED` | `EXPIRED`
- `DISPATCHING` -> `RESPONDER_NOTIFIED` | `UNANSWERED` | `CANCELLED` | `EXPIRED` | `ESCALATED`
- `RESPONDER_NOTIFIED` -> `ACCEPTED` | `UNANSWERED` | `CANCELLED` | `EXPIRED` | `ESCALATED`
- `ACCEPTED` -> `ASSISTANCE_IN_PROGRESS` | `RESOLVED` | `CANCELLED` | `ESCALATED` | `EXPIRED`
- `ASSISTANCE_IN_PROGRESS` -> `RESOLVED` | `CANCELLED` | `ESCALATED` | `EXPIRED`
- Terminal (`RESOLVED`, `CANCELLED`, `EXPIRED`): No transitions allowed; `locationSharingEndedAt` is stamped and coordinates are immediately redacted from all API responses.

---

## 5. Security Boundaries
1. **Zero Public Victim Coordinates:** No unauthenticated or public map endpoint returns SOS coordinates.
2. **Short-Lived Location Access:** Active SOS defaults to 30-minute TTL (`expiresAt`); coordinates are withheld from `PENDING` responders, un-dispatched responders, other regular users, and anyone once terminal state or expiry is reached.
3. **IDOR & Privilege Escalation Prevention:** Every resource route checks authenticated session + ownership/dispatch/scope in Prisma queries before returning data; denied access attempts return `403` and log `AuditLog(DENIED)`.
4. **Evidence Upload Isolation:** Optional report attachments are validated by strict MIME/extension allowlist (`.png`, `.jpg`, `.webp`, `.pdf`) and size (`<= 2MB`), saved outside `public/` in `storage/evidence/`, and served exclusively via authorized `CASE_HANDLER`/`ADMIN` or original reporter endpoints with `X-Content-Type-Options: nosniff`.
5. **No False Guarantees:** UI explicitly states GUARDIAN does not replace 112/110/119/SAPA 129 emergency services, does not guarantee absolute anonymity where accounts/logs exist, and never declares accused individuals guilty.

---

## 6. Unified Membership Migration
- Migration file: `prisma/migrations/20261207000000_unified_membership/migration.sql`.
- Collapses `REGULAR_USER`, `COMMUNITY_RESPONDER`, and `VERIFIED_RESPONDER` into `MEMBER`, and assigns `GENERAL_COMMUNITY` to member rows.
- Rebuilds `ResponderProfile` with `appliedAt`, `ethicsAcceptedAt`, and `safetyProtocolAcceptedAt`, preserving existing capability rows and forcing non-verified profiles off-duty.
- Skips orphaned legacy profiles whose owning `User` no longer exists, preventing Prisma relation-include failures.
- Does not delete users, reports, SOS sessions, or audit history. Existing `CAMPUS_MAIN` case-routing history remains readable by staff.
- A pre-upgrade backup is stored at `prisma/dev.db.pre-unified-membership.bak`. After applying the SQL, `npx prisma db push` confirms schema sync.
