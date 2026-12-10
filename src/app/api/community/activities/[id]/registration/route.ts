import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";
import { GENERAL_COMMUNITY_SCOPE } from "@/lib/constants";

const registrationSchema = z.object({
  action: z.enum(["REGISTER", "CANCEL"]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin registration requests are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const limit = await checkRateLimit(`community-activity:${user.id}`, 20, 60 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Activity request limit reached. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    throw error;
  }
  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid activity registration." },
      { status: 400 }
    );
  }

  const { id: activityId } = await context.params;
  const activity = await prisma.preventionActivity.findUnique({
    where: { id: activityId },
    select: {
      id: true,
      status: true,
      startsAt: true,
      institutionScope: true,
      communityId: true,
    },
  });
  if (!activity) {
    return NextResponse.json({ error: "Activity not found." }, { status: 404 });
  }

  if (parsed.data.action === "REGISTER") {
    const application = await prisma.preventionVolunteerApplication.findUnique({
      where: { userId: user.id },
      select: { status: true },
    });
    if (application?.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Only approved prevention volunteers can register." },
        { status: 403 }
      );
    }
    if (activity.status !== "PUBLISHED" || activity.startsAt <= new Date()) {
      return NextResponse.json({ error: "This activity is not open for registration." }, { status: 409 });
    }
    if (activity.communityId) {
      const membership = await prisma.communityMembership.findUnique({
        where: {
          communityId_userId: {
            communityId: activity.communityId,
            userId: user.id,
          },
        },
        select: { id: true },
      });
      if (!membership) {
        return NextResponse.json({ error: "Join this community before registering for its activities." }, { status: 403 });
      }
    } else if (
      user.institutionScope !== GENERAL_COMMUNITY_SCOPE &&
      user.institutionScope !== activity.institutionScope
    ) {
      return NextResponse.json({ error: "This activity is not available in your community scope." }, { status: 404 });
    }

    const existing = await prisma.preventionActivityParticipant.findUnique({
      where: { activityId_userId: { activityId, userId: user.id } },
    });
    if (existing && existing.status !== "CANCELLED") {
      return NextResponse.json({ error: "You already have an activity registration." }, { status: 409 });
    }
    const participation = await prisma.preventionActivityParticipant.upsert({
      where: { activityId_userId: { activityId, userId: user.id } },
      create: { activityId, userId: user.id },
      update: { status: "REGISTERED", reviewedById: null, reviewedAt: null },
      select: { id: true, activityId: true, status: true },
    });
    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_ACTIVITY_REGISTERED",
      resourceType: "PreventionActivity",
      resourceId: activityId,
      outcome: "SUCCESS",
    });
    return NextResponse.json({ participation }, { status: existing ? 200 : 201 });
  }

  const existing = await prisma.preventionActivityParticipant.findUnique({
    where: { activityId_userId: { activityId, userId: user.id } },
  });
  if (!existing || existing.status !== "REGISTERED") {
    return NextResponse.json({ error: "There is no active registration to cancel." }, { status: 409 });
  }
  if (activity.startsAt <= new Date()) {
    return NextResponse.json({ error: "Registration can no longer be cancelled." }, { status: 409 });
  }
  const participation = await prisma.preventionActivityParticipant.update({
    where: { id: existing.id },
    data: { status: "CANCELLED" },
    select: { id: true, activityId: true, status: true },
  });
  await logAudit({
    actorId: user.id,
    action: "COMMUNITY_ACTIVITY_REGISTRATION_CANCELLED",
    resourceType: "PreventionActivity",
    resourceId: activityId,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ participation });
}
