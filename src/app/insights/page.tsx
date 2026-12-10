"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  FileWarning,
  Info,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { AnimatedNumber, PageTransition } from "@/components/MotionPrimitives";

interface InsightsData {
  disclosure: string;
  minimumAggregateSize: number;
  detailedAccess: boolean;
  qualityIndicators: {
    syntheticDemoCount: number;
    liveSubmittedCount: number;
    submittedReportsAreVerified: boolean;
    duplicateReportsAssessed: boolean;
  } | null;
  totals: {
    reportsCount: number | null;
    syntheticDemoCount: number | null;
    liveSubmittedCount: number | null;
    verifiedRespondersCount: number | null;
    sosSessionsCount: number | null;
  };
  recurringCategories: {
    category: string;
    count: number;
    sharePercent: number;
  }[];
  recurringAreas: { areaCluster: string; count: number }[];
  timeDistribution: { bucket: string; count: number }[];
  caseStatusBreakdown: { status: string; count: number }[];
  activityChange: {
    recent7Days?: number;
    previous7Days?: number;
    deltaPercent: number | null;
    direction: "INCREASE" | "DECREASE" | "STABLE" | "INSUFFICIENT_HISTORY";
  } | null;
  transparencyReport?: {
    period: number;
    languageAvailability: string[];
    methodology: string;
    reportCountBand: string;
    sosSessionCountBand: string;
    verificationStatus: string;
    limitations: string;
  };
}

export default function InsightsPage() {
  const { t, locale } = usePreferences();
  const isId = locale === "id";
  const [data, setData] = useState<InsightsData | null>(null);
  const [selectedCat, setSelectedCat] = useState<string>("ALL");
  const [hoveredBucket, setHoveredBucket] = useState<string | null>(null);
  const [alertThreshold, setAlertThreshold] = useState(50);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/insights", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Unable to load insights");
        return res.json();
      })
      .then((payload: InsightsData | null) => {
        if (active && payload) setData(payload);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  if (!data) {
    if (loadError) {
      return (
        <PageTransition className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <div role="alert" className="g-card space-y-3 p-6">
            <p className="text-sm font-semibold text-red-900">{t.common.networkError}</p>
            <button type="button" onClick={() => { setLoadError(false); setLoadAttempt((attempt) => attempt + 1); }} className="rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white">
              {t.common.refresh}
            </button>
          </div>
        </PageTransition>
      );
    }
    return <PageSkeleton title={t.common.loading} cards={4} />;
  }

  const maxAreaCount = Math.max(
    1,
    ...data.recurringAreas.map((a) => a.count)
  );
  const maxTimeCount = Math.max(
    1,
    ...data.timeDistribution.map((tb) => tb.count)
  );
  const trendFlagged = Boolean(
    data.detailedAccess &&
      data.activityChange?.deltaPercent !== null &&
      data.activityChange?.deltaPercent !== undefined &&
      data.activityChange.deltaPercent >= alertThreshold &&
      data.activityChange.recent7Days !== undefined &&
      data.activityChange.previous7Days !== undefined &&
      data.activityChange.recent7Days >= data.minimumAggregateSize &&
      data.activityChange.previous7Days >= data.minimumAggregateSize
  );
  const countDisplay = (value: number | null) =>
    value === null ? (
      <span title={t.insights.publicThresholdNotice}>{t.insights.restricted}</span>
    ) : (
      <AnimatedNumber value={value} />
    );

  const kpis = [
    {
      label: t.insights.kpiTotal,
      value: countDisplay(data.totals.reportsCount),
      icon: FileWarning,
      tone: "border-teal-200 bg-teal-50/70 text-teal-900",
      chip: "bg-white/80 text-teal-700",
    },
    {
      label: t.insights.kpiSyntheticLive,
      value: (
        data.totals.syntheticDemoCount === null || data.totals.liveSubmittedCount === null
          ? countDisplay(null)
          : <span className="flex items-baseline gap-1">
              <AnimatedNumber value={data.totals.syntheticDemoCount} />
              <span className="text-slate-400">/</span>
              <span className="text-teal-800">
                <AnimatedNumber value={data.totals.liveSubmittedCount} />
              </span>
            </span>
      ),
      icon: BarChart3,
      tone: "border-peach-100 bg-peach-50/70 text-slate-900",
      chip: "bg-white/80 text-amber-800",
    },
    {
      label: t.insights.kpiResponders,
      value: countDisplay(data.totals.verifiedRespondersCount),
      icon: ShieldCheck,
      tone: "border-emerald-200 bg-emerald-50/60 text-emerald-900",
      chip: "bg-white/80 text-emerald-700",
    },
    {
      label: t.insights.kpiSos,
      value: countDisplay(data.totals.sosSessionsCount),
      icon: Radio,
      tone: "border-sunshine-100 bg-sunshine-50/70 text-amber-900",
      chip: "bg-white/80 text-amber-800",
    },
  ];

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sky">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-teal-900">
              <BarChart3 className="h-3.5 w-3.5" />
              {t.insights.badge}
            </div>
            <h1 className="mt-2.5 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
              {t.insights.title}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-600">
              {t.insights.subtitle}
            </p>
          </div>

          <div className="w-full min-w-[200px] sm:w-auto">
            <label
              htmlFor="cat-filter"
              className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500"
            >
              {t.insights.filterCategoryLabel}
            </label>
            <select
              id="cat-filter"
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <option value="ALL">{t.insights.allCategories}</option>
              {data.recurringCategories.map((c) => (
                <option key={c.category} value={c.category}>
                  {t.enums.categories[c.category] ?? c.category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>            {t.insights.disclosureTitle}</strong>{" "}
            {t.insights.disclosureBody}
            {data.detailedAccess &&
              data.totals.syntheticDemoCount !== null &&
              data.totals.liveSubmittedCount !== null && (
                <> {t.insights.currentlyShowing}{" "}
                  <strong>{data.totals.syntheticDemoCount}</strong>{" "}
                  {t.insights.syntheticWord} {t.insights.andWord}{" "}
                  <strong>{data.totals.liveSubmittedCount}</strong>{" "}
                  {t.insights.liveWord}
                </>
              )}
          </p>
        </div>
      </header>

      {data.transparencyReport && (
        <section className="g-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="g-eyebrow text-[9px] text-teal-800">
                {data.transparencyReport.languageAvailability.includes("id-ID") ? "ID / EN" : "EN"}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                {isId
                  ? `Laporan transparansi tahunan ${data.transparencyReport.period}`
                  : `Annual transparency report ${data.transparencyReport.period}`}
              </h2>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-900">
              {isId && data.transparencyReport.verificationStatus === "DRAFT_FOR_ADMIN_REVIEW"
                ? "DRAF UNTUK TINJAUAN ADMIN"
                : data.transparencyReport.verificationStatus.replaceAll("_", " ")}
            </span>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {isId ? "Jumlah laporan" : "Report count"}
              </dt>
              <dd className="mt-1 text-lg font-bold text-slate-900">{data.transparencyReport.reportCountBand}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {isId ? "Sesi SOS" : "SOS sessions"}
              </dt>
              <dd className="mt-1 text-lg font-bold text-slate-900">{data.transparencyReport.sosSessionCountBand}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-5 text-slate-600">
            {isId
              ? `Nilai publik hanya menggunakan data agregat langsung tanpa identitas dengan ambang minimum ${data.minimumAggregateSize}. Data demonstrasi sintetis dikecualikan.`
              : data.transparencyReport.methodology}
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            {isId
              ? "Jumlah laporan bukan konfirmasi independen atas insiden dan tidak menetapkan prevalensi ataupun kesalahan individu."
              : data.transparencyReport.limitations}
          </p>
        </section>
      )}

      {!data.detailedAccess && (
        <p className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950">
          {t.insights.publicThresholdNotice}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`rounded-2xl border p-4 shadow-sm ${kpi.tone}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-semibold leading-snug text-slate-600">
                  {kpi.label}
                </p>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/60 ${kpi.chip}`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold leading-none">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {data.detailedAccess && (
        <>
          <section className="g-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="g-section-title">{t.insights.trendTitle}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">{t.insights.thresholdLabel}</p>
              </div>
              <label className="flex items-center gap-3 text-sm font-bold text-slate-800">
                <input type="range" min="20" max="200" step="10" value={alertThreshold} onChange={(event) => setAlertThreshold(Number(event.target.value))} aria-label={t.insights.thresholdLabel} />
                <span className="min-w-12 text-right font-mono">{alertThreshold}%</span>
              </label>
            </div>
            <p role="status" className={`rounded-xl border p-4 text-sm leading-6 ${
              trendFlagged
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-slate-200 bg-slate-50 text-slate-700"
            }`}>
              {trendFlagged ? t.insights.trendFlag : t.insights.noTrendFlag}
            </p>
            <p className="text-xs text-slate-500">{t.insights.dataQualityBody}</p>
          </section>

          {data.qualityIndicators && (
            <section className="g-card p-5 sm:p-6">
              <h2 className="g-section-title">{t.insights.dataQualityTitle}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-700">{t.insights.dataQualityBody}</p>
              <p className="mt-3 text-xs text-slate-500">
                {t.insights.currentlyShowing} {data.qualityIndicators.syntheticDemoCount} {t.insights.syntheticWord} {t.insights.andWord} {data.qualityIndicators.liveSubmittedCount} {t.insights.liveWord}
              </p>
            </section>
          )}
        </>
      )}

      <div className="grid items-start gap-6 md:grid-cols-2">
        {/* Interactive category bars */}
        <section className="g-card p-5 sm:p-6">
          <h2 className="g-section-title">{t.insights.chartCategories}</h2>
          {data.recurringCategories.length === 0 ? (
            <p className="g-empty mt-4 text-xs leading-relaxed text-slate-600">
              {isId
                ? `Belum ada kategori dengan minimal ${data.minimumAggregateSize} laporan langsung untuk ditampilkan secara publik.`
                : `No category has reached the minimum of ${data.minimumAggregateSize} live reports for public display yet.`}
            </p>
          ) : (
          <div className="mt-4 space-y-3">
            {data.recurringCategories.map((c) => {
              const highlighted =
                selectedCat === "ALL" || selectedCat === c.category;
              return (
                <button
                  key={c.category}
                  type="button"
                  onClick={() =>
                    setSelectedCat((prev) =>
                      prev === c.category ? "ALL" : c.category
                    )
                  }
                  aria-pressed={selectedCat === c.category}
                  className={`block w-full rounded-xl p-2 text-left transition ${
                    highlighted ? "opacity-100" : "opacity-40"
                  } hover:bg-teal-50/60`}
                >
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>{t.enums.categories[c.category] ?? c.category}</span>
                    <span className="font-mono">
                      {c.count} ({c.sharePercent}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: "0%" }}
                      animate={{ width: `${Math.max(c.sharePercent, 6)}%` }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-teal-700"
                    />
                  </div>
                </button>
              );
            })}
          </div>
          )}
        </section>

        {/* Time + area clusters */}
        <section className="g-card space-y-6 p-5 sm:p-6">
          <div>
            <h2 className="g-section-title">{t.insights.chartTime}</h2>
            {data.timeDistribution.length === 0 ? (
              <p className="g-empty mt-3 text-xs leading-relaxed text-slate-600">
                {isId
                  ? `Distribusi waktu disembunyikan hingga minimal ${data.minimumAggregateSize} laporan langsung terkumpul pada rentang waktu terkait.`
                  : `Time buckets are withheld until at least ${data.minimumAggregateSize} live reports exist in a window.`}
              </p>
            ) : (
            <div className="mt-3 space-y-2">
              {data.timeDistribution.map((tb) => {
                const widthPct = Math.round((tb.count / maxTimeCount) * 100);
                const isHover = hoveredBucket === tb.bucket;
                return (
                  <div
                    key={tb.bucket}
                    onMouseEnter={() => setHoveredBucket(tb.bucket)}
                    onMouseLeave={() => setHoveredBucket(null)}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs transition ${
                      isHover
                        ? "border-teal-200 bg-teal-50/70"
                        : "border-transparent bg-[#fffdf9]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-700">
                        {t.enums.timeBuckets[tb.bucket] ?? tb.bucket}
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {tb.count} {t.insights.reportsUnit}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <motion.div
                        initial={{ width: "0%" }}
                        animate={{ width: `${Math.max(widthPct, 4)}%` }}
                        transition={{ duration: 0.4 }}
                        className="h-full rounded-full bg-teal-700"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="g-eyebrow text-[10px] text-slate-500">
              {t.insights.chartAreas}
            </h3>
            {data.recurringAreas.length === 0 ? (
              <p className="g-empty mt-2.5 text-xs leading-relaxed text-slate-600">
                {isId
                  ? `Klaster area hanya ditampilkan jika memenuhi ambang privasi (${data.minimumAggregateSize}+ laporan langsung).`
                  : `Area clusters appear once they meet the privacy threshold (${data.minimumAggregateSize}+ live reports).`}
              </p>
            ) : (
            <div className="mt-2.5 space-y-2">
              {data.recurringAreas.map((a) => (
                <div key={a.areaCluster} className="space-y-1 text-xs">
                  <div className="flex justify-between text-slate-700">
                    <span>
                      {t.enums.areaClusters[a.areaCluster] ?? a.areaCluster}
                    </span>
                    <span className="font-mono font-bold">{a.count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: "0%" }}
                      animate={{
                        width: `${Math.round((a.count / maxAreaCount) * 100)}%`,
                      }}
                      transition={{ duration: 0.4 }}
                      className="h-full rounded-full bg-amber-600"
                    />
                  </div>
                </div>
              ))}
            </div>
            )}
          </div>
        </section>
      </div>

      {/* Case review status summary */}
      <section className="g-card p-5 sm:p-6">
        <h2 className="g-section-title">{t.insights.chartCaseStatus}</h2>
        {data.caseStatusBreakdown.length === 0 ? (
          <p className="g-empty mt-3 text-xs leading-relaxed text-slate-600">
            {isId
              ? `Ringkasan status kasus publik ditampilkan setelah minimal ${data.minimumAggregateSize} laporan langsung tercatat per status.`
              : `Public case status counts appear once at least ${data.minimumAggregateSize} live reports exist in a status.`}
          </p>
        ) : (
        <div className="mt-3 flex flex-wrap gap-2.5">
          {data.caseStatusBreakdown.map((cs) => (
            <div
              key={cs.status}
              className="rounded-xl border border-slate-200 bg-[#fffdf9] px-4 py-2.5 text-xs"
            >
              <span className="font-semibold text-slate-700">
                {t.enums.caseStatus[cs.status] ?? cs.status}
              </span>{" "}
              <span className="ml-1.5 rounded-full bg-white px-2 py-0.5 font-mono font-bold text-teal-900 ring-1 ring-slate-200">
                {cs.count}
              </span>
            </div>
          ))}
        </div>
        )}
      </section>
    </PageTransition>
  );
}
