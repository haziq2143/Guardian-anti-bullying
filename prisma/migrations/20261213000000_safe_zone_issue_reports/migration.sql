-- Safe Zone inaccuracy reporting: community flags for closed, inactive, or changed facilities.

CREATE TABLE IF NOT EXISTS "SafeZoneIssueReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "locationId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "suggestedCorrection" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "reportedById" TEXT,
    "reviewedById" TEXT,
    "reviewNote" TEXT NOT NULL DEFAULT '',
    "reviewedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SafeZoneIssueReport_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "SafeZoneLocation" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SafeZoneIssueReport_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "SafeZoneIssueReport_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "SafeZoneIssueReport_locationId_status_idx" ON "SafeZoneIssueReport"("locationId", "status");
CREATE INDEX IF NOT EXISTS "SafeZoneIssueReport_status_createdAt_idx" ON "SafeZoneIssueReport"("status", "createdAt");
