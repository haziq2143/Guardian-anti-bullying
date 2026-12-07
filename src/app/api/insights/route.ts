import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { analyzeIncidentPatterns } from "@/lib/pattern-analyzer";

export async function GET() {
  const [reports, sosCounts, verifiedResponderCount] = await Promise.all([
    prisma.incidentReport.findMany({
      select: {
        id: true,
        category: true,
        classificationType: true,
        areaCluster: true,
        approxTime: true,
        description: true,
        caseStatus: true,
        isSyntheticDemo: true,
        createdAt: true,
      },
    }),
    prisma.sosSession.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.responderProfile.count({
      where: { verificationStatus: "VERIFIED" },
    }),
  ]);

  const analysis = analyzeIncidentPatterns(reports);
  const syntheticCount = reports.filter((r) => r.isSyntheticDemo).length;

  const statusBreakdown = reports.reduce<Record<string, number>>((acc, item) => {
    acc[item.caseStatus] = (acc[item.caseStatus] ?? 0) + 1;
    return acc;
  }, {});

  // Only de-identified aggregate metrics are returned — never narrative descriptions, user IDs, or exact coordinates.
  return NextResponse.json({
    disclosure:
      "Includes de-identified synthetic demonstration seed records alongside live platform submissions for safe competition showcase. Metrics do not establish guilt or measure prevalence across unreporting populations.",
    totals: {
      reportsCount: reports.length,
      syntheticDemoCount: syntheticCount,
      liveSubmittedCount: reports.length - syntheticCount,
      verifiedRespondersCount: verifiedResponderCount,
      sosSessionsCount: sosCounts.reduce((sum, s) => sum + s._count._all, 0),
    },
    recurringCategories: analysis.recurringCategories,
    recurringAreas: analysis.recurringAreas,
    timeDistribution: analysis.timeDistribution,
    activityChange: analysis.activityChange,
    caseStatusBreakdown: Object.entries(statusBreakdown).map(([status, count]) => ({
      status,
      count,
    })),
    sosStatusBreakdown: sosCounts.map((s) => ({
      status: s.status,
      count: s._count._all,
    })),
  });
}
