import crypto from "crypto";
import path from "path";
import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createReportSchema } from "@/lib/validation";
import {
  ALLOWED_EVIDENCE_MIME,
  GENERAL_COMMUNITY_SCOPE,
  MAX_EVIDENCE_BYTES,
} from "@/lib/constants";
import { checkRateLimit } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import { getRateLimitClientKey, isSameOriginMutation } from "@/lib/security";
import { newEvidenceStoredName, storeEvidence } from "@/lib/evidence-storage";
import { encodeCursor, parsePagingRequest } from "@/lib/pagination";
import type { Prisma } from "@prisma/client";

function verifyMagicBytes(mime: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  if (mime === "application/pdf") {
    return buf.subarray(0, 4).toString("ascii") === "%PDF";
  }
  if (mime === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function extensionForMime(mime: string): string {
  switch (mime) {
    case "application/pdf":
      return "pdf";
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    default:
      return "bin";
  }
}

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const pagingResult = parsePagingRequest(new URL(req.url));
  if (!pagingResult.ok) {
    return NextResponse.json({ error: pagingResult.error }, { status: 400 });
  }
  const { paging } = pagingResult;

  // Strictly scoped to the authenticated user's own submitted reports.
  const baseWhere: Prisma.IncidentReportWhereInput = { reporterId: user.id };
  const where: Prisma.IncidentReportWhereInput = paging.cursor
    ? {
        ...baseWhere,
        OR: [
          { createdAt: { lt: new Date(paging.cursor.createdAt) } },
          {
            createdAt: new Date(paging.cursor.createdAt),
            id: { lt: paging.cursor.id },
          },
        ],
      }
    : baseWhere;

  const [reports, total] = await Promise.all([
    prisma.incidentReport.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...(paging.paginated ? { take: paging.limit + 1 } : {}),
      include: {
        assignedHandler: { select: { id: true, name: true } },
        notes: {
          where: { noteType: { not: "INTERNAL_NOTE" } },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            noteType: true,
            content: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.incidentReport.count({ where: baseWhere }),
  ]);

  const hasMore = paging.paginated && reports.length > paging.limit;
  const pageReports = hasMore ? reports.slice(0, paging.limit) : reports;
  const last = pageReports[pageReports.length - 1];
  const nextCursor =
    hasMore && last
      ? encodeCursor({
          createdAt: last.createdAt.toISOString(),
          id: last.id,
        })
      : null;

  const safeReports = pageReports.map((r) => ({
    id: r.id,
    trackingCode: r.trackingCode,
    confidentialityMode: r.confidentialityMode,
    reporterRelationship: r.reporterRelationship,
    category: r.category,
    classificationType: r.classificationType,
    description: r.description,
    approxTime: r.approxTime,
    approxLocation: r.approxLocation,
    areaCluster: r.areaCluster,
    isOngoing: r.isOngoing,
    needsImmediateHelp: r.needsImmediateHelp,
    evidenceNote: r.evidenceNote,
    hasEvidenceFile: Boolean(r.evidenceStoredName),
    evidenceFilename: r.evidenceFilename,
    evidenceMimeType: r.evidenceMimeType,
    evidenceSizeBytes: r.evidenceSizeBytes,
    caseStatus: r.caseStatus,
    assignedHandler: r.assignedHandler,
    notes: r.notes,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));

  return NextResponse.json({ reports: safeReports, total, nextCursor });
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin report submission is not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);

  try {
    const rateLimitKey = getRateLimitClientKey(req);
    const rl = await checkRateLimit(`report:create:${rateLimitKey}`, 10, 10 * 60_000);
    if (!rl.allowed) {
      await logAudit({
        actorId: user?.id ?? null,
        action: "REPORT_CREATE_RATE_LIMITED",
        resourceType: "IncidentReport",
        resourceId: rateLimitKey,
        outcome: "RATE_LIMITED",
      });
      return NextResponse.json(
        { error: `Too many report submissions. Please wait ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const contentType = req.headers.get("content-type") ?? "";
    let rawPayload: Record<string, unknown> = {};
    let uploadedFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const payloadStr = form.get("payload");
      if (typeof payloadStr === "string") {
        rawPayload = JSON.parse(payloadStr) as Record<string, unknown>;
      } else {
        rawPayload = {
          category: form.get("category"),
          classificationType: form.get("classificationType") ?? "UNCLASSIFIED",
          description: form.get("description"),
          approxTime: form.get("approxTime"),
          approxLocation: form.get("approxLocation"),
          areaCluster: form.get("areaCluster") ?? "General Community Area",
          isOngoing: form.get("isOngoing") === "true",
          needsImmediateHelp: form.get("needsImmediateHelp") === "true",
          confidentialityMode:
            form.get("confidentialityMode") ?? "CONFIDENTIAL_IDENTIFIED",
          evidenceNote: form.get("evidenceNote") ?? "",
          acknowledgedPrivacyDisclosure:
            form.get("acknowledgedPrivacyDisclosure") === "true",
        };
      }
      const fileEntry = form.get("evidence");
      if (fileEntry && fileEntry instanceof File && fileEntry.size > 0) {
        uploadedFile = fileEntry;
      }
    } else {
      rawPayload = (await req.json()) as Record<string, unknown>;
    }

    const parsed = createReportSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid incident report data." },
        { status: 400 }
      );
    }
    if (!user && parsed.data.confidentialityMode !== "ANONYMOUS") {
      return NextResponse.json(
        { error: "Sign in to submit an identified or confidential report." },
        { status: 401 }
      );
    }

    let evidenceFilename: string | null = null;
    let evidenceStoredName: string | null = null;
    let evidenceMimeType: string | null = null;
    let evidenceSizeBytes: number | null = null;
    let evidenceSha256: string | null = null;
    let evidenceReceivedAt: Date | null = null;

    if (uploadedFile) {
      if (!ALLOWED_EVIDENCE_MIME.has(uploadedFile.type)) {
        return NextResponse.json(
          {
            error:
              "Unsupported evidence file type. Allowed formats: PNG, JPEG, WEBP, or PDF.",
          },
          { status: 400 }
        );
      }

      if (uploadedFile.size > MAX_EVIDENCE_BYTES) {
        return NextResponse.json(
          { error: "Evidence file exceeds the 2 MB maximum upload limit." },
          { status: 400 }
        );
      }

      const fileBuffer = Buffer.from(await uploadedFile.arrayBuffer());
      if (!verifyMagicBytes(uploadedFile.type, fileBuffer)) {
        return NextResponse.json(
          {
            error:
              "Uploaded file content does not match its declared PNG/JPEG/WEBP/PDF format.",
          },
          { status: 400 }
        );
      }

      const ext = extensionForMime(uploadedFile.type);
      const safeStoredName = newEvidenceStoredName(ext);
      evidenceSha256 = crypto.createHash("sha256").update(fileBuffer).digest("hex");
      evidenceReceivedAt = new Date();
      await storeEvidence({
        storedName: safeStoredName,
        bytes: fileBuffer,
        mimeType: uploadedFile.type,
      });

      evidenceFilename = path.basename(uploadedFile.name).slice(0, 120);
      evidenceStoredName = safeStoredName;
      evidenceMimeType = uploadedFile.type;
      evidenceSizeBytes = uploadedFile.size;
    }

    const trackingCode = `GRD-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;
    const anonymousAccessCode =
      parsed.data.confidentialityMode === "ANONYMOUS"
        ? crypto.randomBytes(18).toString("base64url")
        : null;
    const priority = parsed.data.needsImmediateHelp
      ? "CRITICAL"
      : parsed.data.isOngoing
        ? "HIGH"
        : "STANDARD";

    const isAnonymous = parsed.data.confidentialityMode === "ANONYMOUS";

    const created = await prisma.incidentReport.create({
      data: {
        trackingCode,
        reporterId: isAnonymous ? null : user?.id ?? null,
        confidentialityMode: parsed.data.confidentialityMode,
        reporterRelationship: parsed.data.reporterRelationship,
        category: parsed.data.category,
        classificationType: parsed.data.classificationType,
        description: parsed.data.description,
        approxTime: parsed.data.approxTime,
        approxLocation: parsed.data.approxLocation,
        areaCluster: parsed.data.areaCluster,
        isOngoing: parsed.data.isOngoing,
        needsImmediateHelp: parsed.data.needsImmediateHelp,
        evidenceNote: parsed.data.evidenceNote ?? "",
        evidenceFilename,
        evidenceStoredName,
        evidenceMimeType,
        evidenceSizeBytes,
        evidenceSha256,
        evidenceReceivedAt,
        evidenceProcessedAt: evidenceStoredName ? evidenceReceivedAt : null,
        evidenceIntegrityStatus: evidenceSha256 ? "VERIFIED_AT_RECEIPT" : "NOT_APPLICABLE",
        evidenceMetadataStripped: false,
        priority,
        anonymousAccessHash: anonymousAccessCode
          ? crypto.createHash("sha256").update(anonymousAccessCode).digest("hex")
          : null,
        caseStatus: "SUBMITTED",
        institutionScope: isAnonymous
          ? GENERAL_COMMUNITY_SCOPE
          : user?.institutionScope ?? GENERAL_COMMUNITY_SCOPE,
        isSyntheticDemo: false,
      },
    });

    if (user && !isAnonymous) {
      await prisma.caseNote.create({
        data: {
          reportId: created.id,
          authorId: user.id,
          noteType: "STATUS_CHANGE",
          content: `Report submitted (${parsed.data.confidentialityMode === "CONFIDENTIAL_MINIMAL" ? "Confidential minimal identity view" : "Confidential identified"}).`,
        },
      });
    }

    await logAudit({
      actorId: isAnonymous ? null : user?.id ?? null,
      action: "REPORT_CREATED",
      resourceType: "IncidentReport",
      resourceId: created.id,
      outcome: "SUCCESS",
      metadata: {
        trackingCode: created.trackingCode,
        category: created.category,
        hasEvidenceFile: Boolean(created.evidenceStoredName),
        evidenceSha256,
        anonymousSubmission: isAnonymous,
        canManageCasesCaller: !isAnonymous && user ? canManageCases(user.role) : false,
      },
    });

    return NextResponse.json(
      {
        report: {
          id: created.id,
          trackingCode: created.trackingCode,
          caseStatus: created.caseStatus,
          category: created.category,
          confidentialityMode: created.confidentialityMode,
          hasEvidenceFile: Boolean(created.evidenceStoredName),
          anonymousAccessCode,
          createdAt: created.createdAt,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit incident report." },
      { status: 500 }
    );
  }
}
