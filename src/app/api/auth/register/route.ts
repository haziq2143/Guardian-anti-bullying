import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionForUser,
  getSessionCookieOptions,
  hashPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRateLimitClientKey } from "@/lib/security";
import { logAudit } from "@/lib/audit";
import {
  buildMemberCapabilities,
  GENERAL_COMMUNITY_SCOPE,
  UserRole,
} from "@/lib/constants";

export async function POST(req: Request) {
  try {
    const clientKey = getRateLimitClientKey(req);
    const rl = await checkRateLimit(`register:${clientKey}`, 25, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again shortly." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const email = data.email.toLowerCase();
    const emailRl = await checkRateLimit(`register-email:${email}`, 5, 10 * 60_000);
    if (!emailRl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts for this email. Please wait." },
        { status: 429 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Single member registration. No account-type split and no community scope
    // requirement. Institution scope is only an internal case-routing default.
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(data.password),
        name: data.name,
        role: "MEMBER",
        institutionScope: GENERAL_COMMUNITY_SCOPE,
        preferredLanguage: data.preferredLanguage,
      },
      include: {
        responderProfile: { select: { verificationStatus: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action: "MEMBER_REGISTERED",
      resourceType: "User",
      resourceId: user.id,
      outcome: "SUCCESS",
      metadata: { role: user.role, capabilities: ["MEMBER"] },
    });

    const { token, expiresAt } = await createSessionForUser(user.id);

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          institutionScope: user.institutionScope,
          responderVerificationStatus:
            user.responderProfile?.verificationStatus ?? null,
          responderIsAvailable: false,
          capabilities: buildMemberCapabilities(
            user.role as UserRole,
            user.responderProfile?.verificationStatus ?? null
          ),
          preferredLanguage: user.preferredLanguage === "id" ? "id" : "en",
          reducedMotion: user.reducedMotion,
          soundAlertsEnabled: user.soundAlertsEnabled,
          browserNotificationsEnabled: user.browserNotificationsEnabled,
          hasSafePin: false,
          nearbyAlertsEnabled: false,
        },
      },
      { status: 201 }
    );
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(expiresAt)
    );
    return response;
  } catch (err) {
    console.error("[REGISTER_ERROR]", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
