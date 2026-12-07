export interface AnalyzerInputReport {
  id: string;
  category: string;
  classificationType: string;
  areaCluster: string;
  approxTime: string;
  description: string;
  createdAt: Date;
}

export interface PatternInsightResult {
  totalAnalyzed: number;
  disclaimer: string;
  recurringCategories: { category: string; count: number; sharePercent: number }[];
  recurringAreas: { areaCluster: string; count: number }[];
  timeDistribution: { bucket: string; count: number }[];
  activityChange: {
    recent7Days: number;
    previous7Days: number;
    deltaPercent: number | null;
    direction: "INCREASE" | "DECREASE" | "STABLE" | "INSUFFICIENT_HISTORY";
  };
  similarityClusters: {
    clusterLabel: string;
    sharedKeywords: string[];
    reportCount: number;
    areaClusters: string[];
  }[];
}

const STOPWORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "pada", "untuk", "dengan", "atau", "adalah",
  "the", "and", "in", "on", "at", "to", "for", "with", "that", "this", "was",
  "were", "has", "have", "from", "they", "them", "she", "him", "her", "after",
  "during", "near", "around", "about", "reported", "user", "student", "person",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
}

function parseTimeBucket(approxTime: string, createdAt: Date): string {
  const lower = approxTime.toLowerCase();
  if (/morning|pagi|0[6-9]:|1[0-1]:/.test(lower)) return "Morning (06:00–11:59)";
  if (/afternoon|siang|sore|1[2-7]:/.test(lower)) return "Afternoon (12:00–17:59)";
  if (/evening|night|malam|1[8-9]:|2[0-3]:/.test(lower)) return "Evening / Night (18:00–23:59)";
  if (/late|dini|0[0-5]:/.test(lower)) return "Late Night (00:00–05:59)";
  const hr = createdAt.getHours();
  if (hr >= 6 && hr < 12) return "Morning (06:00–11:59)";
  if (hr >= 12 && hr < 18) return "Afternoon (12:00–17:59)";
  if (hr >= 18) return "Evening / Night (18:00–23:59)";
  return "Late Night (00:00–05:59)";
}

/**
 * Transparent rule-based pattern analyzer.
 * Summarizes recurring reported trends without accusing, ranking, or diagnosing anyone.
 */
export function analyzeIncidentPatterns(
  reports: AnalyzerInputReport[],
  now = new Date()
): PatternInsightResult {
  const totalAnalyzed = reports.length;
  const catCounts = new Map<string, number>();
  const areaCounts = new Map<string, number>();
  const timeCounts = new Map<string, number>();

  const msDay = 24 * 60 * 60 * 1000;
  let recent7Days = 0;
  let previous7Days = 0;

  for (const r of reports) {
    catCounts.set(r.category, (catCounts.get(r.category) ?? 0) + 1);
    areaCounts.set(r.areaCluster, (areaCounts.get(r.areaCluster) ?? 0) + 1);
    const bucket = parseTimeBucket(r.approxTime, r.createdAt);
    timeCounts.set(bucket, (timeCounts.get(bucket) ?? 0) + 1);

    const ageDays = (now.getTime() - r.createdAt.getTime()) / msDay;
    if (ageDays <= 7) recent7Days += 1;
    else if (ageDays <= 14) previous7Days += 1;
  }

  const recurringCategories = [...catCounts.entries()]
    .map(([category, count]) => ({
      category,
      count,
      sharePercent: totalAnalyzed ? Math.round((count / totalAnalyzed) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const recurringAreas = [...areaCounts.entries()]
    .map(([areaCluster, count]) => ({ areaCluster, count }))
    .filter((a) => a.count >= 1)
    .sort((a, b) => b.count - a.count);

  const timeDistribution = [...timeCounts.entries()]
    .map(([bucket, count]) => ({ bucket, count }))
    .sort((a, b) => b.count - a.count);

  let deltaPercent: number | null = null;
  let direction: PatternInsightResult["activityChange"]["direction"] =
    "INSUFFICIENT_HISTORY";
  if (previous7Days > 0) {
    deltaPercent = Math.round(((recent7Days - previous7Days) / previous7Days) * 100);
    direction =
      deltaPercent > 15 ? "INCREASE" : deltaPercent < -15 ? "DECREASE" : "STABLE";
  } else if (recent7Days > 0) {
    direction = "INSUFFICIENT_HISTORY";
  }

  // Group reports by dominant keyword overlap (deterministic Jaccard >= 0.25)
  const tokenized = reports.map((r) => ({
    report: r,
    tokens: new Set(tokenize(r.description)),
  }));
  const visited = new Set<string>();
  const similarityClusters: PatternInsightResult["similarityClusters"] = [];

  for (let i = 0; i < tokenized.length; i++) {
    const base = tokenized[i];
    if (visited.has(base.report.id) || base.tokens.size === 0) continue;

    const group = [base];
    for (let j = i + 1; j < tokenized.length; j++) {
      const cand = tokenized[j];
      if (visited.has(cand.report.id) || cand.tokens.size === 0) continue;
      let inter = 0;
      for (const t of base.tokens) if (cand.tokens.has(t)) inter++;
      const union = base.tokens.size + cand.tokens.size - inter;
      if (union > 0 && inter / union >= 0.22) {
        group.push(cand);
      }
    }

    if (group.length >= 2) {
      const kwFreq = new Map<string, number>();
      const areas = new Set<string>();
      for (const g of group) {
        visited.add(g.report.id);
        areas.add(g.report.areaCluster);
        for (const t of g.tokens) kwFreq.set(t, (kwFreq.get(t) ?? 0) + 1);
      }
      const sharedKeywords = [...kwFreq.entries()]
        .filter(([, c]) => c >= 2)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([k]) => k);

      if (sharedKeywords.length > 0) {
        similarityClusters.push({
          clusterLabel: `${group[0].report.category} — Theme (${sharedKeywords.slice(0, 2).join(", ")})`,
          sharedKeywords,
          reportCount: group.length,
          areaClusters: [...areas],
        });
      }
    }
  }

  return {
    totalAnalyzed,
    disclaimer:
      "Rule-based analysis of REPORTED submissions only. Patterns highlight potential recurring environments or categories for preventive review—they do NOT prove wrongdoing, assign guilt, diagnose individuals, or rank alleged perpetrators.",
    recurringCategories,
    recurringAreas,
    timeDistribution,
    activityChange: {
      recent7Days,
      previous7Days,
      deltaPercent,
      direction,
    },
    similarityClusters: similarityClusters.sort((a, b) => b.reportCount - a.reportCount),
  };
}
