"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserMinus,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";

interface ApplicationRow {
  id: string;
  userId: string;
  organization: string;
  linkedinUrl: string;
  portfolioUrl: string;
  licenseNumber: string;
  referenceName: string;
  referenceContact: string;
  hasCv: boolean;
  cvOriginalName: string | null;
  cvSizeBytes: number | null;
  cvSha256: string | null;
  background: string;
  motivation: string;
  requestedScope: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "REVOKED";
  reviewNote: string;
  appliedAt: string;
  reviewedAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    institutionScope: string;
  };
  reviewedBy: { id: string; name: string } | null;
}

interface ActiveHandlerRow {
  id: string;
  name: string;
  email: string;
  role: string;
  institutionScope: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    reportsAssigned: number;
    safetyReviews: number;
  };
}

export default function AdminCaseHandlersPage() {
  const { user, loading: authLoading } = useAuth();
  const { locale, notify } = usePreferences();
  const isId = locale === "id";

  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [activeHandlers, setActiveHandlers] = useState<ActiveHandlerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [scopeByApp, setScopeByApp] = useState<Record<string, string>>({});
  const [noteByApp, setNoteByApp] = useState<Record<string, string>>({});
  const [verifiedCheckByApp, setVerifiedCheckByApp] = useState<
    Record<string, boolean>
  >({});
  const [revokeReasonByUser, setRevokeReasonByUser] = useState<
    Record<string, string>
  >({});

  const loadQueue = useCallback(async () => {
    if (!user || user.role !== "SUPER_ADMIN") {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/case-handlers", {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        applications?: ApplicationRow[];
        activeHandlers?: ActiveHandlerRow[];
      } | null;
      if (!res.ok) {
        setError(
          data?.error ??
            (isId
              ? "Gagal memuat daftar Case Handler."
              : "Failed to load Case Handler queue.")
        );
        return;
      }
      const apps = data?.applications ?? [];
      setApplications(apps);
      setActiveHandlers(data?.activeHandlers ?? []);
      setScopeByApp((prev) => {
        const next = { ...prev };
        for (const app of apps) {
          if (next[app.id] === undefined) {
            next[app.id] = app.requestedScope || "GENERAL_COMMUNITY";
          }
        }
        return next;
      });
    } finally {
      setLoading(false);
    }
  }, [isId, user]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleReviewApplication = async (
    app: ApplicationRow,
    action: "APPROVE" | "REJECT"
  ) => {
    if (action === "APPROVE" && !verifiedCheckByApp[app.id]) {
      setError(
        isId
          ? "Centang konfirmasi pemeriksaan CV, LinkedIn, dan referensi institusi terlebih dahulu sebelum mengangkat."
          : "Please confirm you have verified the CV, LinkedIn profile, and reference before appointing."
      );
      return;
    }

    setBusyId(`${action}:${app.id}`);
    setError(null);
    try {
      const res = await fetch("/api/admin/case-handlers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          applicationId: app.id,
          ...(action === "APPROVE"
            ? {
                assignedScope: scopeByApp[app.id] || app.requestedScope,
                credentialsVerified: true,
              }
            : {}),
          reviewNote: noteByApp[app.id] ?? "",
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setError(data?.error ?? "Action failed.");
        return;
      }
      notify(
        action === "APPROVE"
          ? isId
            ? `${app.user.name} resmi diangkat sebagai Case Handler.`
            : `${app.user.name} has been appointed as a Case Handler.`
          : isId
          ? `Pengajuan ${app.user.name} ditolak.`
          : `Application for ${app.user.name} was rejected.`,
        "success"
      );
      await loadQueue();
    } finally {
      setBusyId(null);
    }
  };

  const handleRevoke = async (handler: ActiveHandlerRow) => {
    const reason = (revokeReasonByUser[handler.id] ?? "").trim();
    if (reason.length < 5) {
      setError(
        isId
          ? "Tuliskan alasan singkat (min. 5 karakter) sebelum mencabut peran Case Handler."
          : "Please enter a brief reason (min 5 chars) before revoking Case Handler role."
      );
      return;
    }
    setBusyId(`REVOKE:${handler.id}`);
    setError(null);
    try {
      const res = await fetch("/api/admin/case-handlers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REVOKE",
          userId: handler.id,
          reviewNote: reason,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setError(data?.error ?? "Failed to revoke role.");
        return;
      }
      setRevokeReasonByUser((prev) => ({ ...prev, [handler.id]: "" }));
      notify(
        isId
          ? `Peran Case Handler untuk ${handler.name} dicabut (dikembalikan ke Anggota biasa).`
          : `Case Handler role revoked for ${handler.name} (returned to Member).`,
        "success"
      );
      await loadQueue();
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading) {
    return (
      <PageSkeleton
        title={
          isId
            ? "Memuat peninjauan Case Handler..."
            : "Loading Case Handler review..."
        }
        cards={2}
      />
    );
  }

  if (!user || user.role !== "SUPER_ADMIN") {
    return (
      <div className="g-card mx-auto max-w-2xl p-8 text-center">
        <span className="g-icon-chip mx-auto">
          <Lock className="h-5 w-5" />
        </span>
        <h1 className="mt-3 font-display text-2xl font-semibold text-slate-950">
          {isId ? "Khusus Super Admin Platform" : "Platform Super Admin Only"}
        </h1>
        <p className="mt-2 text-xs text-slate-600">
          {isId
            ? "Hanya Super Admin yang berwenang memverifikasi CV/kredensial serta mengangkat atau mencabut peran Penangan Kasus (Case Handler)."
            : "Only Platform Super Admins may verify credentials and appoint or revoke Case Handler roles."}
        </p>
        <Link
          href="/admin"
          className="mt-5 inline-flex rounded-xl bg-teal-800 px-4 py-2 text-xs font-bold text-white"
        >
          {isId ? "Kembali" : "Go back"}
        </Link>
      </div>
    );
  }

  const pendingApps = applications.filter((a) => a.status === "PENDING");
  const historicalApps = applications.filter((a) => a.status !== "PENDING");

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div>
          <span className="g-eyebrow text-[10px] text-indigo-700">
            {isId
              ? "TATA KELOLA & VERIFIKASI KREDENSIAL CASE HANDLER"
              : "CASE HANDLER CREDENTIAL VETTING & GOVERNANCE"}
          </span>
          <h1 className="mt-1 font-display text-2xl font-semibold text-slate-950">
            {isId
              ? "Pengajuan & Pengangkatan Case Handler"
              : "Case Handler Applications & Appointments"}
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
            {isId
              ? "Periksa dokumen CV (PDF), profil LinkedIn, afiliasi institusi, dan referensi supervisor sebelum mengangkat anggota menjadi Penangan Kasus. Setiap unduhan CV dan keputusan tercatat di Audit Log."
              : "Verify each applicant's PDF CV, LinkedIn profile, institutional affiliation, and supervisor reference before appointing them as a Case Handler. Every CV download and decision is recorded in the Audit Log."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadQueue()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {isId ? "Muat Ulang" : "Refresh"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
        >
          {error}
        </div>
      )}

      {/* Pending Applications */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-950">
          <UserCheck className="h-5 w-5 text-indigo-700" />
          {isId ? "Antrean Pengajuan Menunggu" : "Pending Applications"} (
          {pendingApps.length})
        </h2>

        {loading ? (
          <p className="mt-3 text-xs text-slate-500">
            {isId ? "Memuat..." : "Loading..."}
          </p>
        ) : pendingApps.length === 0 ? (
          <p className="mt-3 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
            {isId
              ? "Tidak ada pengajuan Case Handler baru yang menunggu peninjauan."
              : "No pending Case Handler applications right now."}
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {pendingApps.map((app) => (
              <div
                key={app.id}
                className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold text-slate-950">
                      {app.user.name}{" "}
                      <span className="font-normal text-slate-500">
                        ({app.user.email})
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {isId ? "Diajukan:" : "Applied:"}{" "}
                      {new Date(app.appliedAt).toLocaleString(
                        isId ? "id-ID" : "en-US"
                      )}{" "}
                      &bull; {isId ? "Institusi:" : "Institution:"}{" "}
                      <strong className="text-slate-700">
                        {app.organization || "-"}
                      </strong>
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-900">
                    PENDING VERIFICATION
                  </span>
                </div>

                {/* Vetting Credentials Bar */}
                <div className="mt-3 rounded-xl border border-indigo-200 bg-white p-3.5 text-xs">
                  <p className="font-bold text-indigo-950">
                    {isId
                      ? "Berkas & Kredensial Profesional Pemohon"
                      : "Applicant Professional Credentials"}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {app.hasCv ? (
                      <a
                        href={`/api/admin/case-handlers/${app.id}/cv`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-900"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {isId ? "Unduh CV (PDF)" : "Download CV (PDF)"}
                        {app.cvSizeBytes
                          ? ` • ${Math.max(1, Math.round(app.cvSizeBytes / 1024))} KB`
                          : ""}
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs font-bold text-red-800">
                        <FileText className="h-3.5 w-3.5" />
                        {isId ? "CV Belum Ada" : "No CV Uploaded"}
                      </span>
                    )}

                    {app.linkedinUrl && (
                      <a
                        href={app.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-100"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        LinkedIn
                      </a>
                    )}

                    {app.portfolioUrl && (
                      <a
                        href={app.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {isId ? "Portofolio / Sertifikat" : "Portfolio / Cert"}
                      </a>
                    )}
                  </div>

                  <div className="mt-3 grid gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600 sm:grid-cols-3">
                    <p>
                      <Building2 className="mr-1 inline h-3 w-3 text-slate-400" />
                      <strong>{isId ? "Afiliasi:" : "Affiliation:"}</strong>{" "}
                      {app.organization || "-"}
                    </p>
                    <p>
                      <strong>{isId ? "Lisensi / SK:" : "License / ID:"}</strong>{" "}
                      <span className="font-mono">
                        {app.licenseNumber || "-"}
                      </span>
                    </p>
                    <p>
                      <strong>{isId ? "Referensi:" : "Reference:"}</strong>{" "}
                      {app.referenceName || "-"}{" "}
                      {app.referenceContact ? `(${app.referenceContact})` : ""}
                    </p>
                  </div>
                  {app.cvSha256 && (
                    <p className="mt-1.5 font-mono text-[10px] text-slate-400">
                      CV SHA-256: {app.cvSha256.slice(0, 24)}...
                    </p>
                  )}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                    <p className="font-bold text-slate-700">
                      {isId ? "Latar Belakang & Kualifikasi" : "Background"}
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-600">
                      {app.background}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                    <p className="font-bold text-slate-700">
                      {isId ? "Motivasi & Komitmen Etika" : "Motivation"}
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-600">
                      {app.motivation}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700">
                      {isId
                        ? "Tetapkan Scope Penanganan Kasus"
                        : "Assigned Case Scope"}
                    </label>
                    <input
                      type="text"
                      value={scopeByApp[app.id] ?? app.requestedScope}
                      onChange={(e) =>
                        setScopeByApp((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700">
                      {isId
                        ? "Catatan Keputusan (opsional)"
                        : "Review Note (optional)"}
                    </label>
                    <input
                      type="text"
                      value={noteByApp[app.id] ?? ""}
                      onChange={(e) =>
                        setNoteByApp((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        isId
                          ? "Contoh: CV, LinkedIn, dan referensi supervisor terverifikasi."
                          : "e.g., CV, LinkedIn, and supervisor reference verified."
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <label className="mt-3 flex items-start gap-2 rounded-xl border border-teal-200 bg-white p-3 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(verifiedCheckByApp[app.id])}
                    onChange={(e) =>
                      setVerifiedCheckByApp((prev) => ({
                        ...prev,
                        [app.id]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>
                    {isId
                      ? "Saya telah memeriksa CV (PDF), profil LinkedIn, afiliasi institusi, dan kontak referensi pemohon sebelum mengangkat sebagai Case Handler."
                      : "I confirm I have reviewed the applicant's PDF CV, LinkedIn profile, institutional affiliation, and reference before appointing them as a Case Handler."}
                  </span>
                </label>

                <div className="mt-3.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={
                      busyId === `APPROVE:${app.id}` ||
                      !verifiedCheckByApp[app.id] ||
                      !app.hasCv
                    }
                    onClick={() => handleReviewApplication(app, "APPROVE")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isId
                      ? "Setujui & Angkat Case Handler"
                      : "Approve & Appoint Case Handler"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === `REJECT:${app.id}`}
                    onClick={() => handleReviewApplication(app, "REJECT")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {isId ? "Tolak Pengajuan" : "Reject"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Case Handlers */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-950">
          <ShieldCheck className="h-5 w-5 text-teal-700" />
          {isId ? "Case Handler Aktif" : "Active Case Handlers"} (
          {activeHandlers.length})
        </h2>

        {activeHandlers.length === 0 ? (
          <p className="mt-3 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
            {isId
              ? "Belum ada akun Case Handler aktif."
              : "No active Case Handler accounts."}
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {activeHandlers.map((handler) => (
              <div
                key={handler.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-950">
                    {handler.name}{" "}
                    <span className="font-normal text-slate-500">
                      ({handler.email})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600">
                    Scope:{" "}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold">
                      {handler.institutionScope}
                    </code>{" "}
                    &bull; {isId ? "Kasus ditugaskan:" : "Assigned cases:"}{" "}
                    <strong>{handler._count.reportsAssigned}</strong> &bull;{" "}
                    {isId ? "Safety review:" : "Safety reviews:"}{" "}
                    <strong>{handler._count.safetyReviews}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={revokeReasonByUser[handler.id] ?? ""}
                    onChange={(e) =>
                      setRevokeReasonByUser((prev) => ({
                        ...prev,
                        [handler.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      isId
                        ? "Alasan pencabutan (min 5 huruf)"
                        : "Revocation reason (min 5 chars)"
                    }
                    className="w-56 rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyId === `REVOKE:${handler.id}`}
                    onClick={() => handleRevoke(handler)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-100 disabled:opacity-50"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    {isId ? "Cabut Role" : "Revoke Role"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reviewed History */}
      {historicalApps.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-slate-500" />
            {isId ? "Riwayat Peninjauan" : "Review History"} (
            {historicalApps.length})
          </h2>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {historicalApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <span className="font-bold text-slate-900">
                    {app.user.name}
                  </span>{" "}
                  <span className="text-slate-500">
                    ({app.organization || app.user.email})
                  </span>
                  {app.reviewNote && (
                    <p className="mt-0.5 text-slate-600">{app.reviewNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {app.hasCv && (
                    <a
                      href={`/api/admin/case-handlers/${app.id}/cv`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-teal-800 hover:bg-teal-50"
                    >
                      CV PDF
                    </a>
                  )}
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                    {app.status}
                  </span>
                  {app.reviewedAt && (
                    <span className="text-[11px] text-slate-500">
                      {new Date(app.reviewedAt).toLocaleDateString(
                        isId ? "id-ID" : "en-US"
                      )}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </PageTransition>
  );
}
