"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  Flag,
  Lock,
  MapPin,
  Save,
  ShieldOff,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

type ReviewStatus = "PENDING" | "VERIFIED" | "REJECTED";
type FilterStatus = "ALL" | "FLAGGED" | ReviewStatus;
type IssueReason =
  | "CLOSED_PERMANENTLY"
  | "PHONE_INACTIVE"
  | "ADDRESS_CHANGED"
  | "SERVICE_UNAVAILABLE"
  | "WRONG_HOURS"
  | "OTHER";
type IssueStatus = "OPEN" | "RESOLVED" | "DISMISSED";

interface SafeZoneIssueItem {
  id: string;
  reason: IssueReason;
  details: string;
  suggestedCorrection: string;
  status: IssueStatus;
  reviewNote: string;
  createdAt: string;
  reviewedAt: string | null;
  reportedBy: { id: string; name: string; email: string } | null;
  reviewedBy: { id: string; name: string } | null;
}

interface FacilitySuggestion {
  id: string;
  name: string;
  category: string;
  address: string;
  phone: string;
  operatingHours: string;
  sourceName: string;
  sourceUrl: string;
  status: ReviewStatus;
  reviewNote: string;
  createdAt: string;
  lastVerifiedAt: string | null;
  submittedBy: { name: string; email: string } | null;
  verifiedBy: { name: string } | null;
  openIssueCount?: number;
  issueReports?: SafeZoneIssueItem[];
}

const ISSUE_REASON_LABELS: Record<IssueReason, { id: string; en: string }> = {
  CLOSED_PERMANENTLY: {
    id: "Tutup permanen / tidak beroperasi",
    en: "Closed permanently",
  },
  PHONE_INACTIVE: {
    id: "Nomor telepon tidak aktif",
    en: "Phone inactive",
  },
  ADDRESS_CHANGED: {
    id: "Alamat berubah",
    en: "Address changed",
  },
  SERVICE_UNAVAILABLE: {
    id: "Layanan tidak tersedia",
    en: "Service unavailable",
  },
  WRONG_HOURS: {
    id: "Jam layanan salah",
    en: "Wrong operating hours",
  },
  OTHER: {
    id: "Masalah informasi lainnya",
    en: "Other info issue",
  },
};

function toSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function SafeZoneReviewPage() {
  const { user, loading: authLoading } = useAuth();
  const { locale } = usePreferences();
  const [locations, setLocations] = useState<FacilitySuggestion[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("ALL");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [edits, setEdits] = useState<Record<string, Partial<FacilitySuggestion>>>({});
  const [issueNotes, setIssueNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingIssueId, setSavingIssueId] = useState<string | null>(null);

  const copy = locale === "id"
    ? {
        title: "Tinjau usulan fasilitas & laporan info salah",
        subtitle: "Periksa sumber sebelum menyetujui, dan tindak lanjuti laporan warga jika fasilitas tutup atau info berubah.",
        back: "Kembali ke Zona Aman",
        loading: "Memuat antrean fasilitas...",
        empty: "Belum ada fasilitas yang cocok dengan filter ini.",
        source: "Sumber",
        submittedBy: "Diusulkan oleh",
        submitted: "Dikirim",
        note: "Catatan tinjauan (opsional)",
        notePlaceholder: "Catat alasan penolakan atau konteks verifikasi",
        verify: "Verifikasi dan publikasikan",
        reject: "Tolak usulan",
        verified: "Terverifikasi",
        rejected: "Ditolak",
        pending: "Menunggu tinjauan",
        verifiedBy: "Diverifikasi oleh",
        verifiedAt: "Tanggal verifikasi",
        requestFailed: "Tidak dapat memuat atau menyimpan perubahan. Coba lagi.",
        update: "Simpan perubahan (kembali ke antrean tinjauan)",
        name: "Nama fasilitas",
        category: "Kategori",
        address: "Alamat dan area",
        phone: "Telepon",
        hours: "Jam layanan",
        sourceName: "Nama sumber",
        sourceUrl: "URL sumber",
        filterAll: "Semua",
        filterFlagged: "Ada laporan info salah",
        issuesTitle: "Laporan informasi salah dari komunitas",
        reportedBy: "Dilaporkan oleh",
        suggestedFix: "Saran perbaikan",
        issueNoteLabel: "Catatan moderasi laporan (opsional)",
        issueResolveKeep: "Selesai (info diperbarui)",
        issueResolveSuspend: "Selesai & cabut dari publik",
        issueDismiss: "Tolak laporan (info akurat)",
        issueStatusOpen: "Terbuka",
        issueStatusResolved: "Diselesaikan",
        issueStatusDismissed: "Ditolak (akurat)",
        issueSaved: "Moderasi laporan informasi berhasil disimpan.",
        locationSaved: "Perubahan fasilitas berhasil disimpan.",
      }
    : {
        title: "Review facility suggestions & inaccuracy reports",
        subtitle: "Verify sources before publishing, and review community flags when a facility closes or changes details.",
        back: "Back to Safe Zone",
        loading: "Loading facility queue...",
        empty: "No facilities match the current filter.",
        source: "Source",
        submittedBy: "Suggested by",
        submitted: "Submitted",
        note: "Review note (optional)",
        notePlaceholder: "Record rejection reasoning or verification context",
        verify: "Verify and publish",
        reject: "Reject suggestion",
        verified: "Verified",
        rejected: "Rejected",
        pending: "Awaiting review",
        verifiedBy: "Verified by",
        verifiedAt: "Verification date",
        requestFailed: "Could not load or save changes. Please try again.",
        update: "Save changes (return to review queue)",
        name: "Facility name",
        category: "Category",
        address: "Address and area",
        phone: "Phone",
        hours: "Operating hours",
        sourceName: "Source name",
        sourceUrl: "Source URL",
        filterAll: "All",
        filterFlagged: "Flagged issues",
        issuesTitle: "Community inaccuracy reports",
        reportedBy: "Reported by",
        suggestedFix: "Suggested correction",
        issueNoteLabel: "Issue moderation note (optional)",
        issueResolveKeep: "Resolve (info updated)",
        issueResolveSuspend: "Resolve & remove from public",
        issueDismiss: "Dismiss report (info accurate)",
        issueStatusOpen: "Open",
        issueStatusResolved: "Resolved",
        issueStatusDismissed: "Dismissed",
        issueSaved: "Inaccuracy report moderation saved.",
        locationSaved: "Facility update saved.",
      };

  const loadLocations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/safe-zones", { cache: "no-store" });
      if (!response.ok) throw new Error(copy.requestFailed);
      const payload = (await response.json()) as { locations: FacilitySuggestion[] };
      setLocations(payload.locations);
      setNotes(Object.fromEntries(payload.locations.map((location) => [location.id, location.reviewNote])));
      setEdits(Object.fromEntries(payload.locations.map((location) => [location.id, {
        name: location.name,
        category: location.category,
        address: location.address,
        phone: location.phone,
        operatingHours: location.operatingHours,
        sourceName: location.sourceName,
        sourceUrl: location.sourceUrl,
      }])));
      const initialIssueNotes: Record<string, string> = {};
      for (const loc of payload.locations) {
        for (const issue of loc.issueReports ?? []) {
          initialIssueNotes[issue.id] = issue.reviewNote ?? "";
        }
      }
      setIssueNotes(initialIssueNotes);
    } catch {
      setError(copy.requestFailed);
    } finally {
      setLoading(false);
    }
  }, [copy.requestFailed]);

  useEffect(() => {
    if (!authLoading && user?.role === "SUPER_ADMIN") {
      void loadLocations();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, loadLocations, user]);

  const totalOpenIssues = useMemo(
    () =>
      locations.reduce(
        (sum, loc) => sum + (loc.openIssueCount ?? 0),
        0
      ),
    [locations]
  );

  const visibleLocations = useMemo(() => {
    if (filter === "ALL") return locations;
    if (filter === "FLAGGED") {
      return locations.filter((loc) => (loc.openIssueCount ?? 0) > 0);
    }
    return locations.filter((loc) => loc.status === filter);
  }, [filter, locations]);

  const updateLocation = async (id: string, decision?: "VERIFIED" | "REJECTED") => {
    setSavingId(id);
    setError("");
    setFeedback("");
    try {
      const response = await fetch(`/api/admin/safe-zones/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...edits[id], decision, reviewNote: notes[id] ?? "" }),
      });
      if (!response.ok) throw new Error(copy.requestFailed);
      setFeedback(copy.locationSaved);
      await loadLocations();
    } catch {
      setError(copy.requestFailed);
    } finally {
      setSavingId(null);
    }
  };

  const moderateIssue = async (
    issueId: string,
    decision: "RESOLVED" | "DISMISSED",
    suspendLocation = false
  ) => {
    setSavingIssueId(issueId);
    setError("");
    setFeedback("");
    try {
      const response = await fetch(`/api/admin/safe-zones/issues/${issueId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          suspendLocation,
          reviewNote: issueNotes[issueId] ?? "",
        }),
      });
      if (!response.ok) throw new Error(copy.requestFailed);
      setFeedback(copy.issueSaved);
      await loadLocations();
    } catch {
      setError(copy.requestFailed);
    } finally {
      setSavingIssueId(null);
    }
  };

  const statusLabel = (status: ReviewStatus) =>
    status === "VERIFIED" ? copy.verified : status === "REJECTED" ? copy.rejected : copy.pending;

  const issueStatusLabel = (status: IssueStatus) =>
    status === "RESOLVED"
      ? copy.issueStatusResolved
      : status === "DISMISSED"
      ? copy.issueStatusDismissed
      : copy.issueStatusOpen;

  const filterTabs: { key: FilterStatus; label: string }[] = [
    { key: "ALL", label: `${copy.filterAll} (${locations.length})` },
    { key: "FLAGGED", label: `${copy.filterFlagged} (${totalOpenIssues})` },
    { key: "PENDING", label: copy.pending },
    { key: "VERIFIED", label: copy.verified },
    { key: "REJECTED", label: copy.rejected },
  ];

  if (authLoading) {
    return <PageSkeleton title={copy.title} cards={2} />;
  }

  if (!user || user.role !== "SUPER_ADMIN") {
    return (
      <PageTransition className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="g-card space-y-4 p-6 text-center sm:p-8">
          <span className="g-icon-chip mx-auto">
            <Lock className="h-5 w-5" />
          </span>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            {locale === "id"
              ? "Akses Terbatas: Khusus Super Admin"
              : "Restricted Access: Super Admin Only"}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600">
            {locale === "id"
              ? "Halaman moderasi usulan fasilitas dan laporan informasi salah Safe Zone hanya dapat diakses oleh akun SUPER_ADMIN."
              : "Moderation of Safe Zone facility suggestions and community inaccuracy reports is restricted to SUPER_ADMIN accounts."}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {!user ? (
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-xl bg-[#426477] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#344e5b]"
              >
                {locale === "id" ? "Masuk" : "Sign in"}
              </Link>
            ) : (
              <Link
                href="/safe-zone"
                className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                {copy.back}
              </Link>
            )}
          </div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sky">
        <Link href="/safe-zone" className="inline-flex items-center gap-2 text-sm font-bold text-teal-900 hover:underline">
          <ArrowLeft className="h-4 w-4" /> {copy.back}
        </Link>
        <div className="mt-4 flex items-center gap-2 text-teal-900">
          <MapPin className="h-5 w-5" />
          <span className="g-eyebrow text-xs">{locale === "id" ? "ADMINISTRASI" : "ADMINISTRATION"}</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">{copy.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">{copy.subtitle}</p>

        <div className="mt-5 flex flex-wrap gap-2">
          {filterTabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.key)}
                className={`min-h-10 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-[#426477] text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
      {feedback && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">{feedback}</p>}

      {loading ? (
        <p className="g-card p-5 text-sm text-slate-700">{copy.loading}</p>
      ) : visibleLocations.length === 0 ? (
        <p className="g-card p-5 text-sm text-slate-700">{copy.empty}</p>
      ) : (
        <div className="space-y-4">
          {visibleLocations.map((location) => {
            const openCount = location.openIssueCount ?? 0;
            const issues = location.issueReports ?? [];
            return (
              <article key={location.id} className="g-card space-y-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                        location.status === "VERIFIED" ? "bg-emerald-100 text-emerald-900" :
                        location.status === "REJECTED" ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"
                      }`}>{statusLabel(location.status)}</span>
                      {openCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-950">
                          <AlertTriangle className="h-3 w-3" />
                          {openCount} {copy.issueStatusOpen}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 font-display text-xl font-semibold text-slate-900">{location.name}</h2>
                  </div>
                  <span className="text-xs text-slate-500">{copy.submitted}: {new Date(location.createdAt).toLocaleDateString(locale === "id" ? "id-ID" : "en-US")}</span>
                </div>

                {issues.length > 0 && (
                  <section className="space-y-3 rounded-xl border border-amber-300 bg-amber-50/60 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-amber-950">
                      <Flag className="h-4 w-4" />
                      {copy.issuesTitle} ({issues.length})
                    </h3>
                    <div className="space-y-3">
                      {issues.map((issue) => (
                        <div
                          key={issue.id}
                          className="space-y-2.5 rounded-xl border border-amber-200 bg-white p-3.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              {locale === "id"
                                ? ISSUE_REASON_LABELS[issue.reason]?.id ?? issue.reason
                                : ISSUE_REASON_LABELS[issue.reason]?.en ?? issue.reason}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                issue.status === "OPEN"
                                  ? "bg-amber-100 text-amber-950"
                                  : issue.status === "RESOLVED"
                                  ? "bg-emerald-100 text-emerald-900"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {issueStatusLabel(issue.status)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-800">{issue.details}</p>
                          {issue.suggestedCorrection && (
                            <p className="text-slate-700">
                              <strong>{copy.suggestedFix}:</strong> {issue.suggestedCorrection}
                            </p>
                          )}
                          <p className="text-slate-500">
                            {copy.reportedBy}:{" "}
                            {issue.reportedBy?.name ??
                              issue.reportedBy?.email ??
                              (locale === "id" ? "Akun dihapus" : "Deleted account")}{" "}
                            &bull;{" "}
                            {new Date(issue.createdAt).toLocaleString(
                              locale === "id" ? "id-ID" : "en-US"
                            )}
                          </p>

                          {issue.status === "OPEN" ? (
                            <div className="space-y-2 border-t border-slate-100 pt-2.5">
                              <label className="block text-xs font-semibold text-slate-700">
                                {copy.issueNoteLabel}
                                <input
                                  type="text"
                                  maxLength={500}
                                  value={issueNotes[issue.id] ?? ""}
                                  onChange={(event) =>
                                    setIssueNotes((prev) => ({
                                      ...prev,
                                      [issue.id]: event.target.value,
                                    }))
                                  }
                                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal"
                                />
                              </label>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={savingIssueId === issue.id}
                                  onClick={() =>
                                    void moderateIssue(issue.id, "RESOLVED", false)
                                  }
                                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {copy.issueResolveKeep}
                                </button>
                                <button
                                  type="button"
                                  disabled={savingIssueId === issue.id}
                                  onClick={() =>
                                    void moderateIssue(issue.id, "RESOLVED", true)
                                  }
                                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-red-700 px-3 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-60"
                                >
                                  <ShieldOff className="h-3.5 w-3.5" />
                                  {copy.issueResolveSuspend}
                                </button>
                                <button
                                  type="button"
                                  disabled={savingIssueId === issue.id}
                                  onClick={() =>
                                    void moderateIssue(issue.id, "DISMISSED", false)
                                  }
                                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  {copy.issueDismiss}
                                </button>
                              </div>
                            </div>
                          ) : (
                            issue.reviewNote && (
                              <p className="rounded-lg bg-slate-50 p-2 text-slate-700">
                                <strong>{copy.note}:</strong> {issue.reviewNote}
                              </p>
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold text-slate-700">{copy.name}
                    <input value={edits[location.id]?.name ?? ""} onChange={(event) => setEdits((current) => ({ ...current, [location.id]: { ...current[location.id], name: event.target.value } }))} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                  </label>
                  <label className="text-xs font-bold text-slate-700">{copy.category}
                    <select value={edits[location.id]?.category ?? location.category} onChange={(event) => setEdits((current) => ({ ...current, [location.id]: { ...current[location.id], category: event.target.value } }))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
                      {["SECURITY_POST", "HEALTHCARE", "PROTECTION_SERVICE", "SOCIAL_SERVICE", "TRUSTED_FACILITY", "OTHER"].map((category) => <option key={category} value={category}>{category.replace(/_/g, " ")}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-bold text-slate-700 sm:col-span-2">{copy.address}
                    <input value={edits[location.id]?.address ?? ""} onChange={(event) => setEdits((current) => ({ ...current, [location.id]: { ...current[location.id], address: event.target.value } }))} maxLength={240} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                  </label>
                  <label className="text-xs font-bold text-slate-700">{copy.phone}
                    <input value={edits[location.id]?.phone ?? ""} onChange={(event) => setEdits((current) => ({ ...current, [location.id]: { ...current[location.id], phone: event.target.value } }))} maxLength={80} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                  </label>
                  <label className="text-xs font-bold text-slate-700">{copy.hours}
                    <input value={edits[location.id]?.operatingHours ?? ""} onChange={(event) => setEdits((current) => ({ ...current, [location.id]: { ...current[location.id], operatingHours: event.target.value } }))} maxLength={160} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                  </label>
                  <label className="text-xs font-bold text-slate-700">{copy.sourceName}
                    <input value={edits[location.id]?.sourceName ?? ""} onChange={(event) => setEdits((current) => ({ ...current, [location.id]: { ...current[location.id], sourceName: event.target.value } }))} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                  </label>
                  <label className="text-xs font-bold text-slate-700">{copy.sourceUrl}
                    <input type="url" value={edits[location.id]?.sourceUrl ?? ""} onChange={(event) => setEdits((current) => ({ ...current, [location.id]: { ...current[location.id], sourceUrl: event.target.value } }))} maxLength={500} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                  </label>
                </div>
                <div className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  <p>{copy.submittedBy}: {location.submittedBy?.name ?? location.submittedBy?.email ?? (locale === "id" ? "Akun dihapus" : "Deleted account")}</p>
                  {location.verifiedBy && <p>{copy.verifiedBy}: {location.verifiedBy.name}</p>}
                  {location.lastVerifiedAt && <p>{copy.verifiedAt}: {new Date(location.lastVerifiedAt).toLocaleDateString(locale === "id" ? "id-ID" : "en-US")}</p>}
                </div>

                {(() => {
                  const safeSourceUrl = toSafeHttpUrl(
                    edits[location.id]?.sourceUrl ?? location.sourceUrl
                  );
                  const displayName = edits[location.id]?.sourceName ?? location.sourceName;
                  return safeSourceUrl ? (
                    <a
                      href={safeSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 underline"
                    >
                      {copy.source}: {displayName} <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600">
                      {copy.source}: {displayName}
                    </span>
                  );
                })()}

                <label className="block text-sm font-semibold text-slate-800">
                  {copy.note}
                  <textarea value={notes[location.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [location.id]: event.target.value }))} maxLength={500} rows={2} placeholder={copy.notePlaceholder} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm" />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={savingId === location.id} onClick={() => void updateLocation(location.id)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60">
                    <Save className="h-4 w-4" /> {copy.update}
                  </button>
                  {location.status !== "VERIFIED" && (
                    <button type="button" disabled={savingId === location.id} onClick={() => void updateLocation(location.id, "VERIFIED")} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60">
                      <BadgeCheck className="h-4 w-4" /> {copy.verify}
                    </button>
                  )}
                  {location.status !== "REJECTED" && (
                    <button type="button" disabled={savingId === location.id} onClick={() => void updateLocation(location.id, "REJECTED")} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-bold text-red-800 hover:bg-red-50 disabled:opacity-60">
                      <XCircle className="h-4 w-4" /> {copy.reject}
                    </button>
                  )}
                  {savingId === location.id && <span className="self-center text-sm text-slate-600">{locale === "id" ? "Menyimpan..." : "Saving..."}</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
