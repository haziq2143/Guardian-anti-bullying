import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSosSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import {
  createAndDispatchSos,
  expireStaleSosSessions,
  processOverdueSafetyCheckIns,
  serializeSosForViewer,
  SosError,
} from "@/lib/sos-service";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  await expireStaleSosSessions();
  await processOverdueSafetyCheckIns();

  // Ordinary users only see their own SOS sessions — never another user's SOS history.
  const sessions = await prisma.sosSession.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      dispatches: true,
      acceptedByResponder: { select: { id: true, name: true } },
      communityAcks: { select: { userId: true, actionType: true } },
    },
  });

  const serialized = sessions
    .map((s) => serializeSosForViewer(s, user))
    .filter(Boolean);

  return NextResponse.json({ sessions: serialized });
}

export async function POST(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const rl = await checkRateLimit(`sos:create:${user.id}`, 5, 5 * 60_000);
    if (!rl.allowed) {
      await logAudit({
        actorId: user.id,
        action: "SOS_CREATE_RATE_LIMITED",
        resourceType: "SosSession",
        resourceId: user.id,
        outcome: "RATE_LIMITED",
      });
      return NextResponse.json(
        {
          error: `SOS rate limit reached. Try again in ${rl.retryAfterSeconds}s or call 112 / 110 directly.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = createSosSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid SOS payload" },
        { status: 400 }
      );
    }

    const session = await createAndDispatchSos({
      user,
      alertType: parsed.data.alertType,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      locationAccuracy: parsed.data.locationAccuracy,
      locationLabel: parsed.data.locationLabel,
      gpsFallbackMode: parsed.data.gpsFallbackMode,
      silentMode: parsed.data.silentMode,
    });

    return NextResponse.json(
      { session: serializeSosForViewer(session, user) },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof SosError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    console.error("[SOS_CREATE_ERROR]", err);
    return NextResponse.json(
      { error: "Failed to create SOS session." },
      { status: 500 }
    );
  }
}
