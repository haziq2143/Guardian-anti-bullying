import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionForUser,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { checkRateLimit, isRateLimited } from "@/lib/rate-limit";
import { getRateLimitClientKey } from "@/lib/security";
import { logAudit } from "@/lib/audit";
import {
  buildMemberCapabilities,
  UserRole,
} from "@/lib/constants";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Email and password required." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const clientKey = getRateLimitClientKey(req);
    const clientLocked = await isRateLimited(`login:fail:${clientKey}`, 20, 5 * 60_000);
    if (clientLocked) {
      await logAudit({
        action: "AUTH_LOGIN_RATE_LIMITED",
        resourceType: "Auth",
        resourceId: email,
        outcome: "RATE_LIMITED",
      });
      return NextResponse.json(
        { error: "Too many failed login attempts from this device. Please try again shortly." },
        { status: 429 }
      );
    }

    const rl = await checkRateLimit(`login:${email}`, 12, 60_000);
    if (!rl.allowed) {
      await logAudit({
        action: "AUTH_LOGIN_RATE_LIMITED",
        resourceType: "Auth",
        resourceId: email,
        outcome: "RATE_LIMITED",
      });
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        responderProfile: {
          select: { verificationStatus: true, isAvailable: true },
        },
      },
    });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      const failRl = await checkRateLimit(`login:fail:${clientKey}`, 20, 5 * 60_000);
      await logAudit({
        actorId: user?.id ?? null,
        action: failRl.allowed ? "AUTH_LOGIN_FAILED" : "AUTH_LOGIN_RATE_LIMITED",
        resourceType: "Auth",
        resourceId: email,
        outcome: failRl.allowed ? "DENIED" : "RATE_LIMITED",
      });
      if (!failRl.allowed) {
        return NextResponse.json(
          { error: "Too many failed login attempts from this device. Please try again shortly." },
          { status: 429 }
        );
      }
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const { token, expiresAt } = await createSessionForUser(user.id);

    await logAudit({
      actorId: user.id,
      action: "AUTH_LOGIN_SUCCESS",
      resourceType: "User",
      resourceId: user.id,
      outcome: "SUCCESS",
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        institutionScope: user.institutionScope,
        responderVerificationStatus:
          user.responderProfile?.verificationStatus ?? null,
        responderIsAvailable: Boolean(user.responderProfile?.isAvailable),
        capabilities: buildMemberCapabilities(
          user.role as UserRole,
          user.responderProfile?.verificationStatus ?? null
        ),
        preferredLanguage: user.preferredLanguage === "id" ? "id" : "en",
        reducedMotion: user.reducedMotion,
        soundAlertsEnabled: user.soundAlertsEnabled,
        browserNotificationsEnabled: user.browserNotificationsEnabled,
        hasSafePin: Boolean(user.safePinHash),
        nearbyAlertsEnabled: Boolean(user.nearbyAlertsEnabled),
      },
    });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(expiresAt)
    );
    return response;
  } catch (err) {
    console.error("[LOGIN_ERROR]", err);
    return NextResponse.json({ error: "Sign in failed." }, { status: 500 });
  }
}
