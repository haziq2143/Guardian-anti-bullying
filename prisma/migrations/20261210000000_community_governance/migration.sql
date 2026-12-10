-- Community governance: community proposals, endorsements, membership, and
-- community-scoped activities. Existing users and activities are preserved.

PRAGMA foreign_keys = OFF;

BEGIN TRANSACTION;

CREATE TABLE "Community" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "proposal" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "leaderId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Community_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "CommunityMembership" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "communityId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "memberRole" TEXT NOT NULL DEFAULT 'MEMBER',
    "joinedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommunityMembership_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CommunityMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "CommunityProposal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "proposerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "proposal" TEXT NOT NULL,
    "communityDecision" TEXT NOT NULL DEFAULT 'PENDING',
    "leaderDecision" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewNote" TEXT NOT NULL DEFAULT '',
    "reviewedAt" DATETIME,
    "communityId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CommunityProposal_proposerId_fkey" FOREIGN KEY ("proposerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CommunityProposal_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CommunityProposal_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "CommunityProposalEndorsement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "proposalId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommunityProposalEndorsement_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "CommunityProposal" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CommunityProposalEndorsement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Community_slug_key" ON "Community"("slug");
CREATE UNIQUE INDEX "Community_scope_key" ON "Community"("scope");
CREATE UNIQUE INDEX "Community_leaderId_key" ON "Community"("leaderId");
CREATE INDEX "Community_status_area_idx" ON "Community"("status", "area");
CREATE UNIQUE INDEX "CommunityMembership_communityId_userId_key" ON "CommunityMembership"("communityId", "userId");
CREATE INDEX "CommunityMembership_userId_joinedAt_idx" ON "CommunityMembership"("userId", "joinedAt");
CREATE UNIQUE INDEX "CommunityProposal_communityId_key" ON "CommunityProposal"("communityId");
CREATE INDEX "CommunityProposal_communityDecision_createdAt_idx" ON "CommunityProposal"("communityDecision", "createdAt");
CREATE INDEX "CommunityProposal_proposerId_communityDecision_idx" ON "CommunityProposal"("proposerId", "communityDecision");
CREATE UNIQUE INDEX "CommunityProposalEndorsement_proposalId_userId_key" ON "CommunityProposalEndorsement"("proposalId", "userId");
CREATE INDEX "CommunityProposalEndorsement_userId_createdAt_idx" ON "CommunityProposalEndorsement"("userId", "createdAt");

ALTER TABLE "PreventionActivity"
ADD COLUMN "communityId" TEXT REFERENCES "Community" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "PreventionActivity_communityId_startsAt_idx" ON "PreventionActivity"("communityId", "startsAt");

-- Preserve each former institution administrator as a Community Leader and
-- create a private legacy community for their existing scope.
INSERT INTO "Community" (
    "id", "name", "slug", "area", "proposal", "scope", "status",
    "leaderId", "createdAt", "updatedAt"
)
SELECT
    'legacy-community-' || "id",
    "name" || ' Community',
    'legacy-' || lower("id"),
    "institutionScope",
    'Migrated from the previous institution-admin community workspace.',
    'legacy:' || "id",
    'ACTIVE',
    "id",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "User"
WHERE "role" = 'INSTITUTION_ADMIN';

INSERT INTO "CommunityMembership" ("id", "communityId", "userId", "memberRole", "joinedAt")
SELECT
    'legacy-membership-' || "id",
    'legacy-community-' || "id",
    "id",
    'LEADER',
    CURRENT_TIMESTAMP
FROM "User"
WHERE "role" = 'INSTITUTION_ADMIN';

UPDATE "PreventionActivity"
SET "communityId" = (
    SELECT "Community"."id"
    FROM "Community"
    WHERE "Community"."area" = "PreventionActivity"."institutionScope"
    ORDER BY "Community"."createdAt", "Community"."id"
    LIMIT 1
)
WHERE "communityId" IS NULL
  AND EXISTS (
      SELECT 1
      FROM "Community"
      WHERE "Community"."area" = "PreventionActivity"."institutionScope"
  );

UPDATE "User"
SET
    "role" = 'COMMUNITY_LEADER',
    "institutionScope" = 'legacy:' || "id"
WHERE "role" = 'INSTITUTION_ADMIN';

COMMIT;

PRAGMA foreign_keys = ON;
