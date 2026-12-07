import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { userPreferencesSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  return NextResponse.json({
    preferences: {
      preferredLanguage: user.preferredLanguage,
      reducedMotion: user.reducedMotion,
      soundAlertsEnabled: user.soundAlertsEnabled,
      browserNotificationsEnabled: user.browserNotificationsEnabled,
    },
  });
}

export async function PATCH(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = userPreferencesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid preferences." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.data.preferredLanguage !== undefined
          ? { preferredLanguage: parsed.data.preferredLanguage }
          : {}),
        ...(parsed.data.reducedMotion !== undefined
          ? { reducedMotion: parsed.data.reducedMotion }
          : {}),
        ...(parsed.data.soundAlertsEnabled !== undefined
          ? { soundAlertsEnabled: parsed.data.soundAlertsEnabled }
          : {}),
        ...(parsed.data.browserNotificationsEnabled !== undefined
          ? {
              browserNotificationsEnabled:
                parsed.data.browserNotificationsEnabled,
            }
          : {}),
      },
      select: {
        preferredLanguage: true,
        reducedMotion: true,
        soundAlertsEnabled: true,
        browserNotificationsEnabled: true,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "USER_PREFERENCES_UPDATED",
      resourceType: "User",
      resourceId: user.id,
      outcome: "SUCCESS",
      metadata: {
        preferredLanguage: updated.preferredLanguage,
        reducedMotion: updated.reducedMotion,
      },
    });

    return NextResponse.json({ preferences: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to save preferences." },
      { status: 500 }
    );
  }
}
