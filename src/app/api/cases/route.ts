import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { staffScopeWhere } from "@/lib/scope";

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

  const whereScope = staffScopeWhere(user.role, user.institutionScope);

  const [reports, handlers] = await Promise.all([
    prisma.incidentReport.findMany({
      where: whereScope,
      orderBy: [{ needsImmediateHelp: "desc" }, { createdAt: "desc" }],
      include: {
        reporter: { select: { id: true, name: true, email: true } },
        assignedHandler: { select: { id: true, name: true, role: true } },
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
        role: { in: ["CASE_HANDLER", "INSTITUTION_ADMIN", "SUPER_ADMIN"] },
        ...(user.role === "SUPER_ADMIN"
          ? {}
          : { institutionScope: user.institutionScope }),
      },
      select: { id: true, name: true, role: true },
    }),
  ]);

  const cases = reports.map((r) => ({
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

  return NextResponse.json({ cases, handlers });
}
