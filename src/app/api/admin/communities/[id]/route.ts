import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isSameOriginMutation } from "@/lib/security";

const communityGovernanceSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("WARN"),
    note: z.string().trim().min(10, "Warning reason must be at least 10 characters.").max(1000),
  }),
  z.object({
    action: z.literal("CLEAR_WARNING"),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("SUSPEND"),
    reason: z.string().trim().min(10, "Suspension reason must be at least 10 characters.").max(1000),
  }),
  z.object({
    action: z.literal("REACTIVATE"),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("REMOVE_LEADER"),
    reason: z.string().trim().min(10, "Reason for removing leader must be at least 10 characters.").max(1000),
  }),
]);

async function loadCommunityDetail(id: string) {
  const community = await prisma.community.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      area: true,
      proposal: true,
      scope: true,
      status: true,
      warningCount: true,
      warningNote: true,
      warnedAt: true,
      suspensionReason: true,
      suspendedAt: true,
      createdAt: true,
      updatedAt: true,
      leader: { select: { id: true, name: true, email: true, role: true } },
      memberships: {
        orderBy: [{ memberRole: "asc" }, { joinedAt: "asc" }],
        select: {
          id: true,
          memberRole: true,
          joinedAt: true,
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      },
      activities: {
        orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
        take: 100,
        select: {
          id: true,
          title: true,
          description: true,
          format: true,
          location: true,
          startsAt: true,
          endsAt: true,
          status: true,
          createdAt: true,
          participants: {
            select: { status: true },
          },
        },
      },
    },
  });

  if (!community) return null;

  const moderationHistory = await prisma.auditLog.findMany({
    where: {
      resourceType: "Community",
      resourceId: id,
    },
    orderBy: { createdAt: "desc" },
    take: 25,
    select: {
      id: true,
      action: true,
      outcome: true,
      metadataJson: true,
      createdAt: true,
      actor: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  return {
    community: {
      id: community.id,
      name: community.name,
      slug: community.slug,
      area: community.area,
      proposal: community.proposal,
      scope: community.scope,
      status: community.status,
      warningCount: community.warningCount,
      warningNote: community.warningNote,
      warnedAt: community.warnedAt,
      suspensionReason: community.suspensionReason,
      suspendedAt: community.suspendedAt,
      createdAt: community.createdAt,
      updatedAt: community.updatedAt,
      leader: community.leader,
      memberCount: community.memberships.length,
      activityCount: community.activities.length,
    },
    members: community.memberships,
    activities: community.activities.map(({ participants, ...act }) => ({
      ...act,
      registeredCount: participants.filter(
        (p) => p.status === "REGISTERED" || p.status === "VERIFIED"
      ).length,
      verifiedCount: participants.filter((p) => p.status === "VERIFIED").length,
    })),
    moderationHistory,
  };
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { id } = await context.params;
    if (user.role !== "SUPER_ADMIN") {
      await logAudit({
        actorId: user.id,
        action: "COMMUNITY_OVERSIGHT_DENIED",
        resourceType: "Community",
        resourceId: id,
        outcome: "DENIED",
      });
      return NextResponse.json(
        { error: "Super Administrator access required to inspect community governance details." },
        { status: 403 }
      );
    }

    const detail = await loadCommunityDetail(id);
    if (!detail) {
      return NextResponse.json({ error: "Community not found." }, { status: 404 });
    }

    return NextResponse.json(detail, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    console.error("[ADMIN_COMMUNITY_DETAIL_GET_ERROR]", err);
    return NextResponse.json(
      {
        error:
          "Unable to load community details. Please restart the server if the schema was recently updated.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin governance actions are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (user.role !== "SUPER_ADMIN") {
    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_GOVERNANCE_DENIED",
      resourceType: "Community",
      resourceId: id,
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Super Administrator access required for community governance actions." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = communityGovernanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid governance action." },
      { status: 400 }
    );
  }

  const existing = await prisma.community.findUnique({
    where: { id },
    include: { leader: { select: { id: true, name: true, role: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Community not found." }, { status: 404 });
  }

  const payload = parsed.data;
  const now = new Date();

  if (payload.action === "WARN") {
    await prisma.community.update({
      where: { id },
      data: {
        warningCount: { increment: 1 },
        warningNote: payload.note,
        warnedAt: now,
      },
    });
    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_WARNED",
      resourceType: "Community",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: {
        note: payload.note,
        warningCount: existing.warningCount + 1,
      },
    });
  } else if (payload.action === "CLEAR_WARNING") {
    await prisma.community.update({
      where: { id },
      data: {
        warningNote: "",
        warnedAt: null,
      },
    });
    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_WARNING_CLEARED",
      resourceType: "Community",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: { note: payload.note ?? "" },
    });
  } else if (payload.action === "SUSPEND") {
    if (existing.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Community is already suspended." },
        { status: 409 }
      );
    }
    await prisma.community.update({
      where: { id },
      data: {
        status: "SUSPENDED",
        suspensionReason: payload.reason,
        suspendedAt: now,
      },
    });
    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_SUSPENDED",
      resourceType: "Community",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: { reason: payload.reason },
    });
  } else if (payload.action === "REACTIVATE") {
    if (existing.status === "ACTIVE") {
      return NextResponse.json(
        { error: "Community is already active." },
        { status: 409 }
      );
    }
    await prisma.community.update({
      where: { id },
      data: {
        status: "ACTIVE",
        suspensionReason: "",
        suspendedAt: null,
      },
    });
    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_REACTIVATED",
      resourceType: "Community",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: { note: payload.note ?? "" },
    });
  } else if (payload.action === "REMOVE_LEADER") {
    if (!existing.leaderId) {
      return NextResponse.json(
        { error: "This community does not currently have an appointed leader." },
        { status: 409 }
      );
    }
    const previousLeaderId = existing.leaderId;
    await prisma.$transaction([
      prisma.community.update({
        where: { id },
        data: { leaderId: null },
      }),
      prisma.communityMembership.updateMany({
        where: { communityId: id, userId: previousLeaderId },
        data: { memberRole: "MEMBER" },
      }),
      ...(existing.leader?.role === "COMMUNITY_LEADER"
        ? [
            prisma.user.update({
              where: { id: previousLeaderId },
              data: { role: "MEMBER" },
            }),
          ]
        : []),
    ]);
    await logAudit({
      actorId: user.id,
      action: "COMMUNITY_LEADER_REMOVED",
      resourceType: "Community",
      resourceId: id,
      outcome: "SUCCESS",
      metadata: {
        previousLeaderId,
        previousLeaderName: existing.leader?.name ?? "",
        reason: payload.reason,
      },
    });
  }

  const updatedDetail = await loadCommunityDetail(id);
  return NextResponse.json(updatedDetail);
}
