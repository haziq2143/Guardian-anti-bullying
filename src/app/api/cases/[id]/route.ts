import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateCaseSchema } from "@/lib/validation";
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
  if (!canManageCases(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "CASE_VIEW_DENIED",
      resourceType: "IncidentReport",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Case Handler or Administrator role required." },
      { status: 403 }
    );
  }

  const report = await prisma.incidentReport.findUnique({
    where: { id },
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
      notes: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { id: true, name: true, role: true } } },
      },
    },
  });

  if (!report) {
    return NextResponse.json({ error: "Case not found." }, { status: 404 });
  }

  if (
    !canStaffAccessScope(user.role, user.institutionScope, report.institutionScope)
  ) {
    await logAudit({
      actorId: user.id,
      action: "CASE_OUT_OF_SCOPE_DENIED",
      resourceType: "IncidentReport",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Case outside your institution scope." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    caseItem: {
      ...report,
      evidenceStoredName: undefined,
      hasEvidenceFile: report.evidence.length > 0,
      evidenceCount: report.evidence.length,
      evidenceFiles: report.evidence,
      reporter:
        report.confidentialityMode === "CONFIDENTIAL_MINIMAL"
          ? { id: "REDACTED", name: "Confidential Reporter (Minimized)", email: null }
          : report.reporter,
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;

  if (!canManageCases(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "CASE_UPDATE_DENIED",
      resourceType: "IncidentReport",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Case Handler or Administrator role required." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateCaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid case update payload." },
        { status: 400 }
      );
    }

    const existing = await prisma.incidentReport.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Case not found." }, { status: 404 });
    }

    if (
      !canStaffAccessScope(
        user.role,
        user.institutionScope,
        existing.institutionScope
      )
    ) {
      return NextResponse.json(
        { error: "Case outside your institution scope." },
        { status: 403 }
      );
    }

    const updated = await prisma.incidentReport.update({
      where: { id },
      data: {
        caseStatus: parsed.data.caseStatus ?? existing.caseStatus,
        classificationType:
          parsed.data.classificationType ?? existing.classificationType,
        assignedHandlerId:
          parsed.data.assignedHandlerId !== undefined
            ? parsed.data.assignedHandlerId
            : existing.assignedHandlerId,
      },
    });

    const note = await prisma.caseNote.create({
      data: {
        reportId: id,
        authorId: user.id,
        noteType: parsed.data.noteType,
        content: parsed.data.noteContent,
      },
      include: {
        author: { select: { id: true, name: true, role: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action: "CASE_UPDATED",
      resourceType: "IncidentReport",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: {
        previousStatus: existing.caseStatus,
        newStatus: updated.caseStatus,
        classificationType: updated.classificationType,
        noteType: parsed.data.noteType,
      },
    });

    return NextResponse.json({ caseItem: updated, note });
  } catch {
    return NextResponse.json({ error: "Unable to update case." }, { status: 500 });
  }
}
