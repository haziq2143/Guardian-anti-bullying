"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Users, XCircle } from "lucide-react";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface VolunteerApplication {
  id: string;
  motivation: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote: string;
  appliedAt: string;
  reviewedAt: string | null;
  user: { name: string; email: string };
  reviewedBy: { name: string } | null;
}

export default function VolunteerReviewPage() {
  const { locale } = usePreferences();
  const [applications, setApplications] = useState<VolunteerApplication[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const id = locale === "id";
  const copy = id
    ? {
        title: "Tinjau aplikasi relawan pencegahan",
        subtitle: "Persetujuan memberikan kapabilitas partisipasi pencegahan saja—bukan akses dispatch, lokasi korban, atau kasus.",
        loading: "Memuat aplikasi...",
        empty: "Belum ada aplikasi relawan.",
        note: "Catatan tinjauan",
        placeholder: "Catatan untuk pemohon (opsional)",
        approve: "Setujui relawan",
        reject: "Tolak",
        pending: "Menunggu tinjauan",
        approved: "Disetujui",
        rejected: "Ditolak",
        applied: "Diajukan",
        error: "Tidak dapat memuat atau menyimpan perubahan.",
      }
    : {
        title: "Review prevention volunteer applications",
        subtitle: "Approval grants prevention participation only—not dispatch, victim location, or case access.",
        loading: "Loading applications...",
        empty: "There are no volunteer applications yet.",
        note: "Review note",
        placeholder: "Optional note for the applicant",
        approve: "Approve volunteer",
        reject: "Reject",
        pending: "Awaiting review",
        approved: "Approved",
        rejected: "Rejected",
        applied: "Applied",
        error: "Could not load or save changes.",
      };

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/volunteers", { cache: "no-store" });
      if (!response.ok) throw new Error(copy.error);
      const payload = (await response.json()) as { applications: VolunteerApplication[] };
      setApplications(payload.applications);
      setNotes(Object.fromEntries(payload.applications.map((application) => [application.id, application.reviewNote])));
    } catch {
      setError(copy.error);
    } finally {
      setLoading(false);
    }
  }, [copy.error]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const review = async (application: VolunteerApplication, decision: "APPROVED" | "REJECTED") => {
    setSavingId(application.id);
    setError("");
    try {
      const response = await fetch("/api/admin/volunteers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: application.id, decision, reviewNote: notes[application.id] ?? "" }),
      });
      if (!response.ok) throw new Error(copy.error);
      await loadApplications();
    } catch {
      setError(copy.error);
    } finally {
      setSavingId(null);
    }
  };

  const statusLabel = (status: VolunteerApplication["status"]) =>
    status === "APPROVED" ? copy.approved : status === "REJECTED" ? copy.rejected : copy.pending;

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sage">
        <div className="flex items-center gap-2 text-emerald-900"><Users className="h-5 w-5" /><span className="g-eyebrow text-xs">{id ? "ADMINISTRASI" : "ADMINISTRATION"}</span></div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">{copy.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">{copy.subtitle}</p>
      </header>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
      {loading ? <p className="g-card p-5 text-sm text-slate-700">{copy.loading}</p> : applications.length === 0 ? (
        <p className="g-card p-5 text-sm text-slate-700">{copy.empty}</p>
      ) : (
        <div className="space-y-4">
          {applications.map((application) => (
            <article key={application.id} className="g-card space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-800">{statusLabel(application.status)}</span>
                  <h2 className="mt-2 font-display text-xl font-semibold text-slate-900">{application.user.name}</h2>
                  <p className="text-sm text-slate-600">{application.user.email}</p>
                </div>
                <span className="text-xs text-slate-500">{copy.applied}: {new Date(application.appliedAt).toLocaleDateString(id ? "id-ID" : "en-US")}</span>
              </div>
              <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-800">{application.motivation}</p>
              {application.reviewedBy && <p className="text-xs text-slate-500">{id ? "Ditinjau oleh" : "Reviewed by"} {application.reviewedBy.name}</p>}
              <label className="block text-sm font-semibold text-slate-800">
                {copy.note}
                <textarea value={notes[application.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [application.id]: event.target.value }))} maxLength={500} rows={2} placeholder={copy.placeholder} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm" />
              </label>
              {application.status !== "APPROVED" && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={savingId === application.id} onClick={() => void review(application, "APPROVED")} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60"><BadgeCheck className="h-4 w-4" />{copy.approve}</button>
                  {application.status !== "REJECTED" && <button type="button" disabled={savingId === application.id} onClick={() => void review(application, "REJECTED")} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-bold text-red-800 hover:bg-red-50 disabled:opacity-60"><XCircle className="h-4 w-4" />{copy.reject}</button>}
                  {savingId === application.id && <span className="self-center text-sm text-slate-600">{id ? "Menyimpan..." : "Saving..."}</span>}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
