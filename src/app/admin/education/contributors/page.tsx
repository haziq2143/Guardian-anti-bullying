"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, BookOpen, XCircle } from "lucide-react";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface ExpertApplication {
  id: string;
  expertise: string;
  qualifications: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote: string;
  appliedAt: string;
  user: { name: string; email: string };
  reviewedBy: { name: string } | null;
}

export default function EducationContributorVerificationPage() {
  const { locale } = usePreferences();
  const id = locale === "id";
  const [applications, setApplications] = useState<ExpertApplication[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/education/contributors", { cache: "no-store" });
      const payload = (await response.json()) as { applications?: ExpertApplication[]; error?: string };
      if (!response.ok || !payload.applications) throw new Error(payload.error ?? "Unable to load applications.");
      setApplications(payload.applications);
      setNotes(Object.fromEntries(payload.applications.map((application) => [application.id, application.reviewNote])));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const review = async (application: ExpertApplication, decision: "APPROVED" | "REJECTED") => {
    setBusyId(application.id);
    setError("");
    try {
      const response = await fetch("/api/admin/education/contributors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: application.id, decision, reviewNote: notes[application.id] ?? "" }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Review failed.");
      await load();
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Review failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sage">
        <p className="g-eyebrow text-[10px] text-teal-800">{id ? "VERIFIKASI KONTRIBUTOR" : "CONTRIBUTOR VERIFICATION"}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">{id ? "Verifikasi ahli edukasi" : "Verify education experts"}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
          {id
            ? "Periksa kompetensi dan pengalaman sebelum menyetujui. Peran ahli berbeda dari relawan pencegahan dan tidak memberikan akses kasus atau responder."
            : "Review qualifications and experience before approval. The expert role is separate from prevention volunteer and grants no case or responder access."}
        </p>
        <Link href="/admin/education/moderation" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-teal-900 underline"><BookOpen className="h-4 w-4" />{id ? "Moderasi artikel/video" : "Review articles/videos"}</Link>
      </header>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
      {loading ? (
        <p className="g-card p-5 text-sm text-slate-600">{id ? "Memuat pengajuan..." : "Loading applications..."}</p>
      ) : applications.length === 0 ? (
        <p className="g-card p-5 text-sm text-slate-600">{id ? "Belum ada pengajuan ahli." : "No expert applications yet."}</p>
      ) : applications.map((application) => (
        <article key={application.id} className="g-card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${application.status === "APPROVED" ? "bg-emerald-100 text-emerald-900" : application.status === "REJECTED" ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"}`}>{application.status}</span>
              <h2 className="mt-2 font-display text-xl font-semibold text-slate-900">{application.user.name}</h2>
              <p className="text-sm text-slate-600">{application.user.email}</p>
            </div>
            <time className="text-xs text-slate-500">{new Date(application.appliedAt).toLocaleDateString(id ? "id-ID" : "en-US")}</time>
          </div>
          <p className="rounded-xl bg-slate-50 p-4 text-sm font-semibold text-slate-900">{application.expertise}</p>
          <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{application.qualifications}</p>
          {application.reviewedBy && <p className="text-xs text-slate-500">{id ? "Ditinjau oleh" : "Reviewed by"} {application.reviewedBy.name}</p>}
          {application.status !== "APPROVED" && (
            <>
              <label className="block text-sm font-semibold text-slate-800">
                {id ? "Catatan verifikasi" : "Review note"}
                <textarea value={notes[application.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [application.id]: event.target.value }))} maxLength={500} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5" />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busyId === application.id} onClick={() => void review(application, "APPROVED")} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-bold text-white disabled:opacity-60"><BadgeCheck className="h-4 w-4" />{id ? "Verifikasi ahli" : "Verify expert"}</button>
                <button type="button" disabled={busyId === application.id} onClick={() => void review(application, "REJECTED")} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-300 bg-white px-4 text-sm font-bold text-red-800 disabled:opacity-60"><XCircle className="h-4 w-4" />{id ? "Tolak" : "Reject"}</button>
              </div>
            </>
          )}
        </article>
      ))}
    </PageTransition>
  );
}
