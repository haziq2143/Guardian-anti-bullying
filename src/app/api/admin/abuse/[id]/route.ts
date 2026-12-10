import { NextResponse } from "next/server";
import { z } from "zod";
import { canViewAuditLogs, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

const reviewAbuseSchema = z.object({
  status: z.enum(["OPEN", "REVIEWED"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!canViewAuditLogs(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "SOS_ABUSE_REVIEW_DENIED",
      resourceType: "SosAbuseReport",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Super Administrator privileges required to review SOS abuse reports." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = reviewAbuseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status value." },
        { status: 400 }
      );
    }

    const existing = await prisma.sosAbuseReport.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "SOS abuse report not found." },
        { status: 404 }
      );
    }

    const updated = await prisma.sosAbuseReport.update({
      where: { id },
      data: { status: parsed.data.status },
      include: {
        reportedBy: { select: { id: true, name: true, role: true } },
        sosSession: { select: { id: true, alertType: true, status: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action:
        parsed.data.status === "REVIEWED"
          ? "SOS_ABUSE_REPORT_REVIEWED"
          : "SOS_ABUSE_REPORT_REOPENED",
      resourceType: "SosAbuseReport",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: {
        previousStatus: existing.status,
        nextStatus: updated.status,
        sosSessionId: existing.sosSessionId,
      },
    });

    return NextResponse.json({ report: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update SOS abuse report." },
      { status: 400 }
    );
  }
}
