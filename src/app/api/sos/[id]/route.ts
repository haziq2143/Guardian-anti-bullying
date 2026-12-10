import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  expireStaleSosSessions,
  processOverdueSafetyCheckIns,
  serializeSosForViewer,
} from "@/lib/sos-service";
import { logAudit } from "@/lib/audit";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  await expireStaleSosSessions();
  await processOverdueSafetyCheckIns();

  const session = await prisma.sosSession.findUnique({
    where: { id },
    include: {
      dispatches: true,
      user: { select: { name: true, institutionScope: true } },
      acceptedByResponder: { select: { id: true, name: true } },
      communityAcks: { select: { userId: true, actionType: true } },
    },
  });

  if (!session) {
    return NextResponse.json({ error: "SOS session not found." }, { status: 404 });
  }

  const isTrustedContact =
    session.userId !== user.id
      ? Boolean(
          await prisma.trustedContact.findUnique({
            where: {
              ownerId_contactUserId: {
                ownerId: session.userId,
                contactUserId: user.id,
              },
            },
            select: { id: true },
          })
        )
      : false;

  const serialized = serializeSosForViewer(session, user, { isTrustedContact });
  if (!serialized) {
    await logAudit({
      actorId: user.id,
      action: "SOS_VIEW_UNAUTHORIZED",
      resourceType: "SosSession",
      resourceId: id,
      outcome: "DENIED",
      metadata: { role: user.role },
    });
    return NextResponse.json(
      { error: "Forbidden: you are not authorized to access this SOS session." },
      { status: 403 }
    );
  }

  if (serialized.latitude !== null && session.userId !== user.id) {
    await logAudit({
      actorId: user.id,
      action: "SOS_LOCATION_ACCESSED",
      resourceType: "SosSession",
      resourceId: id,
      outcome: "SUCCESS",
    });
  }

  return NextResponse.json({ session: serialized });
}
