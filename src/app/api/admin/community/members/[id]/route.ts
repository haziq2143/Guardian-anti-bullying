import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin membership changes are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "COMMUNITY_LEADER") {
    return NextResponse.json({ error: "Community leader access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const membership = await prisma.communityMembership.findFirst({
    where: {
      id,
      memberRole: "MEMBER",
      community: { is: { leaderId: user.id } },
    },
    select: { id: true, communityId: true, userId: true },
  });
  if (!membership) return NextResponse.json({ error: "Community member not found." }, { status: 404 });

  await prisma.communityMembership.delete({ where: { id: membership.id } });
  await logAudit({
    actorId: user.id,
    action: "COMMUNITY_MEMBER_REMOVED",
    resourceType: "CommunityMembership",
    resourceId: membership.id,
    outcome: "SUCCESS",
    metadata: { communityId: membership.communityId },
  });
  return NextResponse.json({ removed: true });
}
