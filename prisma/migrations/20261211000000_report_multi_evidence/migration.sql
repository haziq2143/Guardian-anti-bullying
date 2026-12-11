-- Multi-file evidence for incident reports.
-- Legacy single-evidence columns stay in place; existing rows are copied into
-- ReportEvidence so downloads keep working through the new table.

CREATE TABLE "ReportEvidence" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reportId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "storedName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'IMAGE',
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "integrityStatus" TEXT NOT NULL DEFAULT 'VERIFIED_AT_RECEIPT',
    CONSTRAINT "ReportEvidence_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "IncidentReport" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ReportEvidence_storedName_key" ON "ReportEvidence"("storedName");
CREATE INDEX "ReportEvidence_reportId_idx" ON "ReportEvidence"("reportId");

-- Backfill: each legacy evidence column set becomes one ReportEvidence row.
INSERT INTO "ReportEvidence" ("id", "reportId", "filename", "storedName", "mimeType", "sizeBytes", "sha256", "kind", "receivedAt", "integrityStatus")
SELECT
    lower(hex(randomblob(8))) || '-' || lower(hex(randomblob(4))) || '-4' || substr(lower(hex(randomblob(3))), 2) || '-a' || substr(lower(hex(randomblob(3))), 2) || '-' || lower(hex(randomblob(8))),
    "id",
    "evidenceFilename",
    "evidenceStoredName",
    COALESCE("evidenceMimeType", 'application/octet-stream'),
    COALESCE("evidenceSizeBytes", 0),
    COALESCE("evidenceSha256", ''),
    CASE
        WHEN COALESCE("evidenceMimeType", '') LIKE 'image/%' THEN 'IMAGE'
        ELSE 'DOCUMENT'
    END,
    COALESCE("evidenceReceivedAt", CURRENT_TIMESTAMP),
    COALESCE(NULLIF("evidenceIntegrityStatus", ''), 'VERIFIED_AT_RECEIPT')
FROM "IncidentReport"
WHERE "evidenceStoredName" IS NOT NULL;
