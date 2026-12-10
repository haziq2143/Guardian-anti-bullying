import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  const communities = await prisma.community.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ area: "asc" }, { name: "asc" }],
    take: 100,
    select: {
      id: true,
      name: true,
      slug: true,
      area: true,
      proposal: true,
      leader: { select: { id: true, name: true } },
      _count: { select: { memberships: true } },
      memberships: user
        ? {
            where: { userId: user.id },
            select: { memberRole: true },
            take: 1,
          }
        : false,
    },
  });

  const pendingProposals = await prisma.communityProposal.findMany({
    where: { communityDecision: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      area: true,
      proposal: true,
      createdAt: true,
      proposer: { select: { id: true, name: true } },
      _count: { select: { endorsements: true } },
      endorsements: user
        ? {
            where: { userId: user.id },
            select: { id: true },
            take: 1,
          }
        : false,
    },
  });

  return NextResponse.json(
    {
      communities: communities.map(({ memberships, _count, ...community }) => ({
        ...community,
        memberCount: _count.memberships,
        membership: memberships?.[0] ?? null,
      })),
      pendingProposals: pendingProposals.map(({ endorsements, _count, ...proposal }) => ({
        ...proposal,
        endorsementCount: _count.endorsements,
        endorsedByMe: Boolean(endorsements?.length),
      })),
    },
    { headers: { "Cache-Control": user ? "private, no-store" : "public, max-age=30" } }
  );
}
