import { NextResponse } from "next/server";
import { canManageCommunity, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const user = await getSessionUserFromRequest(req);
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (!canManageCommunity(user.role)) {
      return NextResponse.json({ error: "Community leader access required." }, { status: 403 });
    }

    if (user.role === "SUPER_ADMIN") {
      const communities = await prisma.community.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        take: 100,
        select: {
          id: true,
          name: true,
          slug: true,
          area: true,
          proposal: true,
          status: true,
          warningCount: true,
          warningNote: true,
          warnedAt: true,
          suspensionReason: true,
          suspendedAt: true,
          createdAt: true,
          leader: { select: { id: true, name: true, email: true } },
          _count: { select: { memberships: true, activities: true } },
        },
      });
      return NextResponse.json(
        {
          communities: communities.map(({ _count, ...community }) => ({
            ...community,
            memberCount: _count.memberships,
            activityCount: _count.activities,
          })),
        },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const community = await prisma.community.findUnique({
      where: { leaderId: user.id },
      select: {
        id: true,
        name: true,
        area: true,
        proposal: true,
        status: true,
        warningCount: true,
        warningNote: true,
        warnedAt: true,
        suspensionReason: true,
        suspendedAt: true,
        createdAt: true,
        _count: { select: { memberships: true, activities: true } },
      },
    });
    if (!community) {
      return NextResponse.json(
        { error: "Your community is not available. Contact a Super Admin for help." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        community: {
          ...community,
          memberCount: community._count.memberships,
          activityCount: community._count.activities,
          _count: undefined,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[ADMIN_COMMUNITY_GET_ERROR]", err);
    return NextResponse.json(
      {
        error:
          "Unable to load community data. If you recently updated the database schema, please restart the server.",
      },
      { status: 500 }
    );
  }
}
