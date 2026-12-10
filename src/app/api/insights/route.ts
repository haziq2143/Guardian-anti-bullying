import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeIncidentPatterns } from "@/lib/pattern-analyzer";
import { staffScopeWhere } from "@/lib/scope";

const MIN_AGGREGATE_SIZE = 5;

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  const detailedAccess = Boolean(user && canManageCases(user.role));

  // Keep the same scope rules as the case queue: staff see their own
  // organization plus platform-wide general-community records.
  const scopeWhere =
    detailedAccess && user
      ? staffScopeWhere(user.role, user.institutionScope)
      : {};
  const reportWhere = scopeWhere;
  const scopedUserWhere = scopeWhere.OR
    ? { user: { is: { OR: scopeWhere.OR } } }
    : {};

  const [reports, sosCounts, verifiedResponderCount] = await Promise.all([
    prisma.incidentReport.findMany({
      where: reportWhere,
      select: {
        id: true,
        category: true,
        classificationType: true,
        areaCluster: true,
        approxTime: true,
        description: detailedAccess,
        caseStatus: true,
        isSyntheticDemo: true,
        createdAt: true,
      },
    }),
    prisma.sosSession.groupBy({
      by: ["status"],
      where: scopedUserWhere,
      _count: { _all: true },
    }),
    prisma.responderProfile.count({
      where: { ...scopedUserWhere, verificationStatus: "VERIFIED" },
    }),
  ]);

  const liveReports = reports.filter((report) => !report.isSyntheticDemo);
  const analysis = analyzeIncidentPatterns(
    liveReports.map((report) => ({ ...report, description: report.description ?? "" }))
  );
  const syntheticCount = reports.filter((r) => r.isSyntheticDemo).length;

  const statusBreakdown = liveReports.reduce<Record<string, number>>((acc, item) => {
    acc[item.caseStatus] = (acc[item.caseStatus] ?? 0) + 1;
    return acc;
  }, {});

  const publicCategories = analysis.recurringCategories.filter(
    (item) => item.count >= MIN_AGGREGATE_SIZE
  );
  const publicCategoryTotal = publicCategories.reduce((sum, item) => sum + item.count, 0);
  const recentPeriodIsSafe =
    analysis.activityChange.recent7Days >= MIN_AGGREGATE_SIZE &&
    analysis.activityChange.previous7Days >= MIN_AGGREGATE_SIZE;
  const sosTotal = sosCounts.reduce((sum, status) => sum + status._count._all, 0);

  // Public views suppress exact totals and groups below the minimum threshold.
  return NextResponse.json({
    disclosure:
      "Trend charts use live submitted reports only; synthetic demonstration records are excluded. Submissions are not independently verified by this aggregate view and do not establish incident prevalence. Small groups and detailed totals are restricted; no identity, narrative, or precise location is exposed.",
    minimumAggregateSize: MIN_AGGREGATE_SIZE,
    detailedAccess,
    qualityIndicators: detailedAccess
      ? {
          syntheticDemoCount: syntheticCount,
          liveSubmittedCount: liveReports.length,
          submittedReportsAreVerified: false,
          duplicateReportsAssessed: false,
        }
      : null,
    totals: {
      reportsCount: detailedAccess ? liveReports.length : null,
      syntheticDemoCount: detailedAccess ? syntheticCount : null,
      liveSubmittedCount: detailedAccess ? liveReports.length : null,
      verifiedRespondersCount: detailedAccess
        ? verifiedResponderCount
        : verifiedResponderCount >= MIN_AGGREGATE_SIZE
          ? verifiedResponderCount
          : null,
      sosSessionsCount: detailedAccess
        ? sosTotal
        : sosTotal >= MIN_AGGREGATE_SIZE
          ? sosTotal
          : null,
    },
    recurringCategories: detailedAccess
      ? analysis.recurringCategories
      : publicCategories.map((item) => ({
          ...item,
          sharePercent: publicCategoryTotal
            ? Math.round((item.count / publicCategoryTotal) * 100)
            : 0,
        })),
    recurringAreas: detailedAccess
      ? analysis.recurringAreas
      : analysis.recurringAreas.filter((item) => item.count >= MIN_AGGREGATE_SIZE),
    timeDistribution: detailedAccess
      ? analysis.timeDistribution
      : analysis.timeDistribution.filter((item) => item.count >= MIN_AGGREGATE_SIZE),
    activityChange: detailedAccess
      ? analysis.activityChange
      : recentPeriodIsSafe
        ? {
            deltaPercent: analysis.activityChange.deltaPercent,
            direction: analysis.activityChange.direction,
          }
        : null,
    caseStatusBreakdown: Object.entries(statusBreakdown)
      .filter(([, count]) => detailedAccess || count >= MIN_AGGREGATE_SIZE)
      .map(([status, count]) => ({ status, count })),
    sosStatusBreakdown: detailedAccess
      ? sosCounts.map((s) => ({ status: s.status, count: s._count._all }))
      : [],
    transparencyReport: {
      period: new Date().getUTCFullYear(),
      languageAvailability: ["id-ID", "en-US"],
      methodology:
        "Public values use only live de-identified aggregate records and a minimum aggregate size of 5. Synthetic demo records are excluded.",
      reportCountBand:
        liveReports.length >= MIN_AGGREGATE_SIZE
          ? `${Math.floor(liveReports.length / 5) * 5}+`
          : "<5",
      sosSessionCountBand:
        sosTotal >= MIN_AGGREGATE_SIZE
          ? `${Math.floor(sosTotal / 5) * 5}+`
          : "<5",
      verificationStatus: "DRAFT_FOR_ADMIN_REVIEW",
      limitations:
        "Counts are not independent confirmation of incidents and do not establish prevalence or individual wrongdoing.",
    },
  }, {
    headers: {
      "Cache-Control": detailedAccess ? "private, no-store" : "public, max-age=60, stale-while-revalidate=300",
    },
  });
}
