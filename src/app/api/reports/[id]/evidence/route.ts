import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { canStaffAccessScope } from "@/lib/scope";

const EVIDENCE_DIR = path.resolve(process.cwd(), "storage", "evidence");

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

  const safeBasename = path.basename(report.evidenceStoredName);
  const filePath = path.resolve(EVIDENCE_DIR, safeBasename);

  if (!filePath.startsWith(EVIDENCE_DIR)) {
    return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
  }

  try {
    const fileBuffer = await fs.readFile(filePath);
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

    return new NextResponse(fileBuffer, {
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
      { error: "Evidence file is unavailable on disk." },
      { status: 404 }
    );
  }
}
