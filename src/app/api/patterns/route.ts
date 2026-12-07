import { NextResponse } from "next/server";
import { canManageCases, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeIncidentPatterns } from "@/lib/pattern-analyzer";
import { logAudit } from "@/lib/audit";
import { staffScopeWhere } from "@/lib/scope";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!canManageCases(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "PATTERN_ANALYZER_DENIED",
      resourceType: "PatternAnalysis",
      resourceId: "patterns",
      outcome: "DENIED",
    });
    return NextResponse.json(
      {
        error:
          "Pattern triage analyzer is restricted to authorized Case Handlers and Administrators.",
      },
      { status: 403 }
    );
  }

  const whereScope = staffScopeWhere(user.role, user.institutionScope);

  const reports = await prisma.incidentReport.findMany({
    where: whereScope,
    select: {
      id: true,
      category: true,
      classificationType: true,
      areaCluster: true,
      approxTime: true,
      description: true,
      isSyntheticDemo: true,
      createdAt: true,
    },
  });

  const patterns = analyzeIncidentPatterns(reports);
  const syntheticCount = reports.filter((r) => r.isSyntheticDemo).length;

  return NextResponse.json({
    patterns,
    scope: user.role === "SUPER_ADMIN" ? "GLOBAL" : user.institutionScope,
    syntheticDemoCount: syntheticCount,
    liveCount: reports.length - syntheticCount,
  });
}
