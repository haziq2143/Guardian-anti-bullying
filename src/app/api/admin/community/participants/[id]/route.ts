import { NextResponse } from "next/server";
import { z } from "zod";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { GENERAL_COMMUNITY_SCOPE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";
import { canStaffAccessScope } from "@/lib/scope";

const reviewSchema = z.object({
  status: z.enum(["VERIFIED", "NO_SHOW"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin attendance changes are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!canVerifyResponders(user.role)) {
    return NextResponse.json({ error: "Administrator role required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    throw error;
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid attendance decision." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const participation = await prisma.preventionActivityParticipant.findUnique({
    where: { id },
    include: {
      activity: { select: { id: true, status: true, endsAt: true, institutionScope: true } },
      user: { select: { institutionScope: true } },
    },
  });
  if (!participation) return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  if (
    !canStaffAccessScope(user.role, user.institutionScope, participation.activity.institutionScope) ||
    (user.role !== "SUPER_ADMIN" &&
      participation.user.institutionScope !== user.institutionScope &&
      participation.user.institutionScope !== GENERAL_COMMUNITY_SCOPE)
  ) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  }
  if (participation.status !== "REGISTERED") {
    return NextResponse.json({ error: "This registration has already been reviewed or cancelled." }, { status: 409 });
  }
  if (
    participation.activity.status === "DRAFT" ||
    participation.activity.status === "CANCELLED" ||
    participation.activity.endsAt > new Date()
  ) {
    return NextResponse.json({ error: "Attendance can be recorded only after a non-cancelled activity ends." }, { status: 409 });
  }

  const updated = await prisma.preventionActivityParticipant.update({
    where: { id },
    data: {
      status: parsed.data.status,
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
    select: { id: true, activityId: true, status: true, reviewedAt: true },
  });
  await logAudit({
    actorId: user.id,
    action: `COMMUNITY_ACTIVITY_${parsed.data.status}`,
    resourceType: "PreventionActivityParticipant",
    resourceId: id,
    outcome: "SUCCESS",
    metadata: { activityId: participation.activity.id },
  });
  return NextResponse.json({ participation: updated });
}
