import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";

const proposalSchema = z.object({
  name: z.string().trim().min(3).max(80),
  area: z.string().trim().min(2).max(120),
  proposal: z.string().trim().min(40).max(5000),
});

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin proposal requests are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const rate = await checkRateLimit(`community-proposal:${user.id}`, 3, 24 * 60 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Proposal limit reached. Try again in ${rate.retryAfterSeconds}s.` },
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
  const parsed = proposalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid community proposal." },
      { status: 400 }
    );
  }

  const existing = await prisma.communityProposal.findFirst({
    where: { proposerId: user.id, communityDecision: "PENDING" },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: "You already have a community proposal awaiting review." },
      { status: 409 }
    );
  }

  const proposal = await prisma.communityProposal.create({
    data: { proposerId: user.id, ...parsed.data },
    select: { id: true, name: true, area: true, communityDecision: true, createdAt: true },
  });
  await logAudit({
    actorId: user.id,
    action: "COMMUNITY_PROPOSAL_SUBMITTED",
    resourceType: "CommunityProposal",
    resourceId: proposal.id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ proposal }, { status: 201 });
}
