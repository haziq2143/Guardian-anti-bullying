import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { canStaffAccessScope } from "@/lib/scope";
import { readEvidence } from "@/lib/evidence-storage";
import crypto from "crypto";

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
  });

  if (!report || !report.evidenceStoredName) {
    return NextResponse.json({ error: "Evidence file not found." }, { status: 404 });
  }

  const isOwner = report.reporterId === user.id;
  const isStaff =
    canManageCases(user.role) &&
    canStaffAccessScope(user.role, user.institutionScope, report.institutionScope);

  if (!isOwner && !isStaff) {
    await logAudit({
      actorId: user.id,
      action: "EVIDENCE_DOWNLOAD_DENIED",
      resourceType: "IncidentReport",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Access denied for report evidence download." },
      { status: 403 }
    );
  }

  try {
    const fileBuffer = await readEvidence(report.evidenceStoredName);
    if (!fileBuffer) {
      return NextResponse.json(
        { error: "Evidence file is unavailable in storage." },
        { status: 404 }
      );
    }
    const actualHash = crypto.createHash("sha256").update(fileBuffer).digest("hex");
    const integrityStatus =
      report.evidenceSha256 && actualHash !== report.evidenceSha256
        ? "MISMATCH"
        : report.evidenceSha256
          ? "VERIFIED"
          : "NOT_RECORDED";
    if (integrityStatus === "MISMATCH") {
      await prisma.incidentReport.update({
        where: { id: report.id },
        data: { evidenceIntegrityStatus: "MISMATCH" },
      });
      await logAudit({
        actorId: user.id,
        action: "EVIDENCE_INTEGRITY_MISMATCH",
        resourceType: "IncidentReport",
        resourceId: report.id,
        outcome: "DENIED",
        metadata: { actualSha256: actualHash, recordedSha256: report.evidenceSha256 },
      });
      return NextResponse.json(
        { error: "Evidence integrity mismatch. This file has been quarantined from download." },
        { status: 409 }
      );
    }

    await logAudit({
      actorId: user.id,
      action: "EVIDENCE_DOWNLOADED",
      resourceType: "IncidentReport",
      resourceId: report.id,
      outcome: "SUCCESS",
    });

    const downloadName = (report.evidenceFilename ?? "evidence").replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": report.evidenceMimeType ?? "application/octet-stream",
        "Content-Disposition": `attachment; filename="${downloadName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Evidence file is unavailable in storage." },
      { status: 404 }
    );
  }
}
