"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Download,
  FileWarning,
  Info,
  Lock,
  Upload,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";
import {
  AREA_CLUSTERS,
  CLASSIFICATION_TYPES,
  INCIDENT_CATEGORIES,
} from "@/lib/constants";

interface MyReportItem {
  id: string;
  trackingCode: string;
  confidentialityMode: string;
  category: string;
  classificationType: string;
  description: string;
  approxTime: string;
  approxLocation: string;
  areaCluster: string;
  caseStatus: string;
  hasEvidenceFile: boolean;
  evidenceFilename: string | null;
  assignedHandler: { id: string; name: string } | null;
  notes: { id: string; noteType: string; content: string; createdAt: string }[];
  createdAt: string;
}

export default function SafeReportPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, locale, notify } = usePreferences();

  const [reports, setReports] = useState<MyReportItem[]>([]);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [category, setCategory] = useState("VERBAL");
  const [classificationType, setClassificationType] =
    useState("REPEATED_BULLYING");
  const [areaCluster, setAreaCluster] = useState<string>(AREA_CLUSTERS[0]);
  const [approxTime, setApproxTime] = useState("");
  const [approxLocation, setApproxLocation] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [confidentialityMode, setConfidentialityMode] = useState<
    "CONFIDENTIAL_IDENTIFIED" | "CONFIDENTIAL_MINIMAL"
  >("CONFIDENTIAL_IDENTIFIED");
  const [isOngoing, setIsOngoing] = useState(false);
  const [needsImmediateHelp, setNeedsImmediateHelp] = useState(false);
  const [acknowledgedPrivacyDisclosure, setAcknowledgedPrivacyDisclosure] =
    useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    if (!user) return;
    const res = await fetch("/api/reports", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { reports: MyReportItem[] };
      setReports(data.reports);
    }
  }, [user]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccessCode(null);

    try {
      const formData = new FormData();
      formData.append(
        "payload",
        JSON.stringify({
          category,
          classificationType,
          areaCluster,
          approxTime,
          approxLocation,
          description,
          evidenceNote,
          confidentialityMode,
          isOngoing,
          needsImmediateHelp,
          acknowledgedPrivacyDisclosure,
        })
      );
      if (file) {
        formData.append("evidence", file);
      }

      const res = await fetch("/api/reports", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        error?: string;
        report?: { trackingCode: string };
      };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }

      const code = data.report?.trackingCode ?? "SUBMITTED";
      setSuccessCode(code);
      notify(`${t.report.successPrefix} ${code}`, "success");
      setDescription("");
      setApproxTime("");
      setApproxLocation("");
      setEvidenceNote("");
      setFile(null);
      setAcknowledgedPrivacyDisclosure(false);
      setStep(1);
      await loadReports();
    } catch {
      setError(t.common.networkError);
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return <PageSkeleton title={t.common.loadingWorkspace} cards={2} />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <Lock className="mx-auto h-9 w-9 text-teal-800" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            {t.report.signInTitle}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            {t.report.signInDesc}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-semibold text-white"
            >
              {t.nav.signIn}
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-semibold text-slate-700"
            >
              {t.nav.createAccount}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="g-page-head">
        <div className="max-w-2xl space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900">
            <FileWarning className="h-3.5 w-3.5" />
            {t.report.badge}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.report.title}
          </h1>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            {t.report.subtitleBeforeLink}
            <Link href="/sos" className="font-bold text-red-700 underline">
              {t.report.subtitleLink}
            </Link>
            {t.report.subtitleAfterLink}
          </p>
        </div>

        <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
          <div>
            <p className="font-bold text-slate-900">{t.report.conflictTitle}</p>
            <p className="mt-0.5 leading-relaxed text-slate-600">
              {t.report.conflictDesc}
            </p>
          </div>
          <div>
            <p className="font-bold text-teal-900">{t.report.bullyingTitle}</p>
            <p className="mt-0.5 leading-relaxed text-slate-600">
              {t.report.bullyingDesc}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7"
        >
          <div className="space-y-3 border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">
              {t.report.formTitle}
            </h2>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <motion.div
                initial={{ width: "25%" }}
                animate={{ width: `${(step / 4) * 100}%` }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-teal-700"
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {t.report.stepPills.map((label, idx) => {
                const sNum = (idx + 1) as 1 | 2 | 3 | 4;
                const active = step === sNum;
                const passed = step > sNum;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setStep(sNum)}
                    className={`rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
                      active
                        ? "border-teal-700 bg-teal-50 text-teal-950"
                        : passed
                        ? "border-teal-200 bg-teal-50/40 text-teal-800"
                        : "border-slate-200 bg-slate-50 text-slate-500"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}
          {successCode && (
            <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {t.report.successPrefix}{" "}
              <code className="rounded bg-white px-2 py-0.5 font-mono font-bold">
                {successCode}
              </code>
            </div>
          )}

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                  {t.report.sec1Title}
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.report.categoryLabel}
                  </label>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                    {INCIDENT_CATEGORIES.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setCategory(c.value)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                          category === c.value
                            ? "border-teal-700 bg-teal-50 text-teal-950 ring-1 ring-teal-200"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {t.enums.categories[c.value] ?? c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.report.classificationLabel}
                  </label>
                  <select
                    value={classificationType}
                    onChange={(e) => setClassificationType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs"
                  >
                    {CLASSIFICATION_TYPES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {t.enums.classifications[c.value] ?? c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.report.descLabel}
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={15}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t.report.descPlaceholder}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs leading-relaxed"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs">
                    <input
                      type="checkbox"
                      checked={isOngoing}
                      onChange={(e) => setIsOngoing(e.target.checked)}
                      className="h-4 w-4 accent-teal-700"
                    />
                    <span>{t.report.ongoingLabel}</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/40 px-3 py-2.5 text-xs font-semibold text-red-900">
                    <input
                      type="checkbox"
                      checked={needsImmediateHelp}
                      onChange={(e) => setNeedsImmediateHelp(e.target.checked)}
                      className="h-4 w-4 accent-red-600"
                    />
                    <span>{t.report.urgentLabel}</span>
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-900"
                  >
                    {t.common.next}
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                  {t.report.sec2Title}
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.report.areaClusterLabel}
                    </label>
                    <select
                      value={areaCluster}
                      onChange={(e) => setAreaCluster(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      {AREA_CLUSTERS.map((a) => (
                        <option key={a} value={a}>
                          {t.enums.areaClusters[a] ?? a}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.report.approxTimeLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={approxTime}
                      onChange={(e) => setApproxTime(e.target.value)}
                      placeholder={t.report.approxTimePlaceholder}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.report.locationLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={approxLocation}
                      onChange={(e) => setApproxLocation(e.target.value)}
                      placeholder={t.report.locationPlaceholder}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.report.evidenceFileLabel}
                    </label>
                    <label className="mt-1 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-100">
                      <span className="flex items-center gap-2 truncate">
                        <Upload className="h-4 w-4 shrink-0 text-teal-700" />
                        <span className="truncate">
                          {file ? file.name : t.report.chooseFile}
                        </span>
                      </span>
                      {file && (
                        <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                          {Math.max(1, Math.round(file.size / 1024))} KB
                        </span>
                      )}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.report.evidenceNoteLabel}
                    </label>
                    <input
                      type="text"
                      value={evidenceNote}
                      onChange={(e) => setEvidenceNote(e.target.value)}
                      placeholder={t.report.evidenceNotePlaceholder}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    {t.common.back}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-900"
                  >
                    {t.common.next}
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                  {t.report.sec3Title}
                </p>

                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      setConfidentialityMode("CONFIDENTIAL_IDENTIFIED")
                    }
                    className={`rounded-2xl border p-3.5 text-left text-xs transition ${
                      confidentialityMode === "CONFIDENTIAL_IDENTIFIED"
                        ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-200"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span className="block font-bold text-slate-900">
                      {t.report.confIdentifiedTitle}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-600">
                      {t.report.confIdentifiedDesc}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfidentialityMode("CONFIDENTIAL_MINIMAL")
                    }
                    className={`rounded-2xl border p-3.5 text-left text-xs transition ${
                      confidentialityMode === "CONFIDENTIAL_MINIMAL"
                        ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-200"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span className="block font-bold text-slate-900">
                      {t.report.confMinimalTitle}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-600">
                      {t.report.confMinimalDesc}
                    </span>
                  </button>
                </div>

                <label className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
                  <input
                    type="checkbox"
                    required
                    checked={acknowledgedPrivacyDisclosure}
                    onChange={(e) =>
                      setAcknowledgedPrivacyDisclosure(e.target.checked)
                    }
                    className="mt-0.5 h-4 w-4 accent-teal-700"
                  />
                  <span>
                    <strong>{t.report.disclosureStrong}</strong>{" "}
                    {t.report.disclosureBody}
                  </span>
                </label>

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    {t.common.back}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-900"
                  >
                    {t.report.reviewBtn}
                  </button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {t.report.reviewTitle}
                  </h3>
                  <p className="text-xs text-slate-600">{t.report.reviewSub}</p>
                </div>

                <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p>
                    <strong>{t.report.categoryLabel}:</strong>{" "}
                    {t.enums.categories[category] ?? category}
                  </p>
                  <p>
                    <strong>{t.report.classificationLabel}:</strong>{" "}
                    {t.enums.classifications[classificationType] ??
                      classificationType}
                  </p>
                  <p>
                    <strong>{t.report.areaClusterLabel}:</strong>{" "}
                    {t.enums.areaClusters[areaCluster] ?? areaCluster} &bull;{" "}
                    {approxLocation || "—"} ({approxTime || "—"})
                  </p>
                  <p>
                    <strong>
                      {locale === "id" ? "Mode Kerahasiaan" : "Confidentiality Mode"}:
                    </strong>{" "}
                    {confidentialityMode === "CONFIDENTIAL_MINIMAL"
                      ? t.report.confMinimalTitle
                      : t.report.confIdentifiedTitle}
                  </p>
                  <p className="rounded-xl bg-white p-3 text-slate-700">
                    {description || "—"}
                  </p>
                  {file && (
                    <p className="font-semibold text-teal-800">
                      {file.name} ({Math.max(1, Math.round(file.size / 1024))}{" "}
                      KB)
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700"
                  >
                    {t.report.reviewEditBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-teal-800 px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-teal-900 active:scale-[0.98] disabled:opacity-60"
                  >
                    {busy ? t.common.submitting : t.report.submitBtn}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* My Reports Status List */}
        <section className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {t.report.myReportsTitle} ({reports.length})
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Info className="h-3.5 w-3.5" /> {t.report.privateBadge}
            </span>
          </div>

          {reports.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <FileWarning className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-800">
                {t.report.emptyReportsTitle}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {t.report.emptyReportsDesc}
              </p>
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 font-mono text-xs font-bold text-teal-900">
                    {r.trackingCode}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
                    {t.enums.caseStatus[r.caseStatus] ?? r.caseStatus}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900">
                  {t.enums.categories[r.category] ?? r.category} &bull;{" "}
                  {t.enums.areaClusters[r.areaCluster] ?? r.areaCluster}
                </p>
                <p className="line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {r.description}
                </p>
                {r.hasEvidenceFile && (
                  <a
                    href={`/api/reports/${r.id}/evidence`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t.report.downloadEvidence} ({r.evidenceFilename})
                  </a>
                )}
                {r.notes.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                    <p className="text-[11px] font-bold text-slate-700">
                      {t.report.followUpTitle}
                    </p>
                    {r.notes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-700"
                      >
                        <span className="font-bold text-teal-800">
                          {t.enums.noteTypes[n.noteType] ?? n.noteType}:
                        </span>{" "}
                        {n.content}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    </PageTransition>
  );
}
