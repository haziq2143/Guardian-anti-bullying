import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { isValidCoordinates } from "@/lib/geo";
import { isSameOriginMutation } from "@/lib/security";
import { processOverdueSafetyCheckIns } from "@/lib/sos-service";

const createCheckInSchema = z.object({
  durationMinutes: z.number().min(1).max(120),
  note: z.string().trim().max(180).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  locationLabel: z.string().trim().max(180).optional(),
});

const patchCheckInSchema = z.object({
  id: z.string().trim().min(1),
  action: z.enum(["COMPLETE", "UPDATE_LOCATION"]),
  pin: z.string().trim().max(12).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  locationLabel: z.string().trim().max(180).optional(),
});

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  await processOverdueSafetyCheckIns();

  const activeCheckIn = await prisma.safetyCheckIn.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    { checkIn: activeCheckIn },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin check-in requests are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  await processOverdueSafetyCheckIns();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid check-in timer." },
      { status: 400 }
    );
  }

  const existing = await prisma.safetyCheckIn.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
  });
  if (existing) {
    return NextResponse.json(
      { error: "You already have an active Safety Check-In Timer." },
      { status: 409 }
    );
  }

  const now = new Date();
  const dueAt = new Date(now.getTime() + parsed.data.durationMinutes * 60 * 1000);
  const hasCoords = isValidCoordinates(parsed.data.latitude, parsed.data.longitude);

  const checkIn = await prisma.safetyCheckIn.create({
    data: {
      userId: user.id,
      status: "ACTIVE",
      dueAt,
      note: parsed.data.note ?? "",
      latitude: hasCoords ? parsed.data.latitude! : null,
      longitude: hasCoords ? parsed.data.longitude! : null,
      locationLabel: parsed.data.locationLabel ?? "",
    },
  });

  await logAudit({
    actorId: user.id,
    action: "SAFETY_CHECKIN_STARTED",
    resourceType: "SafetyCheckIn",
    resourceId: checkIn.id,
    outcome: "SUCCESS",
    metadata: { durationMinutes: parsed.data.durationMinutes },
  });

  return NextResponse.json({ checkIn }, { status: 201 });
}

export async function PATCH(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin check-in updates are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid check-in update." },
      { status: 400 }
    );
  }

  const existing = await prisma.safetyCheckIn.findUnique({
    where: { id: parsed.data.id },
  });
  if (!existing || existing.userId !== user.id) {
    return NextResponse.json({ error: "Safety Check-In Timer not found." }, { status: 404 });
  }
  if (existing.status !== "ACTIVE") {
    return NextResponse.json(
      { error: `Check-In Timer is already ${existing.status}.` },
      { status: 409 }
    );
  }

  if (parsed.data.action === "UPDATE_LOCATION") {
    const hasCoords = isValidCoordinates(parsed.data.latitude, parsed.data.longitude);
    const updated = await prisma.safetyCheckIn.update({
      where: { id: existing.id },
      data: {
        ...(hasCoords
          ? { latitude: parsed.data.latitude!, longitude: parsed.data.longitude! }
          : {}),
        ...(parsed.data.locationLabel !== undefined
          ? { locationLabel: parsed.data.locationLabel }
          : {}),
      },
    });
    return NextResponse.json({ checkIn: updated });
  }

  // COMPLETE action — checks Safe PIN vs Duress PIN if PINs are configured.
  const ownerPins = await prisma.user.findUnique({
    where: { id: user.id },
    select: { safePinHash: true, duressPinHash: true },
  });

  const now = new Date();
  if (ownerPins?.safePinHash) {
    if (!parsed.data.pin) {
      return NextResponse.json(
        { error: "Safety PIN is required to stop your check-in timer." },
        { status: 400 }
      );
    }

    if (
      ownerPins.duressPinHash &&
      verifyPassword(parsed.data.pin, ownerPins.duressPinHash)
    ) {
      // ASYMMETRIC DURESS: return a convincing COMPLETED check-in to the user's
      // screen while silently creating an ESCALATED + DURESS SOS session on the server!
      const hasCoords = isValidCoordinates(existing.latitude, existing.longitude);
      const sos = await prisma.sosSession.create({
        data: {
          userId: user.id,
          alertType: "SOS_NOW",
          status: "ESCALATED",
          duressTriggered: true,
          duressTriggeredAt: now,
          silentMode: true,
          latitude: hasCoords ? existing.latitude! : null,
          longitude: hasCoords ? existing.longitude! : null,
          locationLabel:
            existing.locationLabel ||
            existing.note ||
            "Duress PIN entered on Safety Check-In Timer",
          gpsFallbackMode: hasCoords ? "GPS" : "MANUAL_APPROX",
          expiresAt: new Date(now.getTime() + 120 * 60 * 1000),
          lastLocationAt: hasCoords ? now : null,
          locationTrailJson: JSON.stringify(
            hasCoords
              ? [
                  {
                    lat: existing.latitude!,
                    lng: existing.longitude!,
                    accuracy: null,
                    ts: now.toISOString(),
                  },
                ]
              : []
          ),
        },
      });

      const updated = await prisma.safetyCheckIn.update({
        where: { id: existing.id },
        data: { status: "TRIGGERED", completedAt: now, triggeredSosId: sos.id },
      });

      await logAudit({
        actorId: user.id,
        action: "SAFETY_CHECKIN_DURESS_TRIGGERED",
        resourceType: "SosSession",
        resourceId: sos.id,
        outcome: "SUCCESS",
        metadata: { checkInId: existing.id },
      });

      // Return masked COMPLETED view to the user's device.
      return NextResponse.json({
        checkIn: { ...updated, status: "COMPLETED", triggeredSosId: null },
      });
    }

    if (!verifyPassword(parsed.data.pin, ownerPins.safePinHash)) {
      return NextResponse.json({ error: "Incorrect safety PIN." }, { status: 403 });
    }
  }

  const completed = await prisma.safetyCheckIn.update({
    where: { id: existing.id },
    data: { status: "COMPLETED", completedAt: now },
  });

  await logAudit({
    actorId: user.id,
    action: "SAFETY_CHECKIN_COMPLETED",
    resourceType: "SafetyCheckIn",
    resourceId: existing.id,
    outcome: "SUCCESS",
  });

  return NextResponse.json({ checkIn: completed });
}
