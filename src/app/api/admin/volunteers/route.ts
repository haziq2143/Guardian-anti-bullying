import { NextResponse } from "next/server";
import { z } from "zod";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import type { AuthUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";
import { canStaffAccessScope } from "@/lib/scope";
import { GENERAL_COMMUNITY_SCOPE } from "@/lib/constants";

const reviewSchema = z.object({
  id: z.string().trim().min(1).max(100),
  decision: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().trim().max(500).default(""),
});

type AdminAuthorization = { user: AuthUser } | { response: NextResponse };

async function getAuthorizedAdmin(req: Request): Promise<AdminAuthorization> {
  const user = await getSessionUserFromRequest(req);
  if (!user) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (!canVerifyResponders(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "VOLUNTEER_REVIEW_ACCESS_DENIED",
      resourceType: "PreventionVolunteerApplication",
      resourceId: "queue",
      outcome: "DENIED",
    });
    return { response: NextResponse.json({ error: "Administrator role required." }, { status: 403 }) };
  }
  return { user };
}

export async function GET(req: Request): Promise<NextResponse> {
  const authorization = await getAuthorizedAdmin(req);
  if ("response" in authorization) return authorization.response;

  const applications = await prisma.preventionVolunteerApplication.findMany({
    where:
      authorization.user.role === "SUPER_ADMIN"
        ? {}
        : {
            OR: [
              { user: { is: { institutionScope: authorization.user.institutionScope } } },
              { user: { is: { institutionScope: GENERAL_COMMUNITY_SCOPE } } },
            ],
          },
    orderBy: [{ status: "asc" }, { appliedAt: "desc" }],
    include: {
      user: { select: { id: true, name: true, email: true } },
      reviewedBy: { select: { id: true, name: true } },
    },
  });
  return NextResponse.json({ applications });
}

export async function PATCH(req: Request): Promise<NextResponse> {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin review requests are not allowed." }, { status: 403 });
  }
  const authorization = await getAuthorizedAdmin(req);
  if ("response" in authorization) return authorization.response;
  const { user } = authorization;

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
      { error: parsed.error.issues[0]?.message ?? "Invalid review decision." },
      { status: 400 }
    );
  }
  const existing = await prisma.preventionVolunteerApplication.findUnique({
    where: { id: parsed.data.id },
    include: { user: { select: { institutionScope: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }
  if (
    !canStaffAccessScope(user.role, user.institutionScope, existing.user.institutionScope)
  ) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }

  const application = await prisma.preventionVolunteerApplication.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.decision,
      reviewNote: parsed.data.reviewNote,
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
    select: { id: true, status: true, reviewNote: true, reviewedAt: true },
  });
  await logAudit({
    actorId: user.id,
    action: `PREVENTION_VOLUNTEER_${parsed.data.decision}`,
    resourceType: "PreventionVolunteerApplication",
    resourceId: application.id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ application });
}
