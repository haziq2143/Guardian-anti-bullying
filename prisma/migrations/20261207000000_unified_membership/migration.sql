-- Unified membership + verified responder capability migration.
--
-- Goals:
--   1. Every account becomes a GUARDIAN Member. Responder status is no longer
--      an account type; it lives only in ResponderProfile.
--   2. Member institutionScope defaults to GENERAL_COMMUNITY. Institution
--      scope is retained only for staff case routing.
--   3. ResponderProfile gains application/consent timestamps and only verified
--      responders may remain available for dispatch.
--
-- Safe for the existing demo database: no user, report, SOS, or audit rows are
-- deleted. Legacy responder profiles that no longer have an owning user are
-- skipped, because a profile without its member cannot be dispatched or read.

PRAGMA foreign_keys = OFF;

BEGIN TRANSACTION;

-- 1. Collapse legacy account types into the single member identity.
UPDATE "User"
SET "role" = 'MEMBER'
WHERE "role" IN ('REGULAR_USER', 'COMMUNITY_RESPONDER', 'VERIFIED_RESPONDER');

-- 2. Members belong to the general community. CAMPUS_MAIN / institution scopes
--    are kept only for staff case administration and historical case routing.
UPDATE "User"
SET "institutionScope" = 'GENERAL_COMMUNITY'
WHERE "role" = 'MEMBER';

-- 3. Rebuild ResponderProfile so appliedAt can be NOT NULL with a default while
--    preserving every existing capability record.
CREATE TABLE "new_ResponderProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "verificationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "verifiedById" TEXT,
    "verifiedAt" DATETIME,
    "rejectionReason" TEXT,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "baseLat" REAL NOT NULL DEFAULT -6.200000,
    "baseLng" REAL NOT NULL DEFAULT 106.816666,
    "radiusKm" REAL NOT NULL DEFAULT 5.0,
    "skillsNote" TEXT NOT NULL DEFAULT '',
    "appliedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ethicsAcceptedAt" DATETIME,
    "safetyProtocolAcceptedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ResponderProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ResponderProfile_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

INSERT INTO "new_ResponderProfile" (
    "id",
    "userId",
    "verificationStatus",
    "verifiedById",
    "verifiedAt",
    "rejectionReason",
    "isAvailable",
    "baseLat",
    "baseLng",
    "radiusKm",
    "skillsNote",
    "appliedAt",
    "ethicsAcceptedAt",
    "safetyProtocolAcceptedAt",
    "createdAt",
    "updatedAt"
)
SELECT
    "id",
    "userId",
    "verificationStatus",
    "verifiedById",
    "verifiedAt",
    "rejectionReason",
    CASE WHEN "verificationStatus" = 'VERIFIED' THEN "isAvailable" ELSE 0 END,
    "baseLat",
    "baseLng",
    "radiusKm",
    "skillsNote",
    COALESCE("createdAt", CURRENT_TIMESTAMP),
    COALESCE("createdAt", CURRENT_TIMESTAMP),
    COALESCE("createdAt", CURRENT_TIMESTAMP),
    COALESCE("createdAt", CURRENT_TIMESTAMP),
    COALESCE("updatedAt", CURRENT_TIMESTAMP)
FROM "ResponderProfile"
WHERE EXISTS (SELECT 1 FROM "User" WHERE "User"."id" = "ResponderProfile"."userId");

DROP TABLE "ResponderProfile";

ALTER TABLE "new_ResponderProfile" RENAME TO "ResponderProfile";

CREATE UNIQUE INDEX "ResponderProfile_userId_key" ON "ResponderProfile"("userId");
CREATE INDEX "ResponderProfile_verificationStatus_isAvailable_idx" ON "ResponderProfile"("verificationStatus", "isAvailable");
CREATE INDEX "ResponderProfile_baseLat_baseLng_idx" ON "ResponderProfile"("baseLat", "baseLng");

COMMIT;

PRAGMA foreign_keys = ON;
