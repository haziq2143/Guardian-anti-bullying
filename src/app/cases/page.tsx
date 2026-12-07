"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Download,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";
import { CASE_STATUSES, CLASSIFICATION_TYPES } from "@/lib/constants";
import type { PatternInsightResult } from "@/lib/pattern-analyzer";

interface CaseItem {
  id: string;
  trackingCode: string;
  confidentialityMode: string;
  category: string;
  classificationType: string;
  description: string;
  approxTime: string;
  approxLocation: string;
  areaCluster: string;
  isOngoing: boolean;
  needsImmediateHelp: boolean;
  hasEvidenceFile: boolean;
  evidenceFilename: string | null;
  caseStatus: string;
  isSyntheticDemo: boolean;
  assignedHandlerId: string | null;
  assignedHandler: { id: string; name: string; role: string } | null;
  reporter: { id: string; name: string; email: string | null };
  notes: {
    id: string;
    noteType: string;
    content: string;
    createdAt: string;
    author: { id: string; name: string; role: string };
  }[];
  createdAt: string;
}

interface HandlerOption {
  id: string;
  name: string;
  role: string;
}

export default function CasesPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, notify } = usePreferences();

  const [cases, setCases] = useState<CaseItem[]>([]);
  const [handlers, setHandlers] = useState<HandlerOption[]>([]);
  const [patterns, setPatterns] = useState<PatternInsightResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [denied, setDenied] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [nextStatus, setNextStatus] = useState("IN_REVIEW");
  const [nextClassification, setNextClassification] = useState("UNCLASSIFIED");
  const [assignedHandlerId, setAssignedHandlerId] = useState<string>("");
  const [noteType, setNoteType] = useState<
    "STATUS_CHANGE" | "FOLLOW_UP" | "INTERNAL_NOTE" | "ASSIGNMENT"
  >("FOLLOW_UP");
  const [noteContent, setNoteContent] = useState("");

  const loadCases = useCallback(async () => {
    if (!user) return;
    const [caseRes, patRes] = await Promise.all([
      fetch("/api/cases", { cache: "no-store" }),
      fetch("/api/patterns", { cache: "no-store" }),
    ]);

    if (caseRes.status === 403) {
      const err = (await caseRes.json()) as { error: string };
      setDenied(err.error);
      return;
    }

    if (caseRes.ok) {
      const cData = (await caseRes.json()) as {
        cases: CaseItem[];
        handlers: HandlerOption[];
      };
      setDenied(null);
      setCases(cData.cases);
      setHandlers(cData.handlers);
      if (cData.cases.length > 0 && !selectedId) {
        setSelectedId(cData.cases[0].id);
      }
    }

    if (patRes.ok) {
      const pData = (await patRes.json()) as { patterns: PatternInsightResult };
      setPatterns(pData.patterns);
    }
  }, [user, selectedId]);

  useEffect(() => {
    void loadCases();
  }, [loadCases]);

  const selectedCase = cases.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedCase) return;
    setNextStatus(selectedCase.caseStatus);
    setNextClassification(selectedCase.classificationType);
    setAssignedHandlerId(selectedCase.assignedHandlerId ?? "");
  }, [selectedCase]);

  const handleUpdateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/cases/${selectedCase.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseStatus: nextStatus,
          classificationType: nextClassification,
          assignedHandlerId: assignedHandlerId || null,
          noteType,
          noteContent,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error ?? t.common.networkError);
        return;
      }
      setNoteContent("");
      const msg = `${t.cases.updatedFeedbackPrefix} ${selectedCase.trackingCode}`;
      setFeedback(msg);
      notify(msg, "success");
      await loadCases();
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return <PageSkeleton title={t.common.loadingWorkspace} cards={3} />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <Lock className="mx-auto h-9 w-9 text-teal-800" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            {t.cases.protectedTitle}
          </h1>
          <p className="mt-1.5 text-xs text-slate-600">
            {t.cases.protectedDesc}
          </p>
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
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-xs text-red-900">
          <p className="font-bold">{t.common.accessRestricted}</p>
          <p className="mt-1">{denied}</p>
        </div>
      </div>
    );
  }

  const filteredCases =
    statusFilter === "ALL"
      ? cases
      : cases.filter((c) => c.caseStatus === statusFilter);

  const urgentCount = cases.filter((c) => c.needsImmediateHelp).length;
  const pendingCount = cases.filter((c) => c.caseStatus === "SUBMITTED").length;

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="g-page-head">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-teal-700" />
              {t.cases.title}
            </h1>
            <p className="mt-1 text-xs text-slate-600">{t.cases.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl bg-red-50 px-3 py-1.5 text-xs font-bold text-red-800">
              {urgentCount} {t.cases.urgentFlags}
            </span>
            <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900">
              {pendingCount} {t.cases.newIntake}
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="ALL">
                {t.cases.allStatuses} ({cases.length})
              </option>
              {CASE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t.enums.caseStatus[s] ?? s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {filteredCases.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              {t.cases.noMatch}
            </div>
          ) : (
            filteredCases.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selectedCase?.id === c.id
                    ? "border-teal-700 bg-teal-50/60 shadow-sm ring-1 ring-teal-200"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-teal-900">
                    {c.trackingCode}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {c.needsImmediateHelp && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                        {t.cases.urgentBadge}
                      </span>
                    )}
                    {c.isSyntheticDemo && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {t.cases.syntheticBadge}
                      </span>
                    )}
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-900">
                      {t.enums.caseStatus[c.caseStatus] ?? c.caseStatus}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs font-bold text-slate-900">
                  {t.enums.categories[c.category] ?? c.category} &bull;{" "}
                  {t.enums.areaClusters[c.areaCluster] ?? c.areaCluster}
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {c.description}
                </p>
                <p className="mt-2 text-[11px] text-slate-500">
                  {t.cases.reporterPrefix} {c.reporter.name} &bull;{" "}
                  {t.cases.handlerPrefix}{" "}
                  {c.assignedHandler?.name ?? t.cases.unassigned}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {selectedCase ? (
            <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <span className="font-mono text-sm font-bold text-teal-900">
                    {selectedCase.trackingCode}
                  </span>
                  <h2 className="mt-1 text-base font-bold text-slate-900">
                    {t.enums.categories[selectedCase.category] ??
                      selectedCase.category}{" "}
                    (
                    {t.enums.classifications[selectedCase.classificationType] ??
                      selectedCase.classificationType}
                    )
                  </h2>
                  <p className="text-xs text-slate-600">
                    {selectedCase.approxLocation} (
                    {t.enums.areaClusters[selectedCase.areaCluster] ??
                      selectedCase.areaCluster}
                    ) &bull; {selectedCase.approxTime}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.cases.reporterPrefix} {selectedCase.reporter.name}
                    {selectedCase.reporter.email
                      ? ` (${selectedCase.reporter.email})`
                      : ""}
                  </p>
                </div>
                {selectedCase.hasEvidenceFile && (
                  <a
                    href={`/api/reports/${selectedCase.id}/evidence`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {selectedCase.evidenceFilename ?? t.cases.downloadEvidence}
                  </a>
                )}
              </div>

              <div className="rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
                {selectedCase.description}
              </div>

              <form
                onSubmit={handleUpdateCase}
                className="space-y-3 border-t border-slate-100 pt-4"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t.cases.updateFormTitle}
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t.cases.statusLabel}
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      {CASE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {t.enums.caseStatus[s] ?? s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t.cases.classificationLabel}
                    </label>
                    <select
                      value={nextClassification}
                      onChange={(e) => setNextClassification(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      {CLASSIFICATION_TYPES.map((tOpt) => (
                        <option key={tOpt.value} value={tOpt.value}>
                          {t.enums.classifications[tOpt.value] ?? tOpt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t.cases.assignLabel}
                    </label>
                    <select
                      value={assignedHandlerId}
                      onChange={(e) => setAssignedHandlerId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      <option value="">{t.cases.unassigned}</option>
                      {handlers.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} (
                          {t.enums.roles[h.role as keyof typeof t.enums.roles] ??
                            h.role}
                          )
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t.cases.noteVisibilityLabel}
                    </label>
                    <select
                      value={noteType}
                      onChange={(e) =>
                        setNoteType(
                          e.target.value as
                            | "STATUS_CHANGE"
                            | "FOLLOW_UP"
                            | "INTERNAL_NOTE"
                            | "ASSIGNMENT"
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      <option value="FOLLOW_UP">
                        {t.enums.noteTypes.FOLLOW_UP}
                      </option>
                      <option value="STATUS_CHANGE">
                        {t.enums.noteTypes.STATUS_CHANGE}
                      </option>
                      <option value="INTERNAL_NOTE">
                        {t.enums.noteTypes.INTERNAL_NOTE}
                      </option>
                      <option value="ASSIGNMENT">
                        {t.enums.noteTypes.ASSIGNMENT}
                      </option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t.cases.noteContentLabel}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder={t.cases.notePlaceholder}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-900 disabled:opacity-60"
                >
                  {t.cases.saveUpdateBtn}
                </button>
              </form>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t.cases.historyTitle} ({selectedCase.notes.length})
                </h3>
                {selectedCase.notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold text-teal-800">
                        {t.enums.noteTypes[n.noteType] ?? n.noteType} &bull;{" "}
                        {n.author.name}
                      </span>
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-1 text-slate-700">{n.content}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              {t.cases.selectCasePrompt}
            </div>
          )}
        </div>
      </div>

      {/* Transparent Rule-Based Pattern Analyzer */}
      {patterns && (
        <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-teal-700" />
                {t.cases.analyzerTitle} ({patterns.totalAnalyzed}{" "}
                {t.cases.analyzerCasesSuffix})
              </h2>
              <p className="mt-1 text-xs font-medium text-amber-800">
                {t.cases.analyzerDisclaimer}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <Activity className="h-4 w-4 text-teal-700" />
              <span>
                {t.cases.trendPrefix}{" "}
                <strong>
                  {t.enums.trendDirection[patterns.activityChange.direction] ??
                    patterns.activityChange.direction}
                </strong>{" "}
                ({patterns.activityChange.recent7Days} vs{" "}
                {patterns.activityChange.previous7Days})
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase text-slate-600">
                {t.cases.recurringCategories}
              </h3>
              <div className="mt-2.5 space-y-2">
                {patterns.recurringCategories.map((c) => (
                  <div
                    key={c.category}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-slate-800">
                      {t.enums.categories[c.category] ?? c.category}
                    </span>
                    <span className="font-mono font-bold text-teal-900">
                      {c.count} ({c.sharePercent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase text-slate-600">
                {t.cases.areaClusters}
              </h3>
              <div className="mt-2.5 space-y-2">
                {patterns.recurringAreas.map((a) => (
                  <div
                    key={a.areaCluster}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-800">
                      {t.enums.areaClusters[a.areaCluster] ?? a.areaCluster}
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {a.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase text-slate-600">
                {t.cases.similarityClusters}
              </h3>
              <div className="mt-2.5 space-y-2">
                {patterns.similarityClusters.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.cases.noClusters}</p>
                ) : (
                  patterns.similarityClusters.map((cl) => (
                    <div
                      key={cl.clusterLabel}
                      className="rounded-xl bg-slate-50 p-2.5 text-xs"
                    >
                      <p className="font-bold text-slate-900">
                        {cl.clusterLabel} ({cl.reportCount} {t.cases.reportsUnit}
                        )
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        {t.cases.keywordsPrefix} {cl.sharedKeywords.join(", ")}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </PageTransition>
  );
}
