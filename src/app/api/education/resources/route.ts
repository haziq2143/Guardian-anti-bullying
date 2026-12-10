import { NextResponse } from "next/server";
import { z } from "zod";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";
import { logAudit } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { extractYouTubeVideoId } from "@/lib/youtube";

const resourceSchema = z.object({
  title: z.string().trim().min(5).max(140),
  summary: z.string().trim().min(20).max(500),
  content: z.string().trim().max(12000).default(""),
  category: z.enum(["experiencing", "witnesses", "parents", "educators", "community"]),
  language: z.enum(["id", "en"]),
  type: z.enum(["ARTICLE", "VIDEO"]),
  youtubeUrl: z.string().trim().max(500).optional(),
}).superRefine((value, context) => {
  if (value.type === "ARTICLE" && value.content.length < 80) {
    context.addIssue({ code: "custom", path: ["content"], message: "Articles must contain at least 80 characters." });
  }
  if (value.type === "VIDEO" && !extractYouTubeVideoId(value.youtubeUrl ?? "")) {
    context.addIssue({ code: "custom", path: ["youtubeUrl"], message: "Enter a valid YouTube video link." });
  }
});

const reviewSchema = z.object({
  id: z.string().trim().min(1).max(100),
  decision: z.enum(["PUBLISHED", "REJECTED"]),
  reviewNote: z.string().trim().max(500).default(""),
});

async function contributorPermissions(userId: string) {
  const [volunteer, expert] = await Promise.all([
    prisma.preventionVolunteerApplication.findUnique({
      where: { userId },
      select: { status: true },
    }),
    prisma.educationContributorApplication.findUnique({
      where: { userId },
      select: { status: true },
    }),
  ]);
  return {
    isVerifiedContributor:
      volunteer?.status === "APPROVED" || expert?.status === "APPROVED",
    hasVerifiedVideoPermission:
      volunteer?.status === "APPROVED" || expert?.status === "APPROVED",
  };
}

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  const url = new URL(req.url);
  const category = url.searchParams.get("category") ?? undefined;
  const language = url.searchParams.get("language") ?? undefined;
  const published = await prisma.learningResource.findMany({
    where: {
      status: "PUBLISHED",
      ...(category ? { category } : {}),
      ...(language ? { language } : {}),
    },
    orderBy: { verifiedAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      summary: true,
      content: true,
      category: true,
      language: true,
      type: true,
      youtubeVideoId: true,
      verifiedAt: true,
      submittedBy: { select: { name: true } },
    },
  });
  if (!user) return NextResponse.json({ published, ownSubmissions: [], reviewQueue: [], canReview: false, canCreateVideo: false });

  const permissions = await contributorPermissions(user.id);
  const isAdmin = canVerifyResponders(user.role);
  const [ownSubmissions, reviewQueue] = await Promise.all([
    prisma.learningResource.findMany({
      where: { submittedById: user.id, status: { in: ["PENDING", "REJECTED"] } },
      orderBy: { submittedAt: "desc" },
      select: { id: true, title: true, type: true, status: true, reviewNote: true, submittedAt: true },
    }),
    isAdmin || permissions.isVerifiedContributor
      ? prisma.learningResource.findMany({
          where: { status: "PENDING", submittedById: { not: user.id } },
          orderBy: { submittedAt: "asc" },
          take: 50,
          select: {
            id: true, title: true, summary: true, content: true, category: true,
            language: true, type: true, youtubeVideoId: true, submittedAt: true,
            submittedBy: { select: { id: true, name: true } },
          },
        })
      : Promise.resolve([]),
  ]);
  return NextResponse.json({
    published,
    ownSubmissions,
    reviewQueue,
    canReview: isAdmin || permissions.isVerifiedContributor,
    canCreateVideo: isAdmin || permissions.hasVerifiedVideoPermission,
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin submissions are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const rate = await checkRateLimit(`education-resource:${user.id}`, 5, 60 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Submission limit reached. Try again later." }, { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    throw error;
  }
  const parsed = resourceSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid resource." }, { status: 400 });

  const permissions = await contributorPermissions(user.id);
  const isAdmin = canVerifyResponders(user.role);
  if (parsed.data.type === "VIDEO" && !isAdmin && !permissions.hasVerifiedVideoPermission) {
    return NextResponse.json({ error: "Only administrators and verified volunteers or experts may submit videos." }, { status: 403 });
  }

  const resource = await prisma.learningResource.create({
    data: {
      title: parsed.data.title,
      summary: parsed.data.summary,
      content: parsed.data.type === "ARTICLE" ? parsed.data.content : "",
      category: parsed.data.category,
      language: parsed.data.language,
      type: parsed.data.type,
      youtubeVideoId: parsed.data.type === "VIDEO" ? extractYouTubeVideoId(parsed.data.youtubeUrl ?? "") : null,
      submittedById: user.id,
      status: "PENDING",
    },
    select: { id: true, title: true, type: true, status: true },
  });
  await logAudit({
    actorId: user.id,
    action: "EDUCATION_RESOURCE_SUBMITTED",
    resourceType: "LearningResource",
    resourceId: resource.id,
    outcome: "SUCCESS",
    metadata: { type: resource.type, category: parsed.data.category },
  });
  return NextResponse.json({ resource }, { status: 201 });
}

export async function PATCH(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: "Cross-origin reviews are not allowed." }, { status: 403 });
  }
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = reviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid review." }, { status: 400 });

  const permissions = await contributorPermissions(user.id);
  if (!canVerifyResponders(user.role) && !permissions.isVerifiedContributor) {
    await logAudit({
      actorId: user.id,
      action: "EDUCATION_RESOURCE_REVIEW_DENIED",
      resourceType: "LearningResource",
      resourceId: parsed.data.id,
      outcome: "DENIED",
    });
    return NextResponse.json({ error: "Only administrators and verified volunteers or experts may review resources." }, { status: 403 });
  }
  const existing = await prisma.learningResource.findUnique({ where: { id: parsed.data.id } });
  if (!existing || existing.status !== "PENDING") return NextResponse.json({ error: "Pending resource not found." }, { status: 404 });
  if (existing.submittedById === user.id) return NextResponse.json({ error: "You cannot review your own submission." }, { status: 403 });

  const updated = await prisma.learningResource.updateMany({
    where: { id: existing.id, status: "PENDING" },
    data: {
      status: parsed.data.decision,
      reviewNote: parsed.data.reviewNote,
      verifiedById: user.id,
      verifiedAt: new Date(),
    },
  });
  if (!updated.count) return NextResponse.json({ error: "This submission has already been reviewed." }, { status: 409 });
  const resource = await prisma.learningResource.findUniqueOrThrow({
    where: { id: existing.id },
    select: { id: true, status: true, reviewNote: true },
  });
  await logAudit({
    actorId: user.id,
    action: `EDUCATION_RESOURCE_${parsed.data.decision}`,
    resourceType: "LearningResource",
    resourceId: resource.id,
    outcome: "SUCCESS",
  });
  return NextResponse.json({ resource });
}
