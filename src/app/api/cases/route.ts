import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { staffScopeWhere } from "@/lib/scope";
import { CASE_STATUSES } from "@/lib/constants";
import {
  encodeCursor,
  parsePagingRequest,
  type PageCursor,
} from "@/lib/pagination";

function caseCursorWhere(cursor: PageCursor): Prisma.IncidentReportWhereInput {
  const createdAt = new Date(cursor.createdAt);
  if (cursor.urgent === true) {
    return {
      OR: [
        { needsImmediateHelp: true, createdAt: { lt: createdAt } },
        { needsImmediateHelp: true, createdAt, id: { lt: cursor.id } },
        { needsImmediateHelp: false },
      ],
    };
  }
  return {
    OR: [
      { needsImmediateHelp: false, createdAt: { lt: createdAt } },
      { needsImmediateHelp: false, createdAt, id: { lt: cursor.id } },
    ],
  };
}

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!canManageCases(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "CASE_QUEUE_ACCESS_DENIED",
      resourceType: "IncidentReport",
      resourceId: "queue",
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Case Handler or Administrator role required." },
      { status: 403 }
    );
  }

  const url = new URL(req.url);
  const pagingResult = parsePagingRequest(url);
  if (!pagingResult.ok) {
    return NextResponse.json({ error: pagingResult.error }, { status: 400 });
  }
  const { paging } = pagingResult;

  const rawStatus = url.searchParams.get("status");
  const status = rawStatus && rawStatus !== "ALL" ? rawStatus : null;
  if (status && !(CASE_STATUSES as readonly string[]).includes(status)) {
    return NextResponse.json({ error: "Unknown case status filter." }, { status: 400 });
  }

  if (paging.cursor && typeof paging.cursor.urgent !== "boolean") {
    return NextResponse.json({ error: "Invalid pagination cursor." }, { status: 400 });
  }

  const whereScope = staffScopeWhere(user.role, user.institutionScope);
  const filters: Prisma.IncidentReportWhereInput[] = [whereScope];
  if (status) {
    filters.push({ caseStatus: status });
  }
  if (paging.cursor) {
    filters.push(caseCursorWhere(paging.cursor));
  }
  const listWhere: Prisma.IncidentReportWhereInput = { AND: filters };

  const [reports, handlers, statusRows, urgentCount] = await Promise.all([
    prisma.incidentReport.findMany({
      where: listWhere,
      orderBy: [
        { needsImmediateHelp: "desc" },
        { createdAt: "desc" },
        { id: "desc" },
      ],
      ...(paging.paginated ? { take: paging.limit + 1 } : {}),
      include: {
        reporter: { select: { id: true, name: true, email: true } },
        assignedHandler: { select: { id: true, name: true, role: true } },
        evidence: {
          orderBy: { receivedAt: "asc" },
          select: {
            id: true,
            filename: true,
            mimeType: true,
            sizeBytes: true,
            kind: true,
          },
        },
        safetyReview: {
          include: { reviewer: { select: { id: true, name: true, role: true } } },
        },
        notes: {
          orderBy: { createdAt: "desc" },
          include: {
            author: { select: { id: true, name: true, role: true } },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        role: { in: ["CASE_HANDLER", "SUPER_ADMIN"] },
        ...(user.role === "SUPER_ADMIN"
          ? {}
          : { institutionScope: user.institutionScope }),
      },
      select: { id: true, name: true, role: true },
    }),
    prisma.incidentReport.groupBy({
      by: ["caseStatus"],
      where: whereScope,
      _count: { _all: true },
    }),
    prisma.incidentReport.count({
      where: { AND: [whereScope, { needsImmediateHelp: true }] },
    }),
  ]);

  const byStatus: Record<string, number> = {};
  for (const caseStatus of CASE_STATUSES) {
    byStatus[caseStatus] = 0;
  }
  let scopeTotal = 0;
  for (const row of statusRows) {
    const count = row._count._all;
    byStatus[row.caseStatus] = count;
    scopeTotal += count;
  }

  const counts = {
    total: scopeTotal,
    urgent: urgentCount,
    pending: byStatus.SUBMITTED ?? 0,
    byStatus,
  };
  const total = status ? byStatus[status] ?? 0 : scopeTotal;

  const hasMore = paging.paginated && reports.length > paging.limit;
  const pageReports = hasMore ? reports.slice(0, paging.limit) : reports;
  const last = pageReports[pageReports.length - 1];
  const nextCursor =
    hasMore && last
      ? encodeCursor({
          createdAt: last.createdAt.toISOString(),
          id: last.id,
          urgent: last.needsImmediateHelp,
        })
      : null;

  const cases = pageReports.map((r) => ({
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
    priority: r.priority,
    evidenceNote: r.evidenceNote,
    hasEvidenceFile: r.evidence.length > 0,
    evidenceCount: r.evidence.length,
    evidenceFiles: r.evidence.map((e) => ({
      id: e.id,
      filename: e.filename,
      mimeType: e.mimeType,
      sizeBytes: e.sizeBytes,
      kind: e.kind,
    })),
    caseStatus: r.caseStatus,
    institutionScope: r.institutionScope,
    isSyntheticDemo: r.isSyntheticDemo,
    assignedHandlerId: r.assignedHandlerId,
    assignedHandler: r.assignedHandler,
    safetyReview: r.safetyReview
      ? {
          ...r.safetyReview,
          riskFactors: JSON.parse(r.safetyReview.riskFactorsJson) as string[],
          riskFactorsJson: undefined,
        }
      : null,
    reporter:
      !r.reporterId
        ? null
        : r.confidentialityMode === "CONFIDENTIAL_MINIMAL"
        ? { id: "REDACTED", name: "Confidential Reporter (Minimized)", email: null }
        : r.reporter,
    notes: r.notes,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));

  return NextResponse.json({ cases, handlers, total, nextCursor, counts });
}
