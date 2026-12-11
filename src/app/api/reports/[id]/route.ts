import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { canStaffAccessScope } from "@/lib/scope";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const report = await prisma.incidentReport.findUnique({
    where: { id },
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      assignedHandler: { select: { id: true, name: true } },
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
      notes: {
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  const isOwner = report.reporterId === user.id;
  const isStaff =
    canManageCases(user.role) &&
    canStaffAccessScope(user.role, user.institutionScope, report.institutionScope);

  if (!isOwner && !isStaff) {
    await logAudit({
      actorId: user.id,
      action: "REPORT_ACCESS_DENIED",
      resourceType: "IncidentReport",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "You do not have permission to view this incident report." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    report: {
      id: report.id,
      trackingCode: report.trackingCode,
      confidentialityMode: report.confidentialityMode,
      category: report.category,
      classificationType: report.classificationType,
      description: report.description,
      approxTime: report.approxTime,
      approxLocation: report.approxLocation,
      areaCluster: report.areaCluster,
      isOngoing: report.isOngoing,
      needsImmediateHelp: report.needsImmediateHelp,
      evidenceNote: report.evidenceNote,
      hasEvidenceFile: report.evidence.length > 0,
      evidenceCount: report.evidence.length,
      evidenceFiles: report.evidence,
      caseStatus: report.caseStatus,
      assignedHandler: report.assignedHandler,
      reporter:
        !report.reporterId
          ? null
          : report.confidentialityMode === "CONFIDENTIAL_MINIMAL" && !isOwner
          ? { id: "REDACTED", name: "Confidential Reporter (Minimized)", email: null }
          : report.reporter,
      notes: isStaff
        ? report.notes
        : report.notes
            .filter((n) => n.noteType !== "INTERNAL_NOTE")
            .map((n) => ({
              id: n.id,
              noteType: n.noteType,
              content: n.content,
              createdAt: n.createdAt,
            })),
      createdAt: report.createdAt,
      updatedAt: report.updatedAt,
    },
  });
}
