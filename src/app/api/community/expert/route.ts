import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";

const applicationSchema = z.object({
  expertise: z.string().trim().min(3).max(120),
  qualifications: z.string().trim().min(40).max(2000),
});

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const application = await prisma.educationContributorApplication.findUnique({
    where: { userId: user.id },
    select: { id: true, expertise: true, qualifications: true, status: true, reviewNote: true, appliedAt: true, reviewedAt: true },
  });
  return NextResponse.json({ application }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) return NextResponse.json({ error: "Cross-origin applications are not allowed." }, { status: 403 });
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const rate = await checkRateLimit(`education-expert:${user.id}`, 3, 24 * 60 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Application limit reached. Try again later." }, { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    throw error;
  }
  const parsed = applicationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid expert application." }, { status: 400 });

  const existing = await prisma.educationContributorApplication.findUnique({ where: { userId: user.id } });
  if (existing && existing.status !== "REJECTED") {
    return NextResponse.json({ error: "An application is already pending or approved." }, { status: 409 });
  }
  const application = existing
    ? await prisma.educationContributorApplication.update({
        where: { id: existing.id },
        data: { ...parsed.data, status: "PENDING", reviewNote: "", reviewedById: null, reviewedAt: null, appliedAt: new Date() },
        select: { id: true, status: true, appliedAt: true },
      })
    : await prisma.educationContributorApplication.create({
        data: { userId: user.id, ...parsed.data },
        select: { id: true, status: true, appliedAt: true },
      });
  await logAudit({
    actorId: user.id,
    action: "EDUCATION_EXPERT_APPLICATION_SUBMITTED",
    resourceType: "EducationContributorApplication",
    resourceId: application.id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ application }, { status: 201 });
}
