import { NextResponse } from "next/server";
import { z } from "zod";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

const issueReviewSchema = z.object({
  decision: z.enum(["RESOLVED", "DISMISSED"]),
  reviewNote: z.string().trim().max(500).optional(),
  suspendLocation: z.boolean().optional().default(false),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ issueId: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin review requests are not allowed." },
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

  const { issueId } = await context.params;

  if (!canVerifyResponders(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "SAFE_ZONE_ISSUE_REVIEW_ACCESS_DENIED",
      resourceType: "SafeZoneIssueReport",
      resourceId: issueId,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Administrator role required." },
      { status: 403 }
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

  const parsed = issueReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review decision." },
      { status: 400 }
    );
  }

  const { decision, reviewNote, suspendLocation } = parsed.data;
  const shouldSuspend = decision === "RESOLVED" && suspendLocation;
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.safeZoneIssueReport.findUnique({
      where: { id: issueId },
    });
    if (!existing) {
      return { kind: "NOT_FOUND" as const };
    }

    const claimed = await tx.safeZoneIssueReport.updateMany({
      where: { id: issueId, status: "OPEN" },
      data: {
        status: decision,
        reviewedById: user.id,
        reviewedAt: now,
        reviewNote: reviewNote ?? existing.reviewNote,
      },
    });
    if (claimed.count === 0) {
      return { kind: "ALREADY_REVIEWED" as const };
    }

    if (shouldSuspend) {
      await tx.safeZoneIssueReport.updateMany({
        where: {
          locationId: existing.locationId,
          status: "OPEN",
        },
        data: {
          status: "RESOLVED",
          reviewedById: user.id,
          reviewedAt: now,
          reviewNote:
            reviewNote ||
            "Resolved via facility removal from public directory.",
        },
      });

      await tx.safeZoneLocation.update({
        where: { id: existing.locationId },
        data: {
          status: "REJECTED",
          verifiedById: null,
          lastVerifiedAt: null,
          reviewNote: reviewNote || existing.details,
        },
      });
    }

    const updatedIssue = await tx.safeZoneIssueReport.findUniqueOrThrow({
      where: { id: issueId },
    });

    return {
      kind: "OK" as const,
      issue: updatedIssue,
      locationId: existing.locationId,
    };
  });

  if (result.kind === "NOT_FOUND") {
    return NextResponse.json(
      { error: "Inaccuracy report not found." },
      { status: 404 }
    );
  }
  if (result.kind === "ALREADY_REVIEWED") {
    return NextResponse.json(
      { error: "This inaccuracy report has already been reviewed." },
      { status: 409 }
    );
  }

  await logAudit({
    actorId: user.id,
    action: `SAFE_ZONE_ISSUE_${decision}`,
    resourceType: "SafeZoneIssueReport",
    resourceId: issueId,
    outcome: "SUCCESS",
    metadata: {
      locationId: result.locationId,
      suspendLocation: shouldSuspend,
    },
  });

  return NextResponse.json({
    issue: result.issue,
    locationSuspended: shouldSuspend,
  });
}
