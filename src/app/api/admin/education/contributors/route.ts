import { NextResponse } from "next/server";
import { z } from "zod";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import type { AuthUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

const reviewSchema = z.object({
  id: z.string().trim().min(1).max(100),
  decision: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().trim().max(500).default(""),
});

type AdminAuthorization = { user: AuthUser } | { response: NextResponse };

async function admin(req: Request): Promise<AdminAuthorization> {
  const user = await getSessionUserFromRequest(req);
  if (!user) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (!canVerifyResponders(user.role)) return { response: NextResponse.json({ error: "Administrator role required." }, { status: 403 }) };
  return { user };
}

export async function GET(req: Request) {
  const auth = await admin(req);
  if ("response" in auth) return auth.response;
  const applications = await prisma.educationContributorApplication.findMany({
    orderBy: [{ status: "asc" }, { appliedAt: "asc" }],
    take: 100,
    include: {
      user: { select: { id: true, name: true, email: true } },
      reviewedBy: { select: { name: true } },
    },
  });
  return NextResponse.json({ applications }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(req: Request) {
  if (!isSameOriginMutation(req)) return NextResponse.json({ error: "Cross-origin review requests are not allowed." }, { status: 403 });
  const auth = await admin(req);
  if ("response" in auth) return auth.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    throw error;
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid review." }, { status: 400 });
  const existing = await prisma.educationContributorApplication.findUnique({ where: { id: parsed.data.id } });
  if (!existing) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  const application = await prisma.educationContributorApplication.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.decision,
      reviewNote: parsed.data.reviewNote,
      reviewedById: auth.user.id,
      reviewedAt: new Date(),
    },
    select: { id: true, status: true, reviewNote: true, reviewedAt: true },
  });
  await logAudit({
    actorId: auth.user.id,
    action: `EDUCATION_EXPERT_${parsed.data.decision}`,
    resourceType: "EducationContributorApplication",
    resourceId: application.id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ application });
}
