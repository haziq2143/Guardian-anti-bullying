import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";

const reportIssueSchema = z.object({
  reason: z.enum([
    "CLOSED_PERMANENTLY",
    "PHONE_INACTIVE",
    "ADDRESS_CHANGED",
    "SERVICE_UNAVAILABLE",
    "WRONG_HOURS",
    "OTHER",
  ]),
  details: z.string().trim().min(8).max(600),
  suggestedCorrection: z.string().trim().max(300).default(""),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin issue reports are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  const limit = await checkRateLimit(
    `safe-zone:issue:${user.id}`,
    10,
    60 * 60_000
  );
  if (!limit.allowed) {
    await logAudit({
      actorId: user.id,
      action: "SAFE_ZONE_ISSUE_RATE_LIMITED",
      resourceType: "SafeZoneLocation",
      resourceId: id,
      outcome: "RATE_LIMITED",
    });
    return NextResponse.json(
      { error: `Too many reports. Try again in ${limit.retryAfterSeconds}s.` },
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

  const parsed = reportIssueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid inaccuracy report." },
      { status: 400 }
    );
  }

  const facility = await prisma.safeZoneLocation.findFirst({
    where: { id, status: "VERIFIED" },
    select: { id: true, name: true, lastVerifiedAt: true },
  });
  const isFresh =
    Boolean(facility?.lastVerifiedAt) &&
    (Date.now() - facility!.lastVerifiedAt!.getTime()) / 86_400_000 <= 365;
  if (!facility || !isFresh) {
    return NextResponse.json(
      { error: "Verified facility not found." },
      { status: 404 }
    );
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const existingOpen = await tx.safeZoneIssueReport.findFirst({
      where: {
        locationId: id,
        reportedById: user.id,
        status: "OPEN",
      },
      select: { id: true },
    });
    if (existingOpen) {
      return { duplicate: true as const };
    }

    const issue = await tx.safeZoneIssueReport.create({
      data: {
        locationId: id,
        reason: parsed.data.reason,
        details: parsed.data.details,
        suggestedCorrection: parsed.data.suggestedCorrection,
        status: "OPEN",
        reportedById: user.id,
      },
      select: {
        id: true,
        locationId: true,
        reason: true,
        details: true,
        suggestedCorrection: true,
        status: true,
        createdAt: true,
      },
    });
    return { duplicate: false as const, issue };
  });

  if (outcome.duplicate) {
    return NextResponse.json(
      { error: "You already have an open inaccuracy report for this facility." },
      { status: 409 }
    );
  }

  await logAudit({
    actorId: user.id,
    action: "SAFE_ZONE_ISSUE_REPORTED",
    resourceType: "SafeZoneLocation",
    resourceId: id,
    outcome: "SUCCESS",
    metadata: { issueId: outcome.issue.id, reason: parsed.data.reason },
  });

  return NextResponse.json({ issue: outcome.issue }, { status: 201 });
}
