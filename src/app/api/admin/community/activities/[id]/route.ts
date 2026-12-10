import { NextResponse } from "next/server";
import { canManageCommunity, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { updateCommunityActivitySchema } from "@/lib/community-activity-validation";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin activity changes are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!canManageCommunity(user.role)) {
    return NextResponse.json({ error: "Community management access required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    throw error;
  }
  const parsed = updateCommunityActivitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid activity details." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.preventionActivity.findUnique({
    where: { id },
    select: { id: true, communityId: true },
  });
  if (!existing) return NextResponse.json({ error: "Activity not found." }, { status: 404 });
  if (user.role === "COMMUNITY_LEADER") {
    const community = await prisma.community.findUnique({
      where: { leaderId: user.id },
      select: { id: true },
    });
    if (!community || existing.communityId !== community.id) {
      return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    }
  }

  const activity = await prisma.preventionActivity.update({
    where: { id },
    data: {
      ...parsed.data,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
    },
  });
  await logAudit({
    actorId: user.id,
    action: "COMMUNITY_ACTIVITY_UPDATED",
    resourceType: "PreventionActivity",
    resourceId: activity.id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ activity });
}
