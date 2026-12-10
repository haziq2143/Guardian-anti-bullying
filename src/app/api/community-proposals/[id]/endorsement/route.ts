import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";

const endorsementSchema = z.object({
  action: z.enum(["SUPPORT", "WITHDRAW"]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin endorsement requests are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const rate = await checkRateLimit(`community-endorsement:${user.id}`, 30, 60 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Support limit reached. Try again in ${rate.retryAfterSeconds}s.` },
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
  const parsed = endorsementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid proposal support action." }, { status: 400 });
  }

  const { id } = await context.params;
  const proposal = await prisma.communityProposal.findUnique({
    where: { id },
    select: { id: true, proposerId: true, communityDecision: true },
  });
  if (!proposal || proposal.communityDecision !== "PENDING") {
    return NextResponse.json({ error: "Pending proposal not found." }, { status: 404 });
  }
  if (proposal.proposerId === user.id) {
    return NextResponse.json({ error: "Proposal authors cannot endorse their own proposal." }, { status: 403 });
  }

  if (parsed.data.action === "SUPPORT") {
    await prisma.communityProposalEndorsement.upsert({
      where: { proposalId_userId: { proposalId: id, userId: user.id } },
      create: { proposalId: id, userId: user.id },
      update: {},
    });
  } else {
    await prisma.communityProposalEndorsement.deleteMany({
      where: { proposalId: id, userId: user.id },
    });
  }

  const endorsementCount = await prisma.communityProposalEndorsement.count({
    where: { proposalId: id },
  });
  await logAudit({
    actorId: user.id,
    action:
      parsed.data.action === "SUPPORT"
        ? "COMMUNITY_PROPOSAL_SUPPORTED"
        : "COMMUNITY_PROPOSAL_SUPPORT_WITHDRAWN",
    resourceType: "CommunityProposal",
    resourceId: id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ endorsementCount, endorsed: parsed.data.action === "SUPPORT" });
}
