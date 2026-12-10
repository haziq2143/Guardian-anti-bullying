import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { isSameOriginMutation } from "@/lib/security";

const pinRegex = /^\d{4,6}$/;

const updateSafetySchema = z.object({
  safePin: z
    .string()
    .trim()
    .regex(pinRegex, "Safe PIN must be 4 to 6 digits.")
    .optional(),
  duressPin: z
    .string()
    .trim()
    .regex(pinRegex, "Duress PIN must be 4 to 6 digits.")
    .optional(),
  currentSafePin: z.string().trim().optional(),
  clearPins: z.boolean().optional(),
  nearbyAlertsEnabled: z.boolean().optional(),
  nearbyBaseLat: z.number().min(-90).max(90).nullable().optional(),
  nearbyBaseLng: z.number().min(-180).max(180).nullable().optional(),
  nearbyRadiusKm: z.number().min(0.5).max(15).optional(),
});

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      safePinHash: true,
      duressPinHash: true,
      nearbyAlertsEnabled: true,
      nearbyBaseLat: true,
      nearbyBaseLng: true,
      nearbyRadiusKm: true,
    },
  });

  if (!dbUser) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  return NextResponse.json(
    {
      safety: {
        hasSafePin: Boolean(dbUser.safePinHash),
        hasDuressPin: Boolean(dbUser.duressPinHash),
        nearbyAlertsEnabled: dbUser.nearbyAlertsEnabled,
        nearbyBaseLat: dbUser.nearbyBaseLat,
        nearbyBaseLng: dbUser.nearbyBaseLng,
        nearbyRadiusKm: dbUser.nearbyRadiusKm,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PATCH(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin safety updates are not allowed." },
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

  const parsed = updateSafetySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid safety configuration." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      safePinHash: true,
      duressPinHash: true,
      nearbyAlertsEnabled: true,
      nearbyBaseLat: true,
      nearbyBaseLng: true,
      nearbyRadiusKm: true,
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const data = parsed.data;
  const updateData: {
    safePinHash?: string | null;
    duressPinHash?: string | null;
    nearbyAlertsEnabled?: boolean;
    nearbyBaseLat?: number | null;
    nearbyBaseLng?: number | null;
    nearbyRadiusKm?: number;
  } = {};

  // Changing or clearing existing PINs requires verifying the current Safe PIN
  // so a coerced/unlocked device cannot silently strip PIN protection.
  const isModifyingPins =
    Boolean(data.clearPins) ||
    data.safePin !== undefined ||
    data.duressPin !== undefined;

  if (isModifyingPins && existing.safePinHash) {
    if (
      !data.currentSafePin ||
      !verifyPassword(data.currentSafePin, existing.safePinHash)
    ) {
      return NextResponse.json(
        { error: "Current Safe PIN is required to change or clear safety PINs." },
        { status: 403 }
      );
    }
  }

  if (data.clearPins) {
    updateData.safePinHash = null;
    updateData.duressPinHash = null;
  } else if (data.safePin !== undefined || data.duressPin !== undefined) {
    if (!existing.safePinHash && (!data.safePin || !data.duressPin)) {
      return NextResponse.json(
        { error: "Both Safe PIN and Duress PIN must be set together." },
        { status: 400 }
      );
    }
    if (data.safePin && data.duressPin && data.safePin === data.duressPin) {
      return NextResponse.json(
        { error: "Safe PIN and Duress PIN must be different." },
        { status: 400 }
      );
    }
    if (
      data.safePin &&
      !data.duressPin &&
      existing.duressPinHash &&
      verifyPassword(data.safePin, existing.duressPinHash)
    ) {
      return NextResponse.json(
        { error: "Safe PIN cannot match your existing Duress PIN." },
        { status: 400 }
      );
    }
    if (
      data.duressPin &&
      !data.safePin &&
      existing.safePinHash &&
      verifyPassword(data.duressPin, existing.safePinHash)
    ) {
      return NextResponse.json(
        { error: "Duress PIN cannot match your existing Safe PIN." },
        { status: 400 }
      );
    }
    if (data.safePin) updateData.safePinHash = hashPassword(data.safePin);
    if (data.duressPin) updateData.duressPinHash = hashPassword(data.duressPin);
  }

  if (data.nearbyAlertsEnabled !== undefined) {
    updateData.nearbyAlertsEnabled = data.nearbyAlertsEnabled;
  }
  if (data.nearbyBaseLat !== undefined) {
    updateData.nearbyBaseLat = data.nearbyBaseLat;
  }
  if (data.nearbyBaseLng !== undefined) {
    updateData.nearbyBaseLng = data.nearbyBaseLng;
  }
  if (data.nearbyRadiusKm !== undefined) {
    updateData.nearbyRadiusKm = data.nearbyRadiusKm;
  }

  const nextEnabled =
    updateData.nearbyAlertsEnabled ?? existing.nearbyAlertsEnabled;
  const nextLat =
    updateData.nearbyBaseLat !== undefined
      ? updateData.nearbyBaseLat
      : existing.nearbyBaseLat;
  const nextLng =
    updateData.nearbyBaseLng !== undefined
      ? updateData.nearbyBaseLng
      : existing.nearbyBaseLng;

  if (nextEnabled && (nextLat === null || nextLng === null)) {
    return NextResponse.json(
      { error: "Approximate base coordinates are required when enabling Nearby Community Alerts." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: updateData,
    select: {
      safePinHash: true,
      duressPinHash: true,
      nearbyAlertsEnabled: true,
      nearbyBaseLat: true,
      nearbyBaseLng: true,
      nearbyRadiusKm: true,
    },
  });

  if (isModifyingPins) {
    await logAudit({
      actorId: user.id,
      action: data.clearPins ? "SAFETY_PINS_CLEARED" : "SAFETY_PINS_UPDATED",
      resourceType: "User",
      resourceId: user.id,
      outcome: "SUCCESS",
    });
  }
  if (data.nearbyAlertsEnabled !== undefined) {
    await logAudit({
      actorId: user.id,
      action: "NEARBY_ALERTS_PREFERENCE_UPDATED",
      resourceType: "User",
      resourceId: user.id,
      outcome: "SUCCESS",
      metadata: {
        nearbyAlertsEnabled: updated.nearbyAlertsEnabled,
        nearbyRadiusKm: updated.nearbyRadiusKm,
      },
    });
  }

  return NextResponse.json({
    safety: {
      hasSafePin: Boolean(updated.safePinHash),
      hasDuressPin: Boolean(updated.duressPinHash),
      nearbyAlertsEnabled: updated.nearbyAlertsEnabled,
      nearbyBaseLat: updated.nearbyBaseLat,
      nearbyBaseLng: updated.nearbyBaseLng,
      nearbyRadiusKm: updated.nearbyRadiusKm,
    },
  });
}
