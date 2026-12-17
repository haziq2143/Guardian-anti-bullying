import { NextResponse } from "next/server";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

const ISSUE_RANK: Record<string, number> = {
  OPEN: 0,
  RESOLVED: 1,
  DISMISSED: 2,
};

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!canVerifyResponders(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "SAFE_ZONE_REVIEW_ACCESS_DENIED",
      resourceType: "SafeZoneLocation",
      resourceId: "queue",
      outcome: "DENIED",
    });
    return NextResponse.json({ error: "Administrator role required." }, { status: 403 });
  }

  const rawLocations = await prisma.safeZoneLocation.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      submittedBy: { select: { id: true, name: true, email: true } },
      verifiedBy: { select: { id: true, name: true } },
      issueReports: {
        orderBy: [{ createdAt: "desc" }],
        include: {
          reportedBy: { select: { id: true, name: true, email: true } },
          reviewedBy: { select: { id: true, name: true } },
        },
      },
    },
  });

  const locations = rawLocations
    .map((location) => {
      const sortedIssues = [...location.issueReports].sort(
        (a, b) => (ISSUE_RANK[a.status] ?? 9) - (ISSUE_RANK[b.status] ?? 9)
      );
      const openIssueCount = sortedIssues.filter(
        (issue) => issue.status === "OPEN"
      ).length;
      return {
        ...location,
        issueReports: sortedIssues,
        openIssueCount,
      };
    })
    .sort((a, b) => {
      if (b.openIssueCount !== a.openIssueCount) {
        return b.openIssueCount - a.openIssueCount;
      }
      return 0;
    });

  return NextResponse.json({ locations });
}
