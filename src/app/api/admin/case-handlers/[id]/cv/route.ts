import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { readEvidence } from "@/lib/evidence-storage";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const application = await prisma.caseHandlerApplication.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      cvOriginalName: true,
      cvStoredName: true,
      cvMimeType: true,
      cvSha256: true,
    },
  });

  if (!application || !application.cvStoredName) {
    return NextResponse.json({ error: "CV document not found." }, { status: 404 });
  }

  // Strictly only Platform Super Admin or the owning applicant may download the CV.
  if (user.role !== "SUPER_ADMIN" && application.userId !== user.id) {
    await logAudit({
      actorId: user.id,
      action: "CASE_HANDLER_CV_ACCESS_DENIED",
      resourceType: "CaseHandlerApplication",
      resourceId: application.id,
      outcome: "DENIED",
      metadata: { role: user.role },
    });
    return NextResponse.json(
      { error: "Forbidden: only Platform Super Admin or the applicant can download this CV." },
      { status: 403 }
    );
  }

  const bytes = await readEvidence(application.cvStoredName);
  if (!bytes) {
    return NextResponse.json({ error: "Stored CV file is unavailable." }, { status: 404 });
  }

  if (application.cvSha256) {
    const actualHash = crypto.createHash("sha256").update(bytes).digest("hex");
    if (actualHash !== application.cvSha256) {
      await logAudit({
        actorId: user.id,
        action: "CASE_HANDLER_CV_INTEGRITY_MISMATCH",
        resourceType: "CaseHandlerApplication",
        resourceId: application.id,
        outcome: "DENIED",
      });
      return NextResponse.json(
        { error: "CV file integrity verification failed." },
        { status: 409 }
      );
    }
  }

  await logAudit({
    actorId: user.id,
    action: "CASE_HANDLER_CV_DOWNLOADED",
    resourceType: "CaseHandlerApplication",
    resourceId: application.id,
    outcome: "SUCCESS",
  });

  const safeFilename = (application.cvOriginalName || "case-handler-cv.pdf")
    .replace(/[^\w.\-() ]+/g, "_")
    .slice(0, 100);

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": application.cvMimeType || "application/pdf",
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
