import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sosAbuseSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const session = await prisma.sosSession.findUnique({
    where: { id },
    include: { dispatches: true },
  });

  if (!session) {
    return NextResponse.json({ error: "SOS session not found." }, { status: 404 });
  }

  const isParticipant =
    session.userId === user.id ||
    session.dispatches.some((d) => d.responderUserId === user.id);

  if (!isParticipant) {
    await logAudit({
      actorId: user.id,
      action: "SOS_ABUSE_REPORT_DENIED",
      resourceType: "SosSession",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = sosAbuseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid abuse report" },
        { status: 400 }
      );
    }

    const participantIds = new Set<string>([
      session.userId,
      ...session.dispatches.map((d) => d.responderUserId),
    ]);
    const resolvedTargetId =
      parsed.data.targetUserId && participantIds.has(parsed.data.targetUserId)
        ? parsed.data.targetUserId
        : parsed.data.targetType === "RESPONDER"
        ? session.acceptedByResponderId ?? null
        : session.userId;

    const report = await prisma.sosAbuseReport.create({
      data: {
        sosSessionId: id,
        reportedById: user.id,
        targetType: parsed.data.targetType,
        targetUserId: resolvedTargetId,
        reason: parsed.data.reason,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "SOS_ABUSE_REPORTED",
      resourceType: "SosAbuseReport",
      resourceId: report.id,
      outcome: "SUCCESS",
      metadata: { sosSessionId: id, targetType: parsed.data.targetType },
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid abuse report request." },
      { status: 400 }
    );
  }
}
