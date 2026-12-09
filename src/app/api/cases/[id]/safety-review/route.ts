import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { canStaffAccessScope } from "@/lib/scope";
import { victimSafetyReviewSchema } from "@/lib/validation";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!canManageCases(user.role)) {
    return NextResponse.json(
      { error: "Case Handler or Administrator role required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const report = await prisma.incidentReport.findUnique({
    where: { id },
    select: { id: true, institutionScope: true, reporterRelationship: true },
  });
  if (!report) {
    return NextResponse.json({ error: "Case not found." }, { status: 404 });
  }
  if (!canStaffAccessScope(user.role, user.institutionScope, report.institutionScope)) {
    await logAudit({
      actorId: user.id,
      action: "VICTIM_SAFETY_REVIEW_DENIED",
      resourceType: "IncidentReport",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Case outside your institution scope." },
      { status: 403 }
    );
  }

  try {
    const parsed = victimSafetyReviewSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid safety review." },
        { status: 400 }
      );
    }

    const review = await prisma.victimSafetyReview.upsert({
      where: { reportId: id },
      create: {
        reportId: id,
        reviewerId: user.id,
        decision: parsed.data.decision,
        riskFactorsJson: JSON.stringify(parsed.data.riskFactors),
        safeContactChannel: parsed.data.safeContactChannel,
        safeContactWindow: parsed.data.safeContactWindow,
        rationale: parsed.data.rationale,
        followUpPlan: parsed.data.followUpPlan,
      },
      update: {
        reviewerId: user.id,
        decision: parsed.data.decision,
        riskFactorsJson: JSON.stringify(parsed.data.riskFactors),
        safeContactChannel: parsed.data.safeContactChannel,
        safeContactWindow: parsed.data.safeContactWindow,
        rationale: parsed.data.rationale,
        followUpPlan: parsed.data.followUpPlan,
        reviewedAt: new Date(),
      },
      include: { reviewer: { select: { id: true, name: true, role: true } } },
    });

    await logAudit({
      actorId: user.id,
      action: "VICTIM_SAFETY_REVIEW_RECORDED",
      resourceType: "IncidentReport",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: {
        decision: review.decision,
        riskFactorCount: parsed.data.riskFactors.length,
        reporterRelationship: report.reporterRelationship,
      },
    });

    return NextResponse.json({ review });
  } catch {
    return NextResponse.json(
      { error: "Unable to save the human safety review." },
      { status: 500 }
    );
  }
}
