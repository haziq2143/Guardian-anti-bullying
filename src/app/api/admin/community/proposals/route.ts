import { NextResponse } from "next/server";
import { z } from "zod";
import { canReviewCommunityProposals, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

const reviewSchema = z
  .object({
    id: z.string().trim().min(1).max(100),
    communityDecision: z.enum(["APPROVED", "REJECTED"]),
    leaderDecision: z.enum(["APPOINTED", "DECLINED"]),
    reviewNote: z.string().trim().max(500).default(""),
  })
  .refine(
    ({ communityDecision, leaderDecision }) =>
      communityDecision !== "REJECTED" || leaderDecision === "DECLINED",
    { message: "A rejected community proposal cannot appoint a community leader." }
  );

class ProposalReviewConflict extends Error {}

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!canReviewCommunityProposals(user.role)) {
    return NextResponse.json({ error: "Super Admin role required." }, { status: 403 });
  }

  const proposals = await prisma.communityProposal.findMany({
    orderBy: [{ communityDecision: "asc" }, { createdAt: "asc" }],
    take: 100,
    select: {
      id: true,
      name: true,
      area: true,
      proposal: true,
      communityDecision: true,
      leaderDecision: true,
      reviewNote: true,
      reviewedAt: true,
      createdAt: true,
      proposer: {
        select: { id: true, name: true, email: true, role: true },
      },
      _count: { select: { endorsements: true } },
      community: { select: { id: true, status: true, leaderId: true } },
    },
  });
  return NextResponse.json(
    {
      proposals: proposals.map(({ _count, ...proposal }) => ({
        ...proposal,
        endorsementCount: _count.endorsements,
      })),
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PATCH(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin review requests are not allowed." }, { status: 403 });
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
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid proposal review." },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const proposal = await tx.communityProposal.findUnique({
        where: { id: parsed.data.id },
        include: {
          endorsements: { select: { userId: true } },
          proposer: { select: { id: true, role: true, ledCommunity: { select: { id: true } } } },
        },
      });
      if (!proposal || proposal.communityDecision !== "PENDING") {
        throw new ProposalReviewConflict("This proposal has already been reviewed or does not exist.");
      }

      if (
        parsed.data.communityDecision === "APPROVED" &&
        proposal.endorsements.length < 5
      ) {
        throw new ProposalReviewConflict(
          "At least five other registered users must support the proposal before approval."
        );
      }
      if (
        parsed.data.leaderDecision === "APPOINTED" &&
        proposal.proposer.role !== "MEMBER" &&
        proposal.proposer.role !== "COMMUNITY_LEADER"
      ) {
        throw new ProposalReviewConflict(
          "Only a member can be appointed as community leader."
        );
      }
      if (
        parsed.data.leaderDecision === "APPOINTED" &&
        proposal.proposer.ledCommunity
      ) {
        throw new ProposalReviewConflict(
          "This proposer already leads a community and cannot be appointed to another."
        );
      }

      let communityId: string | null = null;
      if (parsed.data.communityDecision === "APPROVED") {
        const baseSlug = proposal.name
          .normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 60);
        const community = await tx.community.create({
          data: {
            name: proposal.name,
            slug: `${baseSlug || "community"}-${proposal.id.slice(-8).toLowerCase()}`,
            area: proposal.area,
            proposal: proposal.proposal,
            leaderId:
              parsed.data.leaderDecision === "APPOINTED"
                ? proposal.proposerId
                : null,
          },
          select: { id: true, scope: true },
        });
        communityId = community.id;

        const memberIds = new Set([
          proposal.proposerId,
          ...proposal.endorsements.map(({ userId }) => userId),
        ]);
        for (const memberId of memberIds) {
          await tx.communityMembership.create({
            data: {
              communityId: community.id,
              userId: memberId,
              memberRole:
                memberId === proposal.proposerId &&
                parsed.data.leaderDecision === "APPOINTED"
                  ? "LEADER"
                  : "MEMBER",
            },
          });
        }

        if (parsed.data.leaderDecision === "APPOINTED") {
          await tx.user.update({
            where: { id: proposal.proposerId },
            data: {
              role: "COMMUNITY_LEADER",
              institutionScope: community.scope,
            },
          });
        }
      }

      return tx.communityProposal.update({
        where: { id: proposal.id },
        data: {
          communityDecision: parsed.data.communityDecision,
          leaderDecision: parsed.data.leaderDecision,
          reviewNote: parsed.data.reviewNote,
          reviewedById: user.id,
          reviewedAt: new Date(),
          communityId,
        },
        select: {
          id: true,
          communityDecision: true,
          leaderDecision: true,
          reviewNote: true,
          reviewedAt: true,
          communityId: true,
        },
      });
    });

    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_PROPOSAL_REVIEWED",
      resourceType: "CommunityProposal",
      resourceId: updated.id,
      outcome: "SUCCESS",
      metadata: {
        communityDecision: updated.communityDecision,
        leaderDecision: updated.leaderDecision,
      },
    });
    return NextResponse.json({ proposal: updated });
  } catch (error) {
    if (error instanceof ProposalReviewConflict) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
