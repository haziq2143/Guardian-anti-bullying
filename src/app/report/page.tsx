"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  CheckCircle2,
  Download,
  FileText,
  FileWarning,
  Info,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";
import {
  AREA_CLUSTERS,
  CLASSIFICATION_TYPES,
  INCIDENT_CATEGORIES,
  MAX_EVIDENCE_BYTES,
  MAX_EVIDENCE_FILES,
} from "@/lib/constants";

const REPORT_PAGE_SIZE = 10;

// Phone screenshots routinely exceed 3 MB. Downscale to 1600px on the long
// edge and re-encode as JPEG before upload; PDFs are skipped (cannot be
// compressed in-browser).
const IMAGE_TARGET_BYTES = 1.5 * 1024 * 1024;
const IMAGE_MAX_DIMENSION = 1600;

async function compressImage(file: File): Promise<File> {
  if (file.size <= IMAGE_TARGET_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(
      1,
      IMAGE_MAX_DIMENSION / Math.max(bitmap.width, bitmap.height)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82)
    );
    if (!blob || blob.size >= file.size) return file;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "evidence";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    // HEIC or unsupported codecs cannot be decoded; send the original and let
    // the server-side size check reject it with a clear error.
    return file;
  }
}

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
  evidenceFiles: {
    id: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    kind: string;
  }[];
  assignedHandler: { id: string; name: string } | null;
  notes: { id: string; noteType: string; content: string; createdAt: string }[];
  createdAt: string;
}

export default function SafeReportPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, locale, notify } = usePreferences();

  const [reports, setReports] = useState<MyReportItem[]>([]);
  const [reportTotal, setReportTotal] = useState(0);
  const [reportCursor, setReportCursor] = useState<string | null>(null);
  const [reportsLoadingMore, setReportsLoadingMore] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [category, setCategory] = useState("VERBAL");
  const [classificationType, setClassificationType] =
    useState("REPEATED_BULLYING");
  const [reporterRelationship, setReporterRelationship] = useState<
    "SELF" | "WITNESS" | "FAMILY" | "OTHER"
  >("SELF");
  const [areaCluster, setAreaCluster] = useState<string>(AREA_CLUSTERS[0]);
  const [approxTime, setApproxTime] = useState("");
  const [approxLocation, setApproxLocation] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [confidentialityMode, setConfidentialityMode] = useState<
    "CONFIDENTIAL_IDENTIFIED" | "CONFIDENTIAL_MINIMAL" | "ANONYMOUS"
  >("ANONYMOUS");
  const [isOngoing, setIsOngoing] = useState(false);
  const [needsImmediateHelp, setNeedsImmediateHelp] = useState(false);
  const [acknowledgedPrivacyDisclosure, setAcknowledgedPrivacyDisclosure] =
    useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState<
    { file: File; previewUrl: string | null }[]
  >([]);
  const [evidenceBusy, setEvidenceBusy] = useState(false);
  const [evidenceFileError, setEvidenceFileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);
  const [anonymousSubmitted, setAnonymousSubmitted] = useState(false);
  const [anonymousAccessCode, setAnonymousAccessCode] = useState<string | null>(null);
  const [followUpCode, setFollowUpCode] = useState("");
  const [followUpAccessCode, setFollowUpAccessCode] = useState("");
  const [followUpResult, setFollowUpResult] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const previousStepRef = useRef(step);

  // On small screens the next step can start above the viewport. Bring the
  // form back into view without hijacking the very first render.
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? "auto"
      : "smooth";
    formRef.current?.scrollIntoView({ behavior, block: "start" });
  }, [step]);

  const loadReports = useCallback(
    async (options?: { append?: boolean; cursor?: string | null }) => {
      if (!user) return;
      const params = new URLSearchParams({ limit: String(REPORT_PAGE_SIZE) });
      if (options?.cursor) params.set("cursor", options.cursor);
      const res = await fetch(`/api/reports?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        reports: MyReportItem[];
        total?: number;
        nextCursor?: string | null;
      };
      setReports((current) => {
        if (!options?.append) return data.reports;
        const seen = new Set(current.map((report) => report.id));
        return [
          ...current,
          ...data.reports.filter((report) => !seen.has(report.id)),
        ];
      });
      setReportTotal(data.total ?? data.reports.length);
      setReportCursor(data.nextCursor ?? null);
    },
    [user]
  );

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const loadMoreReports = async () => {
    if (!reportCursor || reportsLoadingMore) return;
    setReportsLoadingMore(true);
    try {
      await loadReports({ append: true, cursor: reportCursor });
    } finally {
      setReportsLoadingMore(false);
    }
  };

  const checkAnonymousFollowUp = async (event: React.FormEvent) => {
    event.preventDefault();
    setFollowUpResult(null);
    try {
      const res = await fetch("/api/reports/follow-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingCode: followUpCode,
          accessCode: followUpAccessCode,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        report?: {
          trackingCode: string;
          caseStatus: string;
          priority: string;
          followUps: { content: string; createdAt: string }[];
        };
      };
      if (!res.ok || !data.report) {
        throw new Error(data.error ?? "Follow-up could not be found.");
      }
      const followUpText = data.report.followUps
        .map((item) => item.content)
        .join("\n");
      setFollowUpResult(
        `${data.report.trackingCode} · ${data.report.caseStatus} · ${data.report.priority}` +
        (followUpText ? `\n${followUpText}` : "")
      );
    } catch (err) {
      setFollowUpResult(err instanceof Error ? err.message : "Follow-up could not be found.");
    }
  };

  const handleEvidenceAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (selected.length === 0) return;
    setError(null);

    const room = MAX_EVIDENCE_FILES - evidenceFiles.length;
    if (room <= 0) {
      setEvidenceFileError(t.report.evidenceLimitReached);
      return;
    }

    const accepted = selected.slice(0, room);
    if (selected.length > room) {
      setEvidenceFileError(t.report.evidenceLimitReached);
    } else {
      setEvidenceFileError(null);
    }

    setEvidenceBusy(true);
    try {
      const next: { file: File; previewUrl: string | null }[] = [];
      for (const file of accepted) {
        const finalFile = file.type.startsWith("image/")
          ? await compressImage(file)
          : file;
        if (finalFile.size > MAX_EVIDENCE_BYTES) {
          setEvidenceFileError(
            `${t.report.evidenceFileTooLarge}: ${file.name}`
          );
          continue;
        }
        next.push({
          file: finalFile,
          previewUrl: file.type.startsWith("image/")
            ? URL.createObjectURL(finalFile)
            : null,
        });
      }
      setEvidenceFiles((current) => [...current, ...next]);
    } finally {
      setEvidenceBusy(false);
    }
  };

  const handleEvidenceRemove = (index: number) => {
    setEvidenceFiles((current) => {
      const removed = current[index];
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      return current.filter((_, i) => i !== index);
    });
    setEvidenceFileError(null);
  };

  useEffect(
    () => () => {
      for (const item of evidenceFiles) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
    },
    // Revoke remaining preview URLs when the page unmounts. Intentionally runs
    // once; the latest array is captured through the closure of this effect's
    // creation, and handleEvidenceRemove revokes per-removal otherwise.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccessCode(null);
    setAnonymousSubmitted(false);

    try {
      const formData = new FormData();
      formData.append(
        "payload",
        JSON.stringify({
          category,
          classificationType,
          reporterRelationship,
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
      for (const item of evidenceFiles) {
        formData.append("evidence", item.file);
      }

      const res = await fetch("/api/reports", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        error?: string;
        report?: { trackingCode: string; anonymousAccessCode?: string };
      };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }

      const code = data.report?.trackingCode ?? "SUBMITTED";
      setSuccessCode(code);
      setAnonymousAccessCode(data.report?.anonymousAccessCode ?? null);
      setAnonymousSubmitted(confidentialityMode === "ANONYMOUS");
      notify(`${t.report.successPrefix} ${code}`, "success");
      setDescription("");
      setApproxTime("");
      setApproxLocation("");
      setEvidenceNote("");
      for (const item of evidenceFiles) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
      setEvidenceFiles([]);
      setAcknowledgedPrivacyDisclosure(false);
      setStep(1);
      if (user && confidentialityMode !== "ANONYMOUS") {
        await loadReports();
      }
    } catch {
      setError(t.common.networkError);
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return <PageSkeleton title={t.common.loadingWorkspace} cards={2} />;
  }

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="g-page-head g-page-head--sky">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-teal-900">
            <FileWarning className="h-3.5 w-3.5" />
            {t.report.badge}
          </div>
          <h1 className="font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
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

      {!user && (
        <aside className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950">
          {t.report.guestReportNotice}{" "}
          <Link href="/login" className="font-bold underline">{t.nav.signIn}</Link>
        </aside>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <form
          id="report-form"
          ref={formRef}
          onSubmit={handleSubmit}
          className="g-card space-y-5 p-5 sm:p-6 lg:col-span-7"
        >
          <div className="space-y-3 border-b border-slate-100 pb-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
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
            <div role="status" className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
              <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {t.report.successPrefix}{" "}
              <code className="rounded bg-white px-2 py-0.5 font-mono font-bold">
                {successCode}
              </code>
              </div>
              {anonymousSubmitted && <p className="mt-2 leading-5">{t.report.successAnonymous}</p>}
              {anonymousAccessCode && (
                <p className="mt-2 leading-5">
                  {locale === "id" ? "Kode akses rahasia sekali pemakaian:" : "One-time secret access code:"}{" "}
                  <code className="rounded bg-white px-2 py-0.5 font-mono font-bold">{anonymousAccessCode}</code>
                </p>
              )}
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
                    {locale === "id"
                      ? "Hubungan pelapor dengan insiden"
                      : "Your relationship to the incident"}
                  </label>
                  <select
                    value={reporterRelationship}
                    onChange={(e) =>
                      setReporterRelationship(
                        e.target.value as typeof reporterRelationship
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs"
                  >
                    <option value="SELF">
                      {locale === "id" ? "Saya yang mengalami" : "I experienced it"}
                    </option>
                    <option value="WITNESS">
                      {locale === "id" ? "Saya menyaksikan langsung" : "I witnessed it directly"}
                    </option>
                    <option value="FAMILY">
                      {locale === "id" ? "Saya anggota keluarga / pendukung" : "I am family / a supporter"}
                    </option>
                    <option value="OTHER">
                      {locale === "id" ? "Saya mengetahui dari sumber lain" : "I heard about it from another source"}
                    </option>
                  </select>
                </div>

                {reporterRelationship !== "SELF" && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
                    {locale === "id"
                      ? "Kamu dapat mengirim laporan pihak ketiga tanpa persetujuan korban. Mengirim laporan tidak otomatis menghubungi korban; keputusan kontak harus melalui penilaian keselamatan oleh petugas berwenang."
                      : "You can submit a third-party report without the affected person's consent. Submission does not contact them; any contact decision requires a safety assessment by an authorized human reviewer."}
                  </div>
                )}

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

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.report.evidenceFileLabel}
                  </label>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-100 ${
                        evidenceFiles.length >= MAX_EVIDENCE_FILES
                          ? "pointer-events-none opacity-50"
                          : ""
                      }`}
                    >
                      <Upload className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                      {t.report.evidenceChooseLabel}
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        onChange={(e) => void handleEvidenceAdd(e)}
                        className="hidden"
                      />
                    </label>
                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 transition hover:bg-slate-100 ${
                        evidenceFiles.length >= MAX_EVIDENCE_FILES
                          ? "pointer-events-none opacity-50"
                          : ""
                      }`}
                    >
                      <Camera className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                      {t.report.evidenceCameraLabel}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => void handleEvidenceAdd(e)}
                        className="hidden"
                      />
                    </label>
                    <span className="self-center text-[11px] font-semibold text-slate-500">
                      {evidenceFiles.length}/{MAX_EVIDENCE_FILES}{" "}
                      {t.report.evidenceCountSuffix}
                    </span>
                  </div>
                  {evidenceBusy && (
                    <p className="mt-1.5 text-[11px] font-semibold text-teal-800">
                      {t.common.submitting}
                    </p>
                  )}
                  {evidenceFileError && (
                    <p className="mt-1.5 text-[11px] font-semibold text-red-700">
                      {evidenceFileError}
                    </p>
                  )}
                  {evidenceFiles.length > 0 && (
                    <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {evidenceFiles.map((item, index) => (
                        <li
                          key={`${item.file.name}-${index}`}
                          className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                        >
                          <div className="flex h-20 items-center justify-center bg-slate-100">
                            {item.previewUrl ? (
                              // Local object URL; next/image cannot optimize
                              // blob: previews, so a raw img element is correct here.
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="h-20 w-full object-cover"
                              />
                            ) : (
                              <FileText
                                className="h-6 w-6 text-slate-500"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                            <span className="truncate text-[10px] font-semibold text-slate-700">
                              {item.file.name}
                            </span>
                            <span className="shrink-0 text-[10px] font-bold text-slate-500">
                              {Math.max(1, Math.round(item.file.size / 1024))} KB
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleEvidenceRemove(index)}
                            aria-label={`${t.report.evidenceRemove}: ${item.file.name}`}
                            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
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
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                  />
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

                <div className={`grid gap-2 ${user ? "sm:grid-cols-3" : "sm:grid-cols-1"}`}>
                  {user && (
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
                  )}
                  {user && (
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
                  )}
                  <button
                    type="button"
                    onClick={() => setConfidentialityMode("ANONYMOUS")}
                    className={`rounded-2xl border p-3.5 text-left text-xs transition ${
                      confidentialityMode === "ANONYMOUS"
                        ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-200"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span className="block font-bold text-slate-900">{t.report.anonymousTitle}</span>
                    <span className="mt-0.5 block text-[11px] text-slate-600">{t.report.anonymousDesc}</span>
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
                    <strong>
                      {locale === "id" ? "Hubungan pelapor" : "Reporter relationship"}:
                    </strong>{" "}
                    {reporterRelationship === "SELF"
                      ? locale === "id" ? "Mengalami sendiri" : "Self"
                      : reporterRelationship === "WITNESS"
                      ? locale === "id" ? "Saksi langsung" : "Direct witness"
                      : reporterRelationship === "FAMILY"
                      ? locale === "id" ? "Keluarga / pendukung" : "Family / supporter"
                      : locale === "id" ? "Sumber lain" : "Other source"}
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
                    {confidentialityMode === "ANONYMOUS"
                      ? t.report.anonymousTitle
                      : confidentialityMode === "CONFIDENTIAL_MINIMAL"
                      ? t.report.confMinimalTitle
                      : t.report.confIdentifiedTitle}
                  </p>
                  <p className="rounded-xl bg-white p-3 text-slate-700">
                    {description || "—"}
                  </p>
                  {evidenceFiles.length > 0 && (
                    <div className="space-y-1">
                      {evidenceFiles.map((item, index) => (
                        <p
                          key={`${item.file.name}-review-${index}`}
                          className="font-semibold text-teal-800"
                        >
                          {item.file.name} (
                          {Math.max(1, Math.round(item.file.size / 1024))} KB)
                        </p>
                      ))}
                    </div>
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
        {user ? <section className="space-y-4 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {t.report.myReportsTitle} ({reportTotal})
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-800">
              <Info className="h-3.5 w-3.5" /> {t.report.privateBadge}
            </span>
          </div>

          {reports.length === 0 ? (
            <div className="g-empty">
              <span className="g-icon-chip mx-auto">
                <FileWarning className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-bold text-slate-800">
                {t.report.emptyReportsTitle}
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
                {t.report.emptyReportsDesc}
              </p>
            </div>
          ) : (
            <>
              {reports.map((r) => (
                <div key={r.id} className="g-card space-y-3 p-5">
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
                {r.hasEvidenceFile && r.evidenceFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {r.evidenceFiles.map((e) => (
                      <a
                        key={e.id}
                        href={`/api/reports/${r.id}/evidence?evidenceId=${e.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-50"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.report.downloadEvidence} ({e.filename})
                      </a>
                    ))}
                  </div>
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
              ))}
              {reportCursor && (
                <button
                  type="button"
                  onClick={() => void loadMoreReports()}
                  disabled={reportsLoadingMore}
                  className="w-full rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-100 disabled:opacity-60"
                >
                  {reportsLoadingMore
                    ? t.common.loadingMore
                    : `${t.common.loadMore} (${reports.length} / ${reportTotal})`}
                </button>
              )}
            </>
          )}
          </section> : (
            <aside className="g-card space-y-3 p-5 lg:col-span-5">
              <p className="text-sm font-bold text-slate-900">{t.report.anonymousTitle}</p>
              <p className="text-sm leading-6 text-slate-700">
                {locale === "id"
                  ? "Gunakan kode referensi dan kode akses rahasia untuk melihat status serta follow-up anonim."
                  : "Use your reference code and secret access code to check status and anonymous follow-ups."}
              </p>
              <form onSubmit={checkAnonymousFollowUp} className="space-y-2">
                <input
                  value={followUpCode}
                  onChange={(event) => setFollowUpCode(event.target.value)}
                  placeholder={locale === "id" ? "Kode referensi" : "Reference code"}
                  className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="password"
                  value={followUpAccessCode}
                  onChange={(event) => setFollowUpAccessCode(event.target.value)}
                  placeholder={locale === "id" ? "Kode akses rahasia" : "Secret access code"}
                  className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
                <button type="submit" className="min-h-11 w-full rounded-xl bg-teal-800 px-4 text-sm font-bold text-white">
                  {locale === "id" ? "Periksa status" : "Check status"}
                </button>
              </form>
              {followUpResult && (
                <pre role="status" className="whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  {followUpResult}
                </pre>
              )}
            </aside>
        )}
      </div>
    </PageTransition>
  );
}
