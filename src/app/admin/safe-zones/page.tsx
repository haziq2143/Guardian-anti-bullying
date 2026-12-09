"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, ExternalLink, MapPin, Save, XCircle } from "lucide-react";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

type ReviewStatus = "PENDING" | "VERIFIED" | "REJECTED";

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
}

export default function SafeZoneReviewPage() {
  const { locale } = usePreferences();
  const [locations, setLocations] = useState<FacilitySuggestion[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [edits, setEdits] = useState<Record<string, Partial<FacilitySuggestion>>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const copy = locale === "id"
    ? {
        title: "Tinjau usulan fasilitas",
        subtitle: "Periksa sumber sebelum menyetujui. Hanya fasilitas yang disetujui yang ditampilkan sebagai terverifikasi kepada publik.",
        back: "Kembali ke Zona Aman",
        loading: "Memuat usulan...",
        empty: "Belum ada usulan fasilitas.",
        retry: "Coba lagi",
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
      }
    : {
        title: "Review facility suggestions",
        subtitle: "Check the source before approving. Only approved facilities are shown publicly as verified.",
        back: "Back to Safe Zone",
        loading: "Loading suggestions...",
        empty: "There are no facility suggestions yet.",
        retry: "Try again",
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
    } catch {
      setError(copy.requestFailed);
    } finally {
      setLoading(false);
    }
  }, [copy.requestFailed]);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  const updateLocation = async (id: string, decision?: "VERIFIED" | "REJECTED") => {
    setSavingId(id);
    setError("");
    try {
      const response = await fetch(`/api/admin/safe-zones/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...edits[id], decision, reviewNote: notes[id] ?? "" }),
      });
      if (!response.ok) throw new Error(copy.requestFailed);
      await loadLocations();
    } catch {
      setError(copy.requestFailed);
    } finally {
      setSavingId(null);
    }
  };

  const statusLabel = (status: ReviewStatus) =>
    status === "VERIFIED" ? copy.verified : status === "REJECTED" ? copy.rejected : copy.pending;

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
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
      {loading ? (
        <p className="g-card p-5 text-sm text-slate-700">{copy.loading}</p>
      ) : locations.length === 0 ? (
        <p className="g-card p-5 text-sm text-slate-700">{copy.empty}</p>
      ) : (
        <div className="space-y-4">
          {locations.map((location) => (
            <article key={location.id} className="g-card space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                    location.status === "VERIFIED" ? "bg-emerald-100 text-emerald-900" :
                    location.status === "REJECTED" ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"
                  }`}>{statusLabel(location.status)}</span>
                  <h2 className="mt-2 font-display text-xl font-semibold text-slate-900">{location.name}</h2>
                </div>
                <span className="text-xs text-slate-500">{copy.submitted}: {new Date(location.createdAt).toLocaleDateString(locale === "id" ? "id-ID" : "en-US")}</span>
              </div>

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

              <a href={edits[location.id]?.sourceUrl ?? location.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 underline">
                {copy.source}: {edits[location.id]?.sourceName ?? location.sourceName} <ExternalLink className="h-3.5 w-3.5" />
              </a>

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
          ))}
        </div>
      )}
    </PageTransition>
  );
}
