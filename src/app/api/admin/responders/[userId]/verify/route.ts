import { NextResponse } from "next/server";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyResponderSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export async function POST(
  req: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { userId } = await context.params;

  if (!canVerifyResponders(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "ADMIN_RESPONDER_VERIFY_DENIED",
      resourceType: "ResponderProfile",
      resourceId: userId,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Administrator privileges required to verify responders." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = verifyResponderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid verification decision." },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      include: { responderProfile: true },
    });

    if (!target || !target.responderProfile) {
      return NextResponse.json(
        { error: "Responder applicant not found." },
        { status: 404 }
      );
    }

    // Responder applications are reviewed platform-wide because dispatch is
    // location-based, not institution-based. The base member role is untouched.
    const decision = parsed.data.decision;
    const previousStatus = target.responderProfile.verificationStatus;

    // Only the capability record is updated. Member identity never changes.
    const updatedProfile = await prisma.responderProfile.update({
      where: { userId },
      data: {
        verificationStatus: decision,
        verifiedById: user.id,
        verifiedAt: new Date(),
        // Suspended or rejected responders cannot receive new alerts.
        isAvailable: decision === "VERIFIED",
        rejectionReason:
          decision === "VERIFIED"
            ? null
            : parsed.data.rejectionReason ??
              (decision === "SUSPENDED"
                ? "Capability suspended by administrator."
                : "Not verified by administrator."),
      },
    });

    const updatedUser = {
      id: target.id,
      email: target.email,
      name: target.name,
      role: target.role,
      institutionScope: target.institutionScope,
    };

    await logAudit({
      actorId: user.id,
      action: `RESPONDER_${decision}`,
      resourceType: "ResponderProfile",
      resourceId: updatedProfile.id,
      outcome: "SUCCESS",
      metadata: {
        targetUserId: userId,
        previousStatus,
        newStatus: decision,
        baseRole: updatedUser.role,
        reason: parsed.data.rejectionReason ?? null,
      },
    });

    return NextResponse.json({
      user: updatedUser,
      profile: updatedProfile,
      capability: {
        verificationStatus: updatedProfile.verificationStatus,
        isVerified: updatedProfile.verificationStatus === "VERIFIED",
        isAvailable: updatedProfile.isAvailable,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process responder verification." },
      { status: 500 }
    );
  }
}
