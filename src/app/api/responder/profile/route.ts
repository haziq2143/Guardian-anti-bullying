import { NextResponse } from "next/server";
import { getSessionUserFromRequest, isVerifiedResponder } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { responderSettingsSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const profile = await prisma.responderProfile.findUnique({
    where: { userId: user.id },
    include: {
      verifiedBy: { select: { id: true, name: true, role: true } },
    },
  });

  if (!profile) {
    // Not an error: every member may not have applied yet.
    return NextResponse.json({
      profile: null,
      capability: {
        verificationStatus: null,
        isVerified: false,
        isAvailable: false,
      },
    });
  }

  return NextResponse.json({
    profile: {
      id: profile.id,
      userId: profile.userId,
      verificationStatus: profile.verificationStatus,
      verifiedAt: profile.verifiedAt,
      verifiedBy: profile.verifiedBy,
      rejectionReason: profile.rejectionReason,
      isAvailable: profile.isAvailable,
      baseLat: profile.baseLat,
      baseLng: profile.baseLng,
      radiusKm: profile.radiusKm,
      skillsNote: profile.skillsNote,
      appliedAt: profile.appliedAt,
      ethicsAcceptedAt: profile.ethicsAcceptedAt,
      safetyProtocolAcceptedAt: profile.safetyProtocolAcceptedAt,
    },
    capability: {
      verificationStatus: profile.verificationStatus,
      isVerified: profile.verificationStatus === "VERIFIED",
      isAvailable: profile.isAvailable,
    },
  });
}

export async function PATCH(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const existing = await prisma.responderProfile.findUnique({
    where: { userId: user.id },
  });

  if (!existing) {
    return NextResponse.json(
      {
        error:
          "Apply as a voluntary responder before changing responder availability.",
      },
      { status: 404 }
    );
  }

  // Availability and coverage are capability controls, not member identity.
  if (!isVerifiedResponder(user)) {
    await logAudit({
      actorId: user.id,
      action: "RESPONDER_PROFILE_UPDATE_DENIED",
      resourceType: "ResponderProfile",
      resourceId: existing.id,
      outcome: "DENIED",
      metadata: {
        verificationStatus: existing.verificationStatus,
        reason: "RESPONDER_NOT_VERIFIED",
      },
    });
    return NextResponse.json(
      {
        error:
          "Only administrator-verified responders can change availability or coverage.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = responderSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid responder settings." },
        { status: 400 }
      );
    }

    const updated = await prisma.responderProfile.update({
      where: { userId: user.id },
      data: {
        isAvailable: parsed.data.isAvailable,
        baseLat: parsed.data.baseLat,
        baseLng: parsed.data.baseLng,
        radiusKm: parsed.data.radiusKm,
        skillsNote: parsed.data.skillsNote ?? existing.skillsNote,
      },
    });

    const availabilityChanged =
      existing.isAvailable !== updated.isAvailable;

    await logAudit({
      actorId: user.id,
      action: availabilityChanged
        ? "RESPONDER_AVAILABILITY_CHANGED"
        : "RESPONDER_PROFILE_UPDATED",
      resourceType: "ResponderProfile",
      resourceId: updated.id,
      outcome: "SUCCESS",
      metadata: {
        isAvailable: updated.isAvailable,
        radiusKm: updated.radiusKm,
      },
    });

    return NextResponse.json({
      profile: {
        id: updated.id,
        userId: updated.userId,
        verificationStatus: updated.verificationStatus,
        verifiedAt: updated.verifiedAt,
        rejectionReason: updated.rejectionReason,
        isAvailable: updated.isAvailable,
        baseLat: updated.baseLat,
        baseLng: updated.baseLng,
        radiusKm: updated.radiusKm,
        skillsNote: updated.skillsNote,
        appliedAt: updated.appliedAt,
        ethicsAcceptedAt: updated.ethicsAcceptedAt,
        safetyProtocolAcceptedAt: updated.safetyProtocolAcceptedAt,
      },
      capability: {
        verificationStatus: updated.verificationStatus,
        isVerified: true,
        isAvailable: updated.isAvailable,
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to update responder profile." }, { status: 500 });
  }
}
