import { NextResponse } from "next/server";
import { canViewAuditLogs, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!canViewAuditLogs(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "AUDIT_LOG_VIEW_DENIED",
      resourceType: "AuditLog",
      resourceId: "list",
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Administrator privileges required to view audit logs." },
      { status: 403 }
    );
  }

  const [logs, abuseReports] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        actor: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    }),
    prisma.sosAbuseReport.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        reportedBy: { select: { id: true, name: true, role: true } },
        sosSession: { select: { id: true, alertType: true, status: true } },
      },
    }),
  ]);

  return NextResponse.json({ logs, abuseReports });
}
