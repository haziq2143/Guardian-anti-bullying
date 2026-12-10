import { NextResponse } from "next/server";
import { canManageCommunity, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { GENERAL_COMMUNITY_SCOPE } from "@/lib/constants";
import { createCommunityActivitySchema } from "@/lib/community-activity-validation";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!canManageCommunity(user.role)) {
    return NextResponse.json({ error: "Community management access required." }, { status: 403 });
  }

  const community = user.role === "COMMUNITY_LEADER"
    ? await prisma.community.findUnique({
        where: { leaderId: user.id },
        select: { id: true },
      })
    : null;
  if (user.role === "COMMUNITY_LEADER" && !community) {
    return NextResponse.json({ error: "Community not found." }, { status: 404 });
  }

  const activities = await prisma.preventionActivity.findMany({
    where: user.role === "SUPER_ADMIN" ? {} : { communityId: community!.id },
    orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
    take: 100,
    include: {
      participants: {
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, name: true } },
          reviewedBy: { select: { name: true } },
        },
      },
    },
  });
  return NextResponse.json({ activities }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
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
  const parsed = createCommunityActivitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid activity details." },
      { status: 400 }
    );
  }

  const community = user.role === "COMMUNITY_LEADER"
    ? await prisma.community.findUnique({
        where: { leaderId: user.id },
        select: { id: true, scope: true, status: true },
      })
    : null;
  if (user.role === "COMMUNITY_LEADER" && !community) {
    return NextResponse.json({ error: "Community not found." }, { status: 404 });
  }
  if (user.role === "COMMUNITY_LEADER" && community?.status === "SUSPENDED") {
    return NextResponse.json(
      {
        error:
          "This community is currently suspended by a Super Admin. New activities cannot be created until it is reactivated.",
      },
      { status: 403 }
    );
  }

  const activity = await prisma.preventionActivity.create({
    data: {
      ...parsed.data,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      createdById: user.id,
      institutionScope: community?.scope ?? GENERAL_COMMUNITY_SCOPE,
      communityId: community?.id ?? null,
    },
  });
  await logAudit({
    actorId: user.id,
    action: "COMMUNITY_ACTIVITY_CREATED",
    resourceType: "PreventionActivity",
    resourceId: activity.id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ activity }, { status: 201 });
}
