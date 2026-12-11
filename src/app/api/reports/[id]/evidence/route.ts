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
  const evidenceId = new URL(req.url).searchParams.get("evidenceId");

  const report = await prisma.incidentReport.findUnique({
    where: { id },
    include: {
      evidence: {
        orderBy: { receivedAt: "asc" },
        select: {
          id: true,
          filename: true,
          storedName: true,
          mimeType: true,
          sha256: true,
          integrityStatus: true,
        },
      },
    },
  });

  if (!report || report.evidence.length === 0) {
    return NextResponse.json({ error: "Evidence file not found." }, { status: 404 });
  }

  // evidenceId must resolve inside this report, so one report's evidence can
  // never be fetched by guessing an id from another report.
  const evidence = evidenceId
    ? report.evidence.find((e) => e.id === evidenceId)
    : report.evidence[0];
  if (!evidence) {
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
    const fileBuffer = await readEvidence(evidence.storedName);
    if (!fileBuffer) {
      return NextResponse.json(
        { error: "Evidence file is unavailable in storage." },
        { status: 404 }
      );
    }
    const actualHash = crypto.createHash("sha256").update(fileBuffer).digest("hex");
    const integrityStatus =
      evidence.sha256 && actualHash !== evidence.sha256
        ? "MISMATCH"
        : evidence.sha256
          ? "VERIFIED"
          : "NOT_RECORDED";
    if (integrityStatus === "MISMATCH") {
      await prisma.reportEvidence.update({
        where: { id: evidence.id },
        data: { integrityStatus: "MISMATCH" },
      });
      await logAudit({
        actorId: user.id,
        action: "EVIDENCE_INTEGRITY_MISMATCH",
        resourceType: "IncidentReport",
        resourceId: report.id,
        outcome: "DENIED",
        metadata: {
          evidenceId: evidence.id,
          actualSha256: actualHash,
          recordedSha256: evidence.sha256,
        },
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
      metadata: { evidenceId: evidence.id },
    });

    const downloadName = (evidence.filename ?? "evidence").replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": evidence.mimeType ?? "application/octet-stream",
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
