import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { responderApplySchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";

/**
 * Voluntary responder capability application.
 * The account remains a normal GUARDIAN member; only a separate
 * ResponderProfile is created/updated in PENDING state.
 */
export async function POST(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  try {
    const rl = await checkRateLimit(`responder:apply:${user.id}`, 5, 10 * 60_000);
    if (!rl.allowed) {
      await logAudit({
        actorId: user.id,
        action: "RESPONDER_APPLY_RATE_LIMITED",
        resourceType: "ResponderProfile",
        resourceId: user.id,
        outcome: "RATE_LIMITED",
      });
      return NextResponse.json(
        { error: `Too many responder applications. Try again in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = responderApplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Invalid responder application." },
        { status: 400 }
      );
    }

    const existing = await prisma.responderProfile.findUnique({
      where: { userId: user.id },
    });

    if (existing?.verificationStatus === "VERIFIED") {
      return NextResponse.json(
        { error: "You are already a verified responder." },
        { status: 409 }
      );
    }

    if (existing?.verificationStatus === "PENDING") {
      return NextResponse.json(
        { error: "Your responder application is already awaiting administrator review." },
        { status: 409 }
      );
    }

    const now = new Date();

    // Only create a separate capability record. The base member role is untouched.
    const profile = existing
      ? await prisma.responderProfile.update({
          where: { userId: user.id },
          data: {
            verificationStatus: "PENDING",
            isAvailable: false,
            verifiedById: null,
            verifiedAt: null,
            rejectionReason: null,
            baseLat: parsed.data.baseLat,
            baseLng: parsed.data.baseLng,
            radiusKm: parsed.data.radiusKm,
            skillsNote: parsed.data.skillsNote ?? "",
            appliedAt: now,
            ethicsAcceptedAt: now,
            safetyProtocolAcceptedAt: now,
          },
        })
      : await prisma.responderProfile.create({
          data: {
            userId: user.id,
            verificationStatus: "PENDING",
            // Pending applicants are never treated as available responders.
            isAvailable: false,
            baseLat: parsed.data.baseLat,
            baseLng: parsed.data.baseLng,
            radiusKm: parsed.data.radiusKm,
            skillsNote: parsed.data.skillsNote ?? "",
            appliedAt: now,
            ethicsAcceptedAt: now,
            safetyProtocolAcceptedAt: now,
          },
        });

    await logAudit({
      actorId: user.id,
      action: "RESPONDER_APPLIED",
      resourceType: "ResponderProfile",
      resourceId: profile.id,
      outcome: "SUCCESS",
      metadata: {
        userId: user.id,
        previousStatus: existing?.verificationStatus ?? null,
        newStatus: profile.verificationStatus,
        ethicsAccepted: true,
        safetyProtocolAccepted: true,
      },
    });

    return NextResponse.json(
      {
        profile: {
          id: profile.id,
          verificationStatus: profile.verificationStatus,
          isAvailable: profile.isAvailable,
          baseLat: profile.baseLat,
          baseLng: profile.baseLng,
          radiusKm: profile.radiusKm,
          skillsNote: profile.skillsNote,
          appliedAt: profile.appliedAt,
          ethicsAcceptedAt: profile.ethicsAcceptedAt,
          safetyProtocolAcceptedAt: profile.safetyProtocolAcceptedAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[RESPONDER_APPLY_ERROR]", err);
    return NextResponse.json(
      { error: "Unable to submit responder application." },
      { status: 500 }
    );
  }
}
