"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Info,
  Lock,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { AnimatedNumber, PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";
import type { PatternInsightResult } from "@/lib/pattern-analyzer";

export default function CasePatternsPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, locale } = usePreferences();
  const isId = locale === "id";

  const [patterns, setPatterns] = useState<PatternInsightResult | null>(null);
  const [meta, setMeta] = useState<{
    scope: string;
    syntheticDemoCount: number;
    liveCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState("");

  const loadPatterns = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/patterns", { cache: "no-store" });
      if (res.status === 403) {
        const err = (await res.json()) as { error?: string };
        setDenied(err.error ?? "Access denied.");
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        patterns: PatternInsightResult;
        scope: string;
        syntheticDemoCount: number;
        liveCount: number;
      };
      setPatterns(data.patterns);
      setMeta({
        scope: data.scope,
        syntheticDemoCount: data.syntheticDemoCount,
        liveCount: data.liveCount,
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadPatterns();
  }, [loadPatterns]);

  if (authLoading || loading) {
    return <PageSkeleton title={t.common.loadingWorkspace} cards={3} />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <div className="g-card p-8">
          <span className="g-icon-chip mx-auto">
            <Lock className="h-5 w-5" />
          </span>
          <h1 className="mt-3 font-display text-2xl font-semibold text-slate-900">
            {t.cases.protectedTitle}
          </h1>
          <Link
            href="/login"
            className="mt-4 inline-block rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-semibold text-white"
          >
            {t.nav.signIn}
          </Link>
        </div>
      </div>
    );
  }

  if (denied) {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-xs text-red-900">
          <p className="font-bold">{t.common.accessRestricted}</p>
          <p className="mt-1">{denied}</p>
        </div>
      </div>
    );
  }

  const maxArea = Math.max(
    1,
    ...(patterns?.recurringAreas.map((a) => a.count) ?? [1])
  );
  const maxTime = Math.max(
    1,
    ...(patterns?.timeDistribution.map((tb) => tb.count) ?? [1])
  );

  return (
    <PageTransition className="mx-auto max-w-[1500px] space-y-6">
      <header className="overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-br from-white via-sky-50/70 to-teal-50/70 p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="g-eyebrow text-[9px] text-teal-800">
              {isId ? "ANALISIS BERBASIS ATURAN" : "RULE-BASED ANALYTICS"}
            </p>
            <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-semibold text-slate-950 sm:text-4xl">
              <Activity className="h-7 w-7 text-teal-700" />
              {t.cases.analyzerTitle}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {isId
                ? "Mengelompokkan pola lokasi, kategori, waktu, dan kemiripan kata kunci dari laporan dalam lingkupmu untuk pencegahan—bukan penentuan bersalah."
                : "Groups recurring locations, categories, time windows, and shared keywords across reports in your scope for preventive review—never automated guilt."}
            </p>
          </div>
          <Link
            href="/cases#case-queue"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-4 text-xs font-bold text-white hover:bg-teal-900"
          >
            {isId ? "Buka antrean kasus" : "Open case queue"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {patterns && (
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-white bg-white/85 p-3.5 shadow-sm">
              <p className="text-[11px] font-semibold text-slate-500">
                {isId ? "Laporan dianalisis" : "Reports analyzed"}
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-slate-950">
                <AnimatedNumber value={patterns.totalAnalyzed} />
              </p>
              {meta && (
                <p className="mt-0.5 text-[10px] text-slate-500">
                  {meta.syntheticDemoCount} demo / {meta.liveCount}{" "}
                  {isId ? "langsung" : "live"}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-white bg-white/85 p-3.5 shadow-sm">
              <p className="text-[11px] font-semibold text-slate-500">
                {isId ? "7 hari terakhir" : "Last 7 days"}
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-teal-800">
                <AnimatedNumber value={patterns.activityChange.recent7Days} />
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {isId ? "7 hari sebelumnya:" : "Previous 7 days:"}{" "}
                {patterns.activityChange.previous7Days}
              </p>
            </div>
            <div className="rounded-xl border border-white bg-white/85 p-3.5 shadow-sm">
              <p className="text-[11px] font-semibold text-slate-500">
                {isId ? "Arah tren" : "Trend direction"}
              </p>
              <p className="mt-1 font-display text-xl font-semibold text-slate-900">
                {t.enums.trendDirection[patterns.activityChange.direction] ??
                  patterns.activityChange.direction}
              </p>
              {patterns.activityChange.deltaPercent !== null && (
                <p className="mt-0.5 font-mono text-[10px] text-slate-600">
                  {patterns.activityChange.deltaPercent > 0 ? "+" : ""}
                  {patterns.activityChange.deltaPercent}%
                </p>
              )}
            </div>
            <div className="rounded-xl border border-white bg-white/85 p-3.5 shadow-sm">
              <p className="text-[11px] font-semibold text-slate-500">
                {isId ? "Klaster kemiripan" : "Similarity clusters"}
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-amber-800">
                <AnimatedNumber value={patterns.similarityClusters.length} />
              </p>
              {meta && (
                <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                  scope: {meta.scope}
                </p>
              )}
            </div>
          </div>
        )}
      </header>

      <aside className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>{t.cases.analyzerDisclaimer}</p>
      </aside>

      {patterns && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Similarity Clusters */}
          <section className="g-card space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-teal-700" />
              <h2 className="g-section-title">
                {isId ? "Klaster kemiripan kata kunci" : "Keyword similarity clusters"}
              </h2>
            </div>
            {patterns.similarityClusters.length === 0 ? (
              <p className="g-empty text-xs text-slate-600">
                {isId
                  ? "Belum ada dua laporan atau lebih yang membentuk klaster kemiripan."
                  : "No two or more reports currently form a keyword similarity cluster."}
              </p>
            ) : (
              <div className="space-y-3">
                {patterns.similarityClusters.map((cl) => (
                  <div
                    key={cl.clusterLabel}
                    className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-teal-950">{cl.clusterLabel}</p>
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-teal-900">
                        {cl.reportCount} {isId ? "laporan" : "reports"}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {cl.sharedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md border border-teal-200 bg-white px-2 py-0.5 font-mono text-[10px] text-teal-900"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-600">
                      {isId ? "Area terkait:" : "Related areas:"}{" "}
                      {cl.areaClusters
                        .map((a) => t.enums.areaClusters[a] ?? a)
                        .join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Categories + Time + Area */}
          <section className="g-card space-y-5 p-5 sm:p-6">
            <div>
              <h2 className="g-section-title">
                {isId ? "Kategori berulang" : "Recurring categories"}
              </h2>
              <div className="mt-3 space-y-2.5">
                {patterns.recurringCategories.map((cat) => (
                  <div key={cat.category} className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span>{t.enums.categories[cat.category] ?? cat.category}</span>
                      <span className="font-mono">
                        {cat.count} ({cat.sharePercent}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-700"
                        style={{ width: `${Math.max(cat.sharePercent, 5)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h2 className="g-section-title">
                {isId ? "Klaster lokasi" : "Recurring area clusters"}
              </h2>
              <div className="mt-3 space-y-2">
                {patterns.recurringAreas.map((area) => (
                  <div key={area.areaCluster} className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-700">
                      <span>
                        {t.enums.areaClusters[area.areaCluster] ?? area.areaCluster}
                      </span>
                      <span className="font-mono font-bold">{area.count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-amber-600"
                        style={{
                          width: `${Math.round((area.count / maxArea) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h2 className="g-section-title">
                {isId ? "Distribusi waktu" : "Time-of-day distribution"}
              </h2>
              <div className="mt-3 space-y-2">
                {patterns.timeDistribution.map((tb) => (
                  <div key={tb.bucket} className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-700">
                      <span>{t.enums.timeBuckets[tb.bucket] ?? tb.bucket}</span>
                      <span className="font-mono font-bold">{tb.count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-sky-700"
                        style={{
                          width: `${Math.round((tb.count / maxTime) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </PageTransition>
  );
}
