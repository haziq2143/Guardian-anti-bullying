import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";

const membershipSchema = z.object({
  action: z.enum(["JOIN", "LEAVE"]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin membership requests are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const rate = await checkRateLimit(`community-membership:${user.id}`, 20, 60 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Membership request limit reached. Try again in ${rate.retryAfterSeconds}s.` },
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
  const parsed = membershipSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid membership action." }, { status: 400 });
  }

  const { id } = await context.params;
  const community = await prisma.community.findFirst({
    where: { id, status: "ACTIVE" },
    select: { id: true, leaderId: true },
  });
  if (!community) return NextResponse.json({ error: "Community not found." }, { status: 404 });

  if (parsed.data.action === "JOIN") {
    await prisma.communityMembership.upsert({
      where: { communityId_userId: { communityId: id, userId: user.id } },
      create: { communityId: id, userId: user.id },
      update: {},
    });
  } else {
    if (community.leaderId === user.id) {
      return NextResponse.json(
        { error: "Community leaders must contact a Super Admin before leaving their community." },
        { status: 409 }
      );
    }
    const membership = await prisma.communityMembership.findUnique({
      where: { communityId_userId: { communityId: id, userId: user.id } },
      select: { id: true, memberRole: true },
    });
    if (!membership || membership.memberRole !== "MEMBER") {
      return NextResponse.json({ error: "You are not a member of this community." }, { status: 409 });
    }
    await prisma.communityMembership.delete({ where: { id: membership.id } });
  }

  const membership = await prisma.communityMembership.findUnique({
    where: { communityId_userId: { communityId: id, userId: user.id } },
    select: { memberRole: true, joinedAt: true },
  });
  await logAudit({
    actorId: user.id,
    action: `COMMUNITY_MEMBERSHIP_${parsed.data.action}ED`,
    resourceType: "Community",
    resourceId: id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ membership });
}
