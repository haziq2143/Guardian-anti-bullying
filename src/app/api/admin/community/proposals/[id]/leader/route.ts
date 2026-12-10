import { NextResponse } from "next/server";
import { z } from "zod";
import { canReviewCommunityProposals, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

const appointmentSchema = z.object({
  decision: z.literal("APPOINTED"),
});

class AppointmentConflict extends Error {}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin appointment requests are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!canReviewCommunityProposals(user.role)) {
    return NextResponse.json({ error: "Super Admin role required." }, { status: 403 });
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
  if (!appointmentSchema.safeParse(body).success) {
    return NextResponse.json({ error: "Invalid leader appointment decision." }, { status: 400 });
  }

  const { id } = await context.params;
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const proposal = await tx.communityProposal.findUnique({
        where: { id },
        include: {
          community: { select: { id: true, leaderId: true, scope: true } },
          proposer: { select: { id: true, role: true, ledCommunity: { select: { id: true } } } },
        },
      });
      if (
        !proposal ||
        proposal.communityDecision !== "APPROVED" ||
        proposal.leaderDecision !== "DECLINED" ||
        !proposal.community ||
        proposal.community.leaderId
      ) {
        throw new AppointmentConflict("This community is not awaiting a leader appointment.");
      }
      if (proposal.proposer.role !== "MEMBER" && proposal.proposer.role !== "COMMUNITY_LEADER") {
        throw new AppointmentConflict("Only a member can be appointed as Community Leader.");
      }
      if (proposal.proposer.ledCommunity) {
        throw new AppointmentConflict("This proposer already leads a community.");
      }

      await tx.community.update({
        where: { id: proposal.community.id },
        data: { leaderId: proposal.proposerId },
      });
      await tx.communityMembership.upsert({
        where: {
          communityId_userId: {
            communityId: proposal.community.id,
            userId: proposal.proposerId,
          },
        },
        create: {
          communityId: proposal.community.id,
          userId: proposal.proposerId,
          memberRole: "LEADER",
        },
        update: { memberRole: "LEADER" },
      });
      await tx.user.update({
        where: { id: proposal.proposerId },
        data: {
          role: "COMMUNITY_LEADER",
          institutionScope: proposal.community.scope,
        },
      });
      return tx.communityProposal.update({
        where: { id },
        data: {
          leaderDecision: "APPOINTED",
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
        select: { id: true, communityId: true, leaderDecision: true },
      });
    });

    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_LEADER_APPOINTED",
      resourceType: "CommunityProposal",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: { communityId: updated.communityId },
    });
    return NextResponse.json({ proposal: updated });
  } catch (error) {
    if (error instanceof AppointmentConflict) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
