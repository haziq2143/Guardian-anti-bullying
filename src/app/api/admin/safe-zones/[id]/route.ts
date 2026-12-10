import { NextResponse } from "next/server";
import { z } from "zod";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

const reviewSchema = z.object({
  decision: z.enum(["VERIFIED", "REJECTED"]).optional(),
  reviewNote: z.string().trim().max(500).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  category: z.enum([
    "SECURITY_POST",
    "HEALTHCARE",
    "PROTECTION_SERVICE",
    "SOCIAL_SERVICE",
    "TRUSTED_FACILITY",
    "OTHER",
  ]).optional(),
  address: z.string().trim().min(5).max(240).optional(),
  phone: z.string().trim().max(80).optional(),
  operatingHours: z.string().trim().max(160).optional(),
  sourceName: z.string().trim().min(2).max(120).optional(),
  sourceUrl: z.string().trim().url().max(500)
    .refine((value) => value.startsWith("https://") || value.startsWith("http://"))
    .optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
}).refine(
  (value) => value.decision !== undefined || Object.keys(value).some((key) => key !== "reviewNote"),
  { message: "Provide a review decision or facility information to update." }
);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin review requests are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!canVerifyResponders(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "SAFE_ZONE_REVIEW_ACCESS_DENIED",
      resourceType: "SafeZoneLocation",
      resourceId: "review",
      outcome: "DENIED",
    });
    return NextResponse.json({ error: "Administrator role required." }, { status: 403 });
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
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review decision." },
      { status: 400 }
    );
  }
  const { id } = await context.params;
  const existing = await prisma.safeZoneLocation.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Facility suggestion not found." }, { status: 404 });
  }

  const { decision, reviewNote, ...facilityChanges } = parsed.data;
  const hasFacilityChanges = Object.keys(facilityChanges).length > 0;
  const location = await prisma.safeZoneLocation.update({
    where: { id },
    data: {
      ...facilityChanges,
      status: decision ?? (hasFacilityChanges ? "PENDING" : existing.status),
      verifiedById: decision === "VERIFIED"
        ? user.id
        : decision === "REJECTED" || hasFacilityChanges
          ? null
          : existing.verifiedById,
      lastVerifiedAt: decision === "VERIFIED"
        ? new Date()
        : decision === "REJECTED" || hasFacilityChanges
          ? null
          : existing.lastVerifiedAt,
      reviewNote: reviewNote ?? existing.reviewNote,
    },
  });
  await logAudit({
    actorId: user.id,
    action: decision
      ? `SAFE_ZONE_${decision}`
      : "SAFE_ZONE_INFORMATION_UPDATED",
    resourceType: "SafeZoneLocation",
    resourceId: id,
    outcome: "SUCCESS",
    metadata: { category: location.category },
  });
  return NextResponse.json({ location });
}
