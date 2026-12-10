import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRateLimitClientKey, isSameOriginMutation } from "@/lib/security";

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin request is not allowed." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as { trackingCode?: string; accessCode?: string };
    const trackingCode = body.trackingCode?.trim().toUpperCase();
    const accessCode = body.accessCode?.trim();
    if (!trackingCode || !accessCode) {
      return NextResponse.json({ error: "Tracking code and access code are required." }, { status: 400 });
    }

    const rl = await checkRateLimit(`report-followup:${getRateLimitClientKey(req)}`, 10, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many follow-up checks. Please try again later." }, { status: 429 });
    }

    const accessHash = crypto.createHash("sha256").update(accessCode).digest("hex");
    const report = await prisma.incidentReport.findFirst({
      where: {
        trackingCode,
        confidentialityMode: "ANONYMOUS",
        anonymousAccessHash: accessHash,
      },
      include: {
        notes: {
          where: { noteType: "FOLLOW_UP" },
          orderBy: { createdAt: "desc" },
          select: { content: true, createdAt: true },
        },
      },
    });

    await logAudit({
      actorId: null,
      action: "ANONYMOUS_REPORT_STATUS_CHECK",
      resourceType: "IncidentReport",
      resourceId: report?.id ?? trackingCode,
      outcome: report ? "SUCCESS" : "DENIED",
    });

    if (!report) {
      return NextResponse.json({ error: "The report and access code do not match." }, { status: 404 });
    }

    return NextResponse.json({
      report: {
        trackingCode: report.trackingCode,
        caseStatus: report.caseStatus,
        priority: report.priority,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        followUps: report.notes,
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to check this report." }, { status: 400 });
  }
}
