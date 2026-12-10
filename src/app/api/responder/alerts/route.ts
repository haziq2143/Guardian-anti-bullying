import { NextResponse } from "next/server";
import { getSessionUserFromRequest, isVerifiedResponder } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  expireStaleSosSessions,
  processOverdueSafetyCheckIns,
  serializeSosForViewer,
} from "@/lib/sos-service";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!isVerifiedResponder(user)) {
    await logAudit({
      actorId: user.id,
      action: "RESPONDER_ALERTS_DENIED",
      resourceType: "SosDispatch",
      resourceId: user.id,
      outcome: "DENIED",
      metadata: {
        role: user.role,
        verificationStatus: user.responderVerificationStatus,
      },
    });
    return NextResponse.json(
      {
        error:
          "Verified responder clearance is required to access SOS alerts and location shares.",
      },
      { status: 403 }
    );
  }

  await expireStaleSosSessions();
  await processOverdueSafetyCheckIns();

  const dispatches = await prisma.sosDispatch.findMany({
    where: {
      responderUserId: user.id,
      status: { in: ["NOTIFIED", "ACCEPTED", "DECLINED", "UNABLE"] },
    },
    orderBy: { notifiedAt: "desc" },
    take: 20,
    include: {
      sosSession: {
        include: {
          dispatches: true,
          user: { select: { id: true, name: true } },
          acceptedByResponder: { select: { id: true, name: true } },
          communityAcks: { select: { userId: true, actionType: true } },
        },
      },
    },
  });

  const alerts = dispatches
    .map((d) => {
      const serialized = serializeSosForViewer(d.sosSession, user);
      if (!serialized) return null;
      return {
        dispatchId: d.id,
        dispatchStatus: d.status,
        approxDistanceMeters: d.approxDistanceMeters,
        notifiedAt: d.notifiedAt,
        respondedAt: d.respondedAt,
        requesterName:
          d.status === "ACCEPTED" && serialized.locationSharingActive
            ? d.sosSession.user?.name ?? "Community Member"
            : "Community Member (Verified Alert)",
        sos: serialized,
      };
    })
    .filter(Boolean);

  return NextResponse.json({ alerts });
}
