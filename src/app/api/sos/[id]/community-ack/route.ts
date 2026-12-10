import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_SOS_STATUSES } from "@/lib/constants";
import { calculateDistanceMeters, isValidCoordinates } from "@/lib/geo";
import { logAudit } from "@/lib/audit";
import { isSameOriginMutation } from "@/lib/security";

const communityAckSchema = z.object({
  actionType: z
    .enum(["MONITORING", "CALLED_EMERGENCY", "OFFERED_SAFE_SPACE"])
    .default("MONITORING"),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin community support actions are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = communityAckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid community support action." }, { status: 400 });
  }

  const [prefs, session] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        nearbyAlertsEnabled: true,
        nearbyBaseLat: true,
        nearbyBaseLng: true,
        nearbyRadiusKm: true,
      },
    }),
    prisma.sosSession.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        duressTriggered: true,
        latitude: true,
        longitude: true,
      },
    }),
  ]);

  if (
    !session ||
    session.userId === user.id ||
    session.duressTriggered ||
    !(ACTIVE_SOS_STATUSES as readonly string[]).includes(session.status)
  ) {
    return NextResponse.json({ error: "Active community alert not found." }, { status: 404 });
  }

  if (
    !prefs?.nearbyAlertsEnabled ||
    !isValidCoordinates(prefs.nearbyBaseLat, prefs.nearbyBaseLng) ||
    !isValidCoordinates(session.latitude, session.longitude)
  ) {
    return NextResponse.json(
      { error: "Enable Nearby Community Alerts with valid coordinates to respond." },
      { status: 403 }
    );
  }

  const dist = calculateDistanceMeters(
    prefs.nearbyBaseLat!,
    prefs.nearbyBaseLng!,
    session.latitude!,
    session.longitude!
  );
  if (dist > Math.min(15, Math.max(0.5, prefs.nearbyRadiusKm)) * 1000) {
    return NextResponse.json(
      { error: "Alert is outside your configured nearby radius." },
      { status: 403 }
    );
  }

  const ack = await prisma.sosCommunityAck.upsert({
    where: {
      sosSessionId_userId: {
        sosSessionId: session.id,
        userId: user.id,
      },
    },
    update: { actionType: parsed.data.actionType },
    create: {
      sosSessionId: session.id,
      userId: user.id,
      actionType: parsed.data.actionType,
    },
  });

  const helpersCount = await prisma.sosCommunityAck.count({
    where: { sosSessionId: session.id },
  });

  await logAudit({
    actorId: user.id,
    action: "SOS_COMMUNITY_HELPER_ACK",
    resourceType: "SosSession",
    resourceId: session.id,
    outcome: "SUCCESS",
    metadata: { actionType: ack.actionType, helpersCount },
  });

  return NextResponse.json({ ack, helpersCount });
}
