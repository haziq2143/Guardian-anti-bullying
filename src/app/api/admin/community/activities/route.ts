import { NextResponse } from "next/server";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { GENERAL_COMMUNITY_SCOPE } from "@/lib/constants";
import { createCommunityActivitySchema } from "@/lib/community-activity-validation";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!canVerifyResponders(user.role)) {
    return NextResponse.json({ error: "Administrator role required." }, { status: 403 });
  }

  const activities = await prisma.preventionActivity.findMany({
    where: user.role === "SUPER_ADMIN"
      ? {}
      : {
          OR: [
            { institutionScope: user.institutionScope },
            { institutionScope: GENERAL_COMMUNITY_SCOPE },
          ],
        },
    orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
    take: 100,
    include: {
      participants: {
        where: user.role === "SUPER_ADMIN"
          ? {}
          : {
              user: {
                is: {
                  OR: [
                    { institutionScope: user.institutionScope },
                    { institutionScope: GENERAL_COMMUNITY_SCOPE },
                  ],
                },
              },
            },
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, name: true, email: true } },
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
  const parsed = createCommunityActivitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid activity details." },
      { status: 400 }
    );
  }

  const activity = await prisma.preventionActivity.create({
    data: {
      ...parsed.data,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      createdById: user.id,
      institutionScope: user.institutionScope,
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
