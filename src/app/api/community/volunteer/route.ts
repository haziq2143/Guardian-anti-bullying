import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";

const applicationSchema = z.object({
  motivation: z.string().trim().min(20).max(1200),
  privacyAcknowledged: z.literal(true),
});

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const application = await prisma.preventionVolunteerApplication.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      motivation: true,
      status: true,
      reviewNote: true,
      appliedAt: true,
      reviewedAt: true,
    },
  });
  return NextResponse.json(
    { application },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin application submissions are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const limit = await checkRateLimit(`volunteer:apply:${user.id}`, 3, 24 * 60 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Application limit reached. Try again in ${limit.retryAfterSeconds}s.` },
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
  const parsed = applicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid volunteer application." },
      { status: 400 }
    );
  }

  const existing = await prisma.preventionVolunteerApplication.findUnique({
    where: { userId: user.id },
  });
  if (existing && existing.status !== "REJECTED") {
    return NextResponse.json(
      { error: "An application is already pending or approved." },
      { status: 409 }
    );
  }

  const application = existing
    ? await prisma.preventionVolunteerApplication.update({
        where: { id: existing.id },
        data: {
          motivation: parsed.data.motivation,
          status: "PENDING",
          reviewNote: "",
          reviewedById: null,
          reviewedAt: null,
          appliedAt: new Date(),
        },
        select: { id: true, status: true, appliedAt: true },
      })
    : await prisma.preventionVolunteerApplication.create({
        data: { userId: user.id, motivation: parsed.data.motivation },
        select: { id: true, status: true, appliedAt: true },
      });

  await logAudit({
    actorId: user.id,
    action: "PREVENTION_VOLUNTEER_APPLICATION_SUBMITTED",
    resourceType: "PreventionVolunteerApplication",
    resourceId: application.id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ application }, { status: 201 });
}
