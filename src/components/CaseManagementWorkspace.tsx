"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Download,
  FileWarning,
  Lock,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { AnimatedNumber, PageTransition } from "@/components/MotionPrimitives";
import { CASE_STATUSES, CLASSIFICATION_TYPES } from "@/lib/constants";
import type { PatternInsightResult } from "@/lib/pattern-analyzer";

interface CaseItem {
  id: string;
  trackingCode: string;
  confidentialityMode: string;
  reporterRelationship: "SELF" | "WITNESS" | "FAMILY" | "OTHER";
  category: string;
  classificationType: string;
  description: string;
  approxTime: string;
  approxLocation: string;
  areaCluster: string;
  isOngoing: boolean;
  needsImmediateHelp: boolean;
  priority: string;
  hasEvidenceFile: boolean;
  evidenceFiles: {
    id: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    kind: string;
  }[];
  caseStatus: string;
  isSyntheticDemo: boolean;
  assignedHandlerId: string | null;
  assignedHandler: { id: string; name: string; role: string } | null;
  safetyReview: {
    decision: string;
    riskFactors: string[];
    safeContactChannel: string;
    safeContactWindow: string;
    rationale: string;
    followUpPlan: string;
    reviewedAt: string;
    reviewer: { id: string; name: string; role: string };
  } | null;
  reporter: { id: string; name: string; email: string | null } | null;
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

interface CaseCounts {
  total: number;
  urgent: number;
  pending: number;
  byStatus: Record<string, number>;
}

const CASE_PAGE_SIZE = 20;

const reviewRiskOptions = [
  { value: "RETALIATION", en: "Retaliation risk", id: "Risiko pembalasan" },
  { value: "DEVICE_MONITORING", en: "Device or account monitoring", id: "Perangkat atau akun dipantau" },
  { value: "PERPETRATOR_CONTROL", en: "Perpetrator has access or control", id: "Terduga pelaku memiliki akses atau kendali" },
  { value: "UNSAFE_CHANNEL", en: "Communication channel may be unsafe", id: "Saluran komunikasi mungkin tidak aman" },
  { value: "HOUSEHOLD_RISK", en: "Household or family risk", id: "Risiko keluarga atau rumah tangga" },
  { value: "AGE_OR_VULNERABILITY", en: "Age or vulnerability concern", id: "Pertimbangan usia atau kerentanan" },
] as const;

export default function CaseManagementWorkspace({
  adminWorkspace = false,
}: {
  adminWorkspace?: boolean;
}) {
  const { user, loading: authLoading } = useAuth();
  const { t, locale, notify } = usePreferences();

  const [cases, setCases] = useState<CaseItem[]>([]);
  const [handlers, setHandlers] = useState<HandlerOption[]>([]);
  const [patterns, setPatterns] = useState<PatternInsightResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [totalCases, setTotalCases] = useState(0);
  const [counts, setCounts] = useState<CaseCounts | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [denied, setDenied] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const [nextStatus, setNextStatus] = useState("IN_REVIEW");
  const [nextClassification, setNextClassification] = useState("UNCLASSIFIED");
  const [assignedHandlerId, setAssignedHandlerId] = useState<string>("");
  const [noteType, setNoteType] = useState<
    "STATUS_CHANGE" | "FOLLOW_UP" | "INTERNAL_NOTE" | "ASSIGNMENT"
  >("FOLLOW_UP");
  const [noteContent, setNoteContent] = useState("");
  const [reviewDecision, setReviewDecision] = useState(
    "CONTACT_REQUIRES_ADDITIONAL_ASSESSMENT"
  );
  const [riskFactors, setRiskFactors] = useState<string[]>([]);
  const [safeContactChannel, setSafeContactChannel] = useState("NONE");
  const [safeContactWindow, setSafeContactWindow] = useState("");
  const [reviewRationale, setReviewRationale] = useState("");
  const [followUpPlan, setFollowUpPlan] = useState("");

  const fetchCases = useCallback(
    async (options: {
      status: string;
      cursor?: string | null;
      append?: boolean;
      limit?: number;
    }) => {
      if (!user) return;
      const requestId = ++requestIdRef.current;
      const params = new URLSearchParams({
        limit: String(options.limit ?? CASE_PAGE_SIZE),
      });
      if (options.status !== "ALL") params.set("status", options.status);
      if (options.cursor) params.set("cursor", options.cursor);

      const caseRes = await fetch(`/api/cases?${params.toString()}`, {
        cache: "no-store",
      });

      // Ignore responses from a page or filter the user already left.
      if (requestId !== requestIdRef.current) return;

      if (caseRes.status === 403) {
        const err = (await caseRes.json()) as { error: string };
        setDenied(err.error);
        return;
      }
      if (!caseRes.ok) return;

      const cData = (await caseRes.json()) as {
        cases: CaseItem[];
        handlers: HandlerOption[];
        total?: number;
        nextCursor?: string | null;
        counts?: CaseCounts;
      };

      setDenied(null);
      setCases((current) => {
        if (!options.append) return cData.cases;
        const seen = new Set(current.map((item) => item.id));
        return [
          ...current,
          ...cData.cases.filter((item) => !seen.has(item.id)),
        ];
      });
      setHandlers(cData.handlers);
      setTotalCases(cData.total ?? cData.cases.length);
      setNextCursor(cData.nextCursor ?? null);
      if (cData.counts) setCounts(cData.counts);
    },
    [user]
  );

  const loadPatterns = useCallback(async () => {
    if (!user) return;
    const res = await fetch("/api/patterns", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { patterns: PatternInsightResult };
    setPatterns(data.patterns);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void fetchCases({ status: statusFilter });
  }, [user, statusFilter, fetchCases]);

  useEffect(() => {
    void loadPatterns();
  }, [loadPatterns]);

  // Keep the open case selected when paging; support ?case=<id> deep-link from subpages.
  useEffect(() => {
    const requestedId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("case")
        : null;
    setSelectedId((current) => {
      if (cases.length === 0) return null;
      if (requestedId && cases.some((item) => item.id === requestedId)) {
        return requestedId;
      }
      return current && cases.some((item) => item.id === current)
        ? current
        : cases[0].id;
    });
  }, [cases]);

  const loadMoreCases = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      await fetchCases({
        status: statusFilter,
        cursor: nextCursor,
        append: true,
      });
    } finally {
      setLoadingMore(false);
    }
  };

  // Refetch the pages already on screen so an update does not reset the queue.
  const refreshLoadedCases = useCallback(async () => {
    await fetchCases({
      status: statusFilter,
      limit: Math.max(CASE_PAGE_SIZE, cases.length),
    });
  }, [fetchCases, statusFilter, cases.length]);

  const selectedCase = cases.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedCase) return;
    setNextStatus(selectedCase.caseStatus);
    setNextClassification(selectedCase.classificationType);
    setAssignedHandlerId(selectedCase.assignedHandlerId ?? "");
    setReviewDecision(
      selectedCase.safetyReview?.decision ??
        "CONTACT_REQUIRES_ADDITIONAL_ASSESSMENT"
    );
    setRiskFactors(selectedCase.safetyReview?.riskFactors ?? []);
    setSafeContactChannel(
      selectedCase.safetyReview?.safeContactChannel ?? "NONE"
    );
    setSafeContactWindow(selectedCase.safetyReview?.safeContactWindow ?? "");
    setReviewRationale(selectedCase.safetyReview?.rationale ?? "");
    setFollowUpPlan(selectedCase.safetyReview?.followUpPlan ?? "");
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
      await refreshLoadedCases();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSafetyReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/cases/${selectedCase.id}/safety-review`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision: reviewDecision,
            riskFactors,
            safeContactChannel,
            safeContactWindow,
            rationale: reviewRationale,
            followUpPlan,
          }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error ?? t.common.networkError);
        return;
      }
      const msg =
        locale === "id"
          ? "Penilaian keselamatan disimpan; tidak ada pesan yang dikirim."
          : "Safety review saved; no message was sent.";
      setFeedback(msg);
      notify(msg, "success");
      await refreshLoadedCases();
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
        <div className="g-card p-8">
          <span className="g-icon-chip mx-auto">
            <Lock className="h-5 w-5" />
          </span>
          <h1 className="mt-3 font-display text-2xl font-semibold text-slate-900">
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
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-xs text-red-900">
          <p className="font-bold">{t.common.accessRestricted}</p>
          <p className="mt-1">{denied}</p>
        </div>
      </div>
    );
  }

  const filteredCases = cases;

  const urgentCount = counts?.urgent ?? cases.filter((c) => c.needsImmediateHelp).length;
  const pendingCount =
    counts?.pending ?? cases.filter((c) => c.caseStatus === "SUBMITTED").length;
  const assignedToMeCount = cases.filter(
    (c) => c.assignedHandlerId === user.id
  ).length;
  const pendingSafetyReviewCount = cases.filter(
    (c) => c.reporterRelationship !== "SELF" && !c.safetyReview
  ).length;
  const isId = locale === "id";

  return (
    <PageTransition className="mx-auto max-w-[1550px] space-y-6">
      {!adminWorkspace ? (
        <>
          <header className="overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-br from-white via-[#eef7fa] to-[#e2f0f5] p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <p className="g-eyebrow text-[9px] text-teal-800">
                  {isId ? "DASHBOARD PENANGAN KASUS" : "CASE HANDLER DASHBOARD"}
                </p>
                <h1 className="mt-2 font-display text-3xl font-semibold text-slate-950 sm:text-4xl">
                  {isId
                    ? `Selamat datang, ${user.name}`
                    : `Welcome back, ${user.name}`}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  {t.cases.subtitle}
                </p>
              </div>
              <div className="rounded-xl border border-white/90 bg-white/85 px-4 py-3 text-right shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  {isId ? "CAKUPAN PENANGANAN" : "CASE SCOPE"}
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-teal-900">
                  {user.role === "SUPER_ADMIN" ? "GLOBAL" : user.institutionScope}
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div className="rounded-xl border border-white bg-white/85 p-3.5 shadow-sm">
                <p className="text-[11px] font-semibold text-slate-500">
                  {isId ? "Total kasus terlingkup" : "Total scoped cases"}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-slate-950">
                  <AnimatedNumber value={counts?.total ?? totalCases} />
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-600">
                  {t.cases.urgentFlags}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-red-700">
                  <AnimatedNumber value={urgentCount} />
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-600">
                  {t.cases.newIntake}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-amber-800">
                  <AnimatedNumber value={pendingCount} />
                </p>
              </div>
              <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-600">
                  {isId ? "Ditugaskan ke saya" : "Assigned to me"}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-teal-900">
                  <AnimatedNumber value={assignedToMeCount} />
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-orange-200 bg-orange-50/80 p-3.5 lg:col-span-1">
                <p className="text-[11px] font-semibold text-slate-600">
                  {isId ? "Perlu kajian keselamatan" : "Needs safety review"}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-orange-800">
                  <AnimatedNumber value={pendingSafetyReviewCount} />
                </p>
              </div>
            </div>
          </header>

          <section
            aria-label={isId ? "Pintasan ruang kerja penangan kasus" : "Case handler quick links"}
            className="grid gap-3 sm:grid-cols-3"
          >
            <a
              href="#case-queue"
              className="g-card group flex items-start justify-between gap-3 p-4 transition hover:-translate-y-0.5 hover:border-teal-300"
            >
              <div className="flex items-start gap-3">
                <span className="g-icon-chip shrink-0">
                  <FileWarning className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isId ? "Antrean & tindak lanjut" : "Case queue & follow-up"}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    {isId
                      ? "Triase laporan, ubah status, dan catat tindak lanjut resmi atau catatan internal."
                      : "Triage incoming reports, update status, and record follow-ups or staff-only notes."}
                  </p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-800" />
            </a>
            <Link
              href="/cases/safety-reviews"
              className="g-card group flex items-start justify-between gap-3 p-4 transition hover:-translate-y-0.5 hover:border-amber-300"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-800">
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isId ? "Penilaian keselamatan korban" : "Victim safety reviews"}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    {isId
                      ? "Tinjau laporan pihak ketiga sebelum menyetujui saluran kontak aman bagi korban."
                      : "Review third-party reports before approving any safe victim contact channel."}
                  </p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-800" />
            </Link>
            <Link
              href="/cases/patterns"
              className="g-card group flex items-start justify-between gap-3 p-4 transition hover:-translate-y-0.5 hover:border-teal-300"
            >
              <div className="flex items-start gap-3">
                <span className="g-icon-chip shrink-0">
                  <Activity className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {t.cases.analyzerTitle}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    {isId
                      ? "Lihat klaster kata kunci, area berulang, dan tren 7 harian berbasis aturan."
                      : "Inspect rule-based keyword clusters, recurring areas, and 7-day trend shifts."}
                  </p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-800" />
            </Link>
          </section>

          <div
            id="case-queue"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {isId ? "Antrean kasus aktif" : "Active case queue"}
              </h2>
              <p className="text-xs text-slate-500">
                {isId
                  ? "Pilih satu kasus di sebelah kiri untuk melihat detail, bukti, dan mencatat pembaruan."
                  : "Select a case on the left to inspect details, download evidence, and record updates."}
              </p>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="ALL">
                {t.cases.allStatuses} ({totalCases})
              </option>
              {CASE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t.enums.caseStatus[s] ?? s} ({counts?.byStatus[s] ?? 0})
                </option>
              ))}
            </select>
          </div>
        </>
      ) : (
        <div className="g-page-head g-page-head--sky">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="g-eyebrow mb-2 text-[10px] text-teal-800">
                {isId ? "RUANG KERJA KASUS" : "CASE MANAGEMENT"}
              </p>
              <h1 className="flex items-center gap-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
                <ShieldCheck className="h-6 w-6 text-teal-700" />
                {isId ? "Kelola kasus" : "Manage cases"}
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                {user.role === "SUPER_ADMIN"
                  ? isId
                    ? "Tinjau dan tindak lanjuti laporan lintas institusi dengan akses platform."
                    : "Review and follow up on reports across institutions with platform-wide access."
                  : isId
                    ? "Tinjau dan tindak lanjuti laporan sesuai lingkup institusimu."
                    : "Review and follow up on reports within your institution's scope."}
              </p>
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
                  {t.cases.allStatuses} ({totalCases})
                </option>
                {CASE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t.enums.caseStatus[s] ?? s} ({counts?.byStatus[s] ?? 0})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          {feedback}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {filteredCases.length === 0 ? (
            <div className="g-empty text-xs text-slate-500">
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
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c.priority === "CRITICAL" ? "bg-red-100 text-red-800" : c.priority === "HIGH" ? "bg-amber-100 text-amber-900" : "bg-sky-100 text-sky-900"}`}>
                      {c.priority}
                    </span>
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
                  {t.cases.reporterPrefix} {c.reporter?.name ?? t.cases.anonymousReporter} &bull;{" "}
                  {t.cases.handlerPrefix}{" "}
                  {c.assignedHandler?.name ?? t.cases.unassigned}
                </p>
                {c.reporterRelationship !== "SELF" && (
                  <p className="mt-1 text-[11px] font-semibold text-amber-800">
                    {locale === "id" ? "Laporan pihak ketiga" : "Third-party report"}
                  </p>
                )}
              </button>
            ))
          )}
          {nextCursor && (
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => void loadMoreCases()}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {loadingMore
                ? t.common.loadingMore
                : `${t.common.loadMore} (${cases.length}/${totalCases})`}
            </button>
          )}
        </div>

        <div className="lg:col-span-7">
          {selectedCase ? (
            <div className="g-card space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <span className="font-mono text-sm font-bold text-teal-900">
                    {selectedCase.trackingCode}
                  </span>
                  <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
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
                    {t.cases.reporterPrefix} {selectedCase.reporter?.name ?? t.cases.anonymousReporter}
                    {selectedCase.reporter?.email
                      ? ` (${selectedCase.reporter.email})`
                      : ""}
                  </p>
                </div>
                {selectedCase.hasEvidenceFile && selectedCase.evidenceFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCase.evidenceFiles.map((e) => (
                      <a
                        key={e.id}
                        href={`/api/reports/${selectedCase.id}/evidence?evidenceId=${e.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-50"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.cases.downloadEvidence} ({e.filename})
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
                {selectedCase.description}
              </div>

              {selectedCase.reporterRelationship !== "SELF" && (
                <form
                  onSubmit={handleSaveSafetyReview}
                  className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5"
                >
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
                    <div>
                      <h3 className="text-sm font-bold text-amber-950">
                        {locale === "id"
                          ? "Penilaian keselamatan sebelum menghubungi korban"
                          : "Safety review before contacting the affected person"}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-amber-950">
                        {locale === "id"
                          ? "Laporan pihak ketiga tetap dapat ditinjau tanpa persetujuan korban. Catat faktor risiko dan keputusan manusia yang berwenang. Menyimpan penilaian ini tidak mengirim pesan atau memberi tahu korban."
                          : "Third-party reports can be reviewed without the affected person's consent. Record risks and an authorized human decision. Saving this review does not message or notify the affected person."}
                      </p>
                    </div>
                  </div>

                  {selectedCase.safetyReview && (
                    <p className="rounded-lg border border-amber-200 bg-white/70 px-3 py-2 text-xs text-slate-700">
                      {locale === "id" ? "Peninjau terakhir:" : "Last reviewed by:"}{" "}
                      <strong>{selectedCase.safetyReview.reviewer.name}</strong>
                      {" · "}
                      {new Date(selectedCase.safetyReview.reviewedAt).toLocaleString(
                        locale === "id" ? "id-ID" : "en-US"
                      )}
                    </p>
                  )}

                  <label className="block text-xs font-semibold text-slate-700">
                    {locale === "id" ? "Keputusan kontak" : "Contact decision"}
                    <select
                      value={reviewDecision}
                      onChange={(event) => setReviewDecision(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="CONTACT_REQUIRES_ADDITIONAL_ASSESSMENT">
                        {locale === "id" ? "Perlu penilaian tambahan" : "Additional assessment required"}
                      </option>
                      <option value="DEFER_CONTACT">
                        {locale === "id" ? "Tunda kontak" : "Defer contact"}
                      </option>
                      <option value="SAFE_TO_CONTACT">
                        {locale === "id" ? "Aman untuk dihubungi" : "Safe to contact"}
                      </option>
                    </select>
                  </label>

                  <fieldset>
                    <legend className="text-xs font-semibold text-slate-700">
                      {locale === "id"
                        ? "Faktor keselamatan yang dipertimbangkan"
                        : "Safety factors considered"}
                    </legend>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {reviewRiskOptions.map((risk) => (
                        <label
                          key={risk.value}
                          className="flex min-h-11 items-center gap-2 rounded-lg border border-amber-200/80 bg-white/80 px-3 py-2 text-xs text-slate-700"
                        >
                          <input
                            type="checkbox"
                            checked={riskFactors.includes(risk.value)}
                            onChange={(event) =>
                              setRiskFactors((current) =>
                                event.target.checked
                                  ? [...current, risk.value]
                                  : current.filter((value) => value !== risk.value)
                              )
                            }
                          />
                          {locale === "id" ? risk.id : risk.en}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {reviewDecision === "SAFE_TO_CONTACT" && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        {locale === "id" ? "Saluran yang aman" : "Safe contact channel"}
                        <select
                          required
                          value={safeContactChannel}
                          onChange={(event) => setSafeContactChannel(event.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                        >
                          <option value="NONE">{locale === "id" ? "Pilih saluran" : "Choose a channel"}</option>
                          <option value="PHONE">{locale === "id" ? "Telepon" : "Phone"}</option>
                          <option value="TEXT">{locale === "id" ? "Pesan teks" : "Text message"}</option>
                          <option value="IN_PERSON">{locale === "id" ? "Tatap muka" : "In person"}</option>
                          <option value="OTHER">{locale === "id" ? "Lainnya" : "Other"}</option>
                        </select>
                      </label>
                      <label className="block text-xs font-semibold text-slate-700">
                        {locale === "id" ? "Waktu aman untuk menghubungi" : "Safe time to contact"}
                        <input
                          required
                          minLength={3}
                          maxLength={160}
                          value={safeContactWindow}
                          onChange={(event) => setSafeContactWindow(event.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                        />
                      </label>
                    </div>
                  )}

                  <label className="block text-xs font-semibold text-slate-700">
                    {locale === "id" ? "Alasan penilaian (wajib)" : "Assessment rationale (required)"}
                    <textarea
                      required
                      minLength={10}
                      maxLength={1500}
                      rows={3}
                      value={reviewRationale}
                      onChange={(event) => setReviewRationale(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    {locale === "id" ? "Rencana tindak lanjut (opsional)" : "Follow-up plan (optional)"}
                    <textarea
                      maxLength={1000}
                      rows={2}
                      value={followUpPlan}
                      onChange={(event) => setFollowUpPlan(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-11 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-60"
                  >
                    {locale === "id" ? "Simpan penilaian" : "Save safety review"}
                  </button>
                </form>
              )}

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
            <div className="g-empty text-xs text-slate-500">
              {t.cases.selectCasePrompt}
            </div>
          )}
        </div>
      </div>

      {/* Transparent Rule-Based Pattern Analyzer */}
      {patterns && (
        <section className="g-card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-slate-900">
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
