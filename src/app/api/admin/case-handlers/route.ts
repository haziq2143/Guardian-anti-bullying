import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import type { AuthUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";
import { GENERAL_COMMUNITY_SCOPE } from "@/lib/constants";

const reviewSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("APPROVE"),
    applicationId: z.string().trim().min(1).max(100),
    assignedScope: z.string().trim().max(60).optional(),
    reviewNote: z.string().trim().max(500).default(""),
    credentialsVerified: z.literal(true, {
      message:
        "Please confirm you have verified the applicant's CV, LinkedIn profile, and reference before appointing.",
    }),
  }),
  z.object({
    action: z.literal("REJECT"),
    applicationId: z.string().trim().min(1).max(100),
    reviewNote: z.string().trim().max(500).default(""),
  }),
  z.object({
    action: z.literal("REVOKE"),
    userId: z.string().trim().min(1).max(100),
    reviewNote: z
      .string()
      .trim()
      .min(5, "Please provide a brief reason for revoking the Case Handler role.")
      .max(500),
  }),
]);

function normalizeScope(input: string | undefined): string {
  const cleaned = (input ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return cleaned || GENERAL_COMMUNITY_SCOPE;
}

async function requireSuperAdmin(
  req: Request
): Promise<{ user: AuthUser } | { response: NextResponse }> {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return {
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  if (user.role !== "SUPER_ADMIN") {
    await logAudit({
      actorId: user.id,
      action: "CASE_HANDLER_ADMIN_ACCESS_DENIED",
      resourceType: "CaseHandlerApplication",
      resourceId: "queue",
      outcome: "DENIED",
      metadata: { role: user.role },
    });
    return {
      response: NextResponse.json(
        { error: "Platform Super Admin role is required to appoint or revoke Case Handlers." },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export async function GET(req: Request): Promise<NextResponse> {
  const auth = await requireSuperAdmin(req);
  if ("response" in auth) return auth.response;

  try {
    const [applications, activeHandlers] = await Promise.all([
      prisma.caseHandlerApplication.findMany({
        orderBy: [{ status: "asc" }, { appliedAt: "desc" }],
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              institutionScope: true,
            },
          },
          reviewedBy: { select: { id: true, name: true } },
        },
      }),
      prisma.user.findMany({
        where: { role: "CASE_HANDLER" },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          institutionScope: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              reportsAssigned: true,
              safetyReviews: true,
            },
          },
        },
      }),
    ]);

    const safeApplications = applications.map(
      ({ cvStoredName, ...rest }) => ({
        ...rest,
        hasCv: Boolean(cvStoredName),
      })
    );

    return NextResponse.json(
      { applications: safeApplications, activeHandlers },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[ADMIN_CASE_HANDLERS_GET_ERROR]", err);
    return NextResponse.json(
      { error: "Failed to load Case Handler queue." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request): Promise<NextResponse> {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin review requests are not allowed." },
      { status: 403 }
    );
  }

  const auth = await requireSuperAdmin(req);
  if ("response" in auth) return auth.response;
  const { user: admin } = auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid Case Handler decision." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date();

  if (data.action === "APPROVE") {
    const application = await prisma.caseHandlerApplication.findUnique({
      where: { id: data.applicationId },
      include: {
        user: { select: { id: true, role: true, email: true, name: true } },
      },
    });
    if (!application) {
      return NextResponse.json(
        { error: "Case Handler application not found." },
        { status: 404 }
      );
    }
    if (application.status !== "PENDING") {
      return NextResponse.json(
        { error: `Application is already ${application.status}.` },
        { status: 409 }
      );
    }
    if (application.user.role !== "MEMBER") {
      return NextResponse.json(
        {
          error: `Cannot appoint user with role ${application.user.role}. Only regular MEMBER accounts can be promoted.`,
        },
        { status: 409 }
      );
    }
    if (!application.cvStoredName || !application.linkedinUrl) {
      return NextResponse.json(
        {
          error:
            "Cannot appoint Case Handler without verified CV PDF and LinkedIn credentials.",
        },
        { status: 400 }
      );
    }

    const assignedScope = normalizeScope(
      data.assignedScope || application.requestedScope
    );

    const [updatedApp, updatedUser] = await prisma.$transaction([
      prisma.caseHandlerApplication.update({
        where: { id: application.id },
        data: {
          status: "APPROVED",
          requestedScope: assignedScope,
          reviewNote: data.reviewNote,
          reviewedById: admin.id,
          reviewedAt: now,
        },
        select: {
          id: true,
          status: true,
          requestedScope: true,
          reviewNote: true,
          reviewedAt: true,
        },
      }),
      prisma.user.update({
        where: { id: application.userId },
        data: {
          role: "CASE_HANDLER",
          institutionScope: assignedScope,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          institutionScope: true,
        },
      }),
    ]);

    await logAudit({
      actorId: admin.id,
      action: "CASE_HANDLER_APPOINTED",
      resourceType: "User",
      resourceId: updatedUser.id,
      outcome: "SUCCESS",
      metadata: {
        applicationId: application.id,
        assignedScope,
      },
    });

    return NextResponse.json({ application: updatedApp, user: updatedUser });
  }

  if (data.action === "REJECT") {
    const application = await prisma.caseHandlerApplication.findUnique({
      where: { id: data.applicationId },
    });
    if (!application) {
      return NextResponse.json(
        { error: "Case Handler application not found." },
        { status: 404 }
      );
    }
    if (application.status !== "PENDING") {
      return NextResponse.json(
        { error: `Application is already ${application.status}.` },
        { status: 409 }
      );
    }

    const updatedApp = await prisma.caseHandlerApplication.update({
      where: { id: application.id },
      data: {
        status: "REJECTED",
        reviewNote: data.reviewNote,
        reviewedById: admin.id,
        reviewedAt: now,
      },
      select: {
        id: true,
        status: true,
        reviewNote: true,
        reviewedAt: true,
      },
    });

    await logAudit({
      actorId: admin.id,
      action: "CASE_HANDLER_APPLICATION_REJECTED",
      resourceType: "CaseHandlerApplication",
      resourceId: application.id,
      outcome: "SUCCESS",
    });

    return NextResponse.json({ application: updatedApp });
  }

  // REVOKE action — demotes an active CASE_HANDLER back to MEMBER.
  const targetUser = await prisma.user.findUnique({
    where: { id: data.userId },
    select: { id: true, role: true, name: true, email: true },
  });
  if (!targetUser) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  if (targetUser.role !== "CASE_HANDLER") {
    return NextResponse.json(
      { error: "Target user does not currently hold the Case Handler role." },
      { status: 409 }
    );
  }

  const updatedUser = await prisma.user.update({
    where: { id: targetUser.id },
    data: {
      role: "MEMBER",
      institutionScope: GENERAL_COMMUNITY_SCOPE,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      institutionScope: true,
    },
  });

  await prisma.caseHandlerApplication.updateMany({
    where: { userId: targetUser.id },
    data: {
      status: "REVOKED",
      reviewNote: data.reviewNote,
      reviewedById: admin.id,
      reviewedAt: now,
    },
  });

  await logAudit({
    actorId: admin.id,
    action: "CASE_HANDLER_REVOKED",
    resourceType: "User",
    resourceId: targetUser.id,
    outcome: "SUCCESS",
    metadata: { reason: data.reviewNote },
  });

  return NextResponse.json({ user: updatedUser });
}
