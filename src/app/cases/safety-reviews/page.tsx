"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { AnimatedNumber, PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface SafetyReviewCaseItem {
  id: string;
  trackingCode: string;
  reporterRelationship: "SELF" | "WITNESS" | "FAMILY" | "OTHER";
  category: string;
  caseStatus: string;
  priority: string;
  approxLocation: string;
  areaCluster: string;
  createdAt: string;
  assignedHandler: { id: string; name: string } | null;
  safetyReview: {
    decision: string;
    riskFactors: string[];
    safeContactChannel: string;
    safeContactWindow: string;
    rationale: string;
    reviewedAt: string;
    reviewer: { id: string; name: string };
  } | null;
}

export default function CaseSafetyReviewsPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, locale } = usePreferences();
  const isId = locale === "id";

  const [cases, setCases] = useState<SafetyReviewCaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState("");
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "DEFERRED" | "SAFE">("ALL");

  const loadCases = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/cases?limit=100", { cache: "no-store" });
      if (res.status === 403) {
        const err = (await res.json()) as { error?: string };
        setDenied(err.error ?? "Access denied.");
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as { cases: SafetyReviewCaseItem[] };
      setCases(
        (data.cases ?? []).filter((c) => c.reporterRelationship !== "SELF")
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadCases();
  }, [loadCases]);

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      if (filter === "PENDING") return !c.safetyReview;
      if (filter === "SAFE") return c.safetyReview?.decision === "SAFE_TO_CONTACT";
      if (filter === "DEFERRED") {
        return (
          c.safetyReview !== null &&
          c.safetyReview.decision !== "SAFE_TO_CONTACT"
        );
      }
      return true;
    });
  }, [cases, filter]);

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

  const pendingCount = cases.filter((c) => !c.safetyReview).length;
  const deferredCount = cases.filter(
    (c) => c.safetyReview && c.safetyReview.decision !== "SAFE_TO_CONTACT"
  ).length;
  const safeCount = cases.filter(
    (c) => c.safetyReview?.decision === "SAFE_TO_CONTACT"
  ).length;

  return (
    <PageTransition className="mx-auto max-w-[1500px] space-y-6">
      <header className="overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-white via-amber-50/60 to-orange-50/50 p-5 shadow-sm sm:p-7">
        <p className="g-eyebrow text-[9px] text-amber-800">
          {isId ? "KESELAMATAN KORBAN PIHAK KETIGA" : "THIRD-PARTY VICTIM SAFETY"}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-950 sm:text-4xl">
          {isId ? "Penilaian keselamatan korban" : "Victim safety reviews"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          {isId
            ? "Setiap laporan dari saksi, keluarga, atau pihak ketiga wajib melalui penilaian risiko oleh manusia sebelum korban dihubungi. Tidak ada notifikasi otomatis ke korban."
            : "Every report submitted by a witness, family member, or third party requires a human risk assessment before contacting the affected person. No automatic notifications are sent."}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-white bg-white/85 p-3.5 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">
              {isId ? "Total laporan pihak ketiga" : "Third-party reports"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-slate-950">
              <AnimatedNumber value={cases.length} />
            </p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {isId ? "Belum dinilai" : "Pending review"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-red-700">
              <AnimatedNumber value={pendingCount} />
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {isId ? "Ditunda / perlu kajian" : "Deferred / assessing"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-amber-800">
              <AnimatedNumber value={deferredCount} />
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {isId ? "Aman dihubungi" : "Safe to contact"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-emerald-800">
              <AnimatedNumber value={safeCount} />
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { value: "ALL", id: "Semua", en: "All" },
            { value: "PENDING", id: "Belum dinilai", en: "Pending review" },
            { value: "DEFERRED", id: "Ditunda / perlu kajian", en: "Deferred / assessing" },
            { value: "SAFE", id: "Aman dihubungi", en: "Safe to contact" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilter(tab.value)}
            aria-pressed={filter === tab.value}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              filter === tab.value
                ? "bg-teal-800 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {isId ? tab.id : tab.en}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="g-empty space-y-2">
          <ShieldAlert className="mx-auto h-6 w-6 text-slate-400" />
          <p className="text-sm font-semibold text-slate-700">
            {isId
              ? "Tidak ada laporan pihak ketiga pada kategori ini."
              : "No third-party reports in this category."}
          </p>
          <Link
            href="/cases"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 underline"
          >
            {isId ? "Kembali ke antrean kasus" : "Return to case queue"}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const decision = item.safetyReview?.decision ?? "PENDING";
            return (
              <article
                key={item.id}
                className="g-card flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-teal-900">
                      {item.trackingCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                        decision === "SAFE_TO_CONTACT"
                          ? "bg-emerald-100 text-emerald-900"
                          : decision === "PENDING"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {decision === "SAFE_TO_CONTACT" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {decision === "PENDING"
                        ? isId
                          ? "Belum dinilai"
                          : "Pending review"
                        : decision.replaceAll("_", " ")}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-lg font-semibold text-slate-900">
                    {t.enums.categories[item.category] ?? item.category}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    {item.approxLocation} ·{" "}
                    {t.enums.areaClusters[item.areaCluster] ?? item.areaCluster}
                  </p>
                  {item.safetyReview ? (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      <p className="font-semibold text-slate-900">
                        {isId ? "Alasan penilaian:" : "Assessment rationale:"}
                      </p>
                      <p className="mt-1 leading-relaxed">
                        {item.safetyReview.rationale}
                      </p>
                      <p className="mt-2 text-[11px] text-slate-500">
                        {item.safetyReview.reviewer.name} ·{" "}
                        {new Date(item.safetyReview.reviewedAt).toLocaleString(
                          isId ? "id-ID" : "en-US"
                        )}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                      {isId
                        ? "Belum ada penilaian keselamatan. Buka kasus ini untuk mencatat risiko sebelum memutuskan kontak."
                        : "No safety assessment recorded yet. Open this case to document risks before any contact decision."}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-500">
                    {item.assignedHandler?.name ?? t.cases.unassigned}
                  </span>
                  <Link
                    href={`/cases?case=${item.id}#case-queue`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-900"
                  >
                    {isId ? "Buka & nilai kasus" : "Open & assess case"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
