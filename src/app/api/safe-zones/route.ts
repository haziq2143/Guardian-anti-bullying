import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";

const safeZoneSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.enum([
    "SECURITY_POST",
    "HEALTHCARE",
    "PROTECTION_SERVICE",
    "SOCIAL_SERVICE",
    "TRUSTED_FACILITY",
    "OTHER",
  ]),
  address: z.string().trim().min(5).max(240),
  phone: z.string().trim().max(80).default(""),
  operatingHours: z.string().trim().max(160).default(""),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  sourceName: z.string().trim().min(2).max(120),
  sourceUrl: z
    .string()
    .trim()
    .url()
    .max(500)
    .refine((value) => value.startsWith("https://") || value.startsWith("http://")),
});

export async function GET() {
  const locations = await prisma.safeZoneLocation.findMany({
    where: { status: "VERIFIED" },
    select: {
      id: true,
      name: true,
      category: true,
      address: true,
      phone: true,
      operatingHours: true,
      sourceName: true,
      sourceUrl: true,
      lastVerifiedAt: true,
      latitude: true,
      longitude: true,
      _count: {
        select: {
          issueReports: {
            where: { status: "OPEN" },
          },
        },
      },
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    take: 300,
  });
  const now = Date.now();
  const publicLocations = locations
    .filter((location) => {
      if (!location.lastVerifiedAt) return false;
      const ageDays = (now - location.lastVerifiedAt.getTime()) / 86_400_000;
      return ageDays <= 365;
    })
    .map(({ _count, ...location }) => ({
      ...location,
      status: "VERIFIED" as const,
      openIssueCount: _count.issueReports,
      availabilityStatus:
        _count.issueReports > 0
          ? ("UNDER_REVIEW" as const)
          : ("VERIFIED" as const),
    }));
  return NextResponse.json(
    { locations: publicLocations },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin suggestions are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const limit = await checkRateLimit(`safe-zone:submit:${user.id}`, 5, 60 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many suggestions. Try again in ${limit.retryAfterSeconds}s.` },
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

  const parsed = safeZoneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid facility suggestion." },
      { status: 400 }
    );
  }

  const location = await prisma.safeZoneLocation.create({
    data: { ...parsed.data, submittedById: user.id },
    select: { id: true, name: true, status: true, createdAt: true },
  });
  await logAudit({
    actorId: user.id,
    action: "SAFE_ZONE_SUGGESTION_SUBMITTED",
    resourceType: "SafeZoneLocation",
    resourceId: location.id,
    outcome: "SUCCESS",
    metadata: { category: parsed.data.category },
  });
  return NextResponse.json({ location }, { status: 201 });
}
