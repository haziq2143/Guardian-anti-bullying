"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Building2,
  FileWarning,
  HeartHandshake,
  Lock,
  MapPin,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import {
  AnimatedNumber,
  PageTransition,
} from "@/components/MotionPrimitives";
import type { UserRole, VerificationStatus } from "@/lib/constants";

interface ResponderApplicant {
  id: string;
  userId: string;
  verificationStatus: VerificationStatus;
  isAvailable: boolean;
  radiusKm: number;
  skillsNote: string;
  rejectionReason: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    institutionScope: string;
  };
  verifiedBy: { name: string } | null;
}

interface AuditEntry {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string;
  outcome: string;
  metadataJson: string;
  createdAt: string;
  actor: { name: string; email: string; role: string } | null;
}

interface AbuseEntry {
  id: string;
  targetType: string;
  reason: string;
  status: string;
  createdAt: string;
  reportedBy: { name: string; role: string };
  sosSession: { id: string; alertType: string; status: string };
}

export default function AdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { t, locale, notify } = usePreferences();
  const isId = locale === "id";

  const [responders, setResponders] = useState<ResponderApplicant[]>([]);
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [abuseReports, setAbuseReports] = useState<AbuseEntry[]>([]);
  const [busyAbuseId, setBusyAbuseId] = useState<string | null>(null);
  const [denied, setDenied] = useState<string | null>(null);
  const [outcomeFilter, setOutcomeFilter] = useState<string>("ALL");
  const [auditPage, setAuditPage] = useState(1);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== "SUPER_ADMIN") return;
    const [respRes, auditRes] = await Promise.all([
      fetch("/api/admin/responders", { cache: "no-store" }),
      fetch("/api/admin/audit", { cache: "no-store" }),
    ]);

    if (respRes.status === 403) {
      const err = (await respRes.json()) as { error: string };
      setDenied(err.error);
      return;
    }

    if (respRes.ok) {
      const rData = (await respRes.json()) as {
        responders: ResponderApplicant[];
      };
      setDenied(null);
      setResponders(rData.responders);
    }

    if (auditRes.ok) {
      const aData = (await auditRes.json()) as {
        logs: AuditEntry[];
        abuseReports: AbuseEntry[];
      };
      setLogs(aData.logs);
      setAbuseReports(aData.abuseReports);
    }
  }, [user]);

  const handleReviewAbuse = async (abuseId: string, nextStatus: "OPEN" | "REVIEWED") => {
    setBusyAbuseId(abuseId);
    try {
      const res = await fetch(`/api/admin/abuse/${abuseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(
          err.error ??
            (isId
              ? "Gagal memperbarui laporan penyalahgunaan."
              : "Failed to update abuse report."),
          "error"
        );
        return;
      }
      notify(
        nextStatus === "REVIEWED"
          ? isId
            ? "Laporan penyalahgunaan SOS ditandai sudah ditinjau."
            : "SOS abuse report marked as reviewed."
          : isId
            ? "Laporan penyalahgunaan SOS dibuka kembali."
            : "SOS abuse report reopened.",
        "success"
      );
      await loadAdminData();
    } catch {
      notify(t.common.networkError, "error");
    } finally {
      setBusyAbuseId(null);
    }
  };

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (!authLoading && user?.role === "COMMUNITY_LEADER") {
      router.replace("/admin/community");
    }
  }, [authLoading, router, user]);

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
            {t.admin.protectedTitle}
          </h1>
          <p className="mt-1.5 text-xs text-slate-600">
            {t.admin.protectedDesc}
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

  if (user.role !== "SUPER_ADMIN") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="g-card space-y-4 p-6 text-center">
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            {isId ? "Ruang kerja admin terpisah" : "Admin workspaces are separate"}
          </h1>
          <p className="text-sm leading-6 text-slate-600">
            {isId
              ? "Ketua Komunitas diarahkan ke dashboard komunitas. Pengelolaan platform hanya tersedia untuk Super Admin."
              : "Community Leaders use their community dashboard. Platform-wide management is reserved for Super Admins."}
          </p>
          <Link
            href="/admin/community"
            className="inline-flex min-h-11 items-center rounded-xl bg-teal-800 px-4 text-sm font-bold text-white"
          >
            {isId ? "Buka dashboard komunitas" : "Open community dashboard"}
          </Link>
        </div>
      </div>
    );
  }

  const managementItems = [
    {
      href: "/admin/responders",
      title: isId ? "Verifikasi responder" : "Verify responders",
      description: isId
        ? "Tinjau dan kelola akses responder di ruang kerja terpisah."
        : "Review and manage responder access in its own workspace.",
      icon: UserCheck,
    },
    {
      href: "/admin/cases",
      title: isId ? "Kasus & tindak lanjut" : "Cases & follow-up",
      description: isId
        ? "Tinjau dan tangani laporan sesuai cakupan akses."
        : "Review and handle reports within your access scope.",
      icon: FileWarning,
    },
    {
      href: "/admin/safe-zones",
      title: isId ? "Fasilitas bantuan" : "Support facilities",
      description: isId
        ? "Verifikasi usulan layanan sebelum ditampilkan sebagai terverifikasi."
        : "Verify service suggestions before they appear as trusted.",
      icon: MapPin,
    },
    {
      href: "/admin/volunteers",
      title: isId ? "Relawan pencegahan" : "Prevention volunteers",
      description: isId
        ? "Tinjau pengajuan relawan berdasarkan cakupan institusi."
        : "Review prevention volunteer applications by institution scope.",
      icon: Users,
    },
    {
      href: "/admin/communities",
      title: isId ? "Semua komunitas" : "All communities",
      description: isId
        ? "Pantau seluruh komunitas, kegiatan, anggota, serta beri peringatan atau tangguhkan."
        : "Inspect every community, its activities and members, and issue warnings or suspensions.",
      icon: Building2,
    },
    {
      href: "/admin/community/proposals",
      title: isId ? "Proposal komunitas" : "Community proposals",
      description: isId
        ? "Tinjau dukungan, setujui komunitas, dan putuskan pengangkatan ketua secara terpisah."
        : "Review endorsements, approve communities, and decide leader appointments separately.",
      icon: Users,
    },
    {
      href: "/admin/education/contributors",
      title: isId ? "Verifikasi ahli edukasi" : "Verify education experts",
      description: isId
        ? "Periksa kualifikasi sebelum memberi status ahli terverifikasi."
        : "Review qualifications before approving verified expert status.",
      icon: BookOpen,
    },
    {
      href: "/admin/education/moderation",
      title: isId ? "Moderasi materi edukasi" : "Review education materials",
      description: isId
        ? "Tinjau artikel dan video yang dikirim komunitas."
        : "Review articles and videos submitted by the community.",
      icon: HeartHandshake,
    },
  ];

  const pendingCount = responders.filter(
    (r) => r.verificationStatus === "PENDING"
  ).length;
  const verifiedCount = responders.filter(
    (r) => r.verificationStatus === "VERIFIED"
  ).length;
  const openAbuseCount = abuseReports.filter((a) => a.status === "OPEN").length;
  const filteredLogs =
    outcomeFilter === "ALL"
      ? logs
      : logs.filter((l) => l.outcome === outcomeFilter);
  const auditPageSize = 10;
  const auditPageCount = Math.max(
    1,
    Math.ceil(filteredLogs.length / auditPageSize)
  );
  const currentAuditPage = Math.min(auditPage, auditPageCount);
  const visibleLogs = filteredLogs.slice(
    (currentAuditPage - 1) * auditPageSize,
    currentAuditPage * auditPageSize
  );

  return (
    <PageTransition className="mx-auto max-w-[1600px] space-y-6">
      <header className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-[#f2f5ff] to-[#e5ebff] p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="g-eyebrow text-[9px] text-indigo-700">
              {isId ? "DASHBOARD SUPER ADMIN" : "SUPER ADMIN DASHBOARD"}
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-slate-950 sm:text-4xl">
              {isId ? "Selamat datang, Super Admin" : "Good morning, Super Admin"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {isId
                ? "Pantau antrean keselamatan dan kelola layanan GUARDIAN dari satu tempat."
                : "Monitor safety queues and manage GUARDIAN services from one workspace."}
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/80 px-4 py-3 text-right shadow-sm">
            <p className="text-xs font-bold text-slate-900">{user.name}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
              {t.enums.roles[user.role]}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 2xl:grid-cols-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {t.admin.kpiPending}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold text-amber-800">
              <AnimatedNumber value={pendingCount} />
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {t.admin.kpiVerified}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold text-emerald-800">
              <AnimatedNumber value={verifiedCount} />
            </p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {t.admin.kpiAbuse}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold text-red-700">
              <AnimatedNumber value={openAbuseCount} />
            </p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {t.admin.kpiAudit}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold text-slate-900">
              <AnimatedNumber value={logs.length} />
            </p>
          </div>
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-6">
      <section aria-labelledby="platform-management-heading" className="space-y-3">
        <div>
          <h2 id="platform-management-heading" className="font-display text-xl font-semibold text-slate-900">
            {isId ? "Kelola platform" : "Manage the platform"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isId
              ? "Pilih ruang kerja untuk mengelola platform. Dashboard menampilkan ringkasan dan aktivitas terbaru."
              : "Choose a workspace to manage the platform. This dashboard keeps key summaries and recent activity in view."}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {managementItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="g-card group flex min-h-32 items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:border-indigo-300"
              >
                <span className="g-icon-chip shrink-0">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold text-slate-900">{item.title}</span>
                  <span className="mt-1 block text-sm leading-5 text-slate-600">{item.description}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SOS Abuse Reports */}
        <section id="sos-abuse" className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-red-900">
              <ShieldAlert className="h-4 w-4" />
              {t.admin.abuseTitle} ({abuseReports.length})
            </h2>
            {abuseReports.length > 0 && (
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-red-800">
                {openAbuseCount} {isId ? "terbuka" : "open"}
              </span>
            )}
          </div>
          {abuseReports.length === 0 ? (
            <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              {isId ? "Tidak ada laporan penyalahgunaan SOS yang perlu ditinjau." : "There are no SOS safety reports to review."}
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {abuseReports.map((ab) => {
                const isReviewed = ab.status === "REVIEWED";
                return (
                  <div
                    key={ab.id}
                    className={`rounded-2xl border p-3.5 text-xs ${
                      isReviewed
                        ? "border-slate-200 bg-slate-50/70"
                        : "border-red-100 bg-red-50/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isReviewed
                                ? "bg-emerald-100 text-emerald-900"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {isReviewed
                              ? isId
                                ? "Ditinjau"
                                : "Reviewed"
                              : isId
                                ? "Terbuka"
                                : "Open"}
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-slate-500">
                            {ab.sosSession.alertType} ·{" "}
                            {new Date(ab.createdAt).toLocaleString(
                              isId ? "id-ID" : "en-US"
                            )}
                          </span>
                        </div>
                        <p className="mt-1.5 font-bold text-slate-900">
                          {t.admin.targetPrefix} {ab.targetType} &bull;{" "}
                          {t.admin.reporterPrefix} {ab.reportedBy.name} (
                          {t.enums.roles[ab.reportedBy.role as UserRole] ??
                            ab.reportedBy.role}
                          )
                        </p>
                        <p className="mt-1 text-slate-700">{ab.reason}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busyAbuseId === ab.id}
                        onClick={() =>
                          void handleReviewAbuse(
                            ab.id,
                            isReviewed ? "OPEN" : "REVIEWED"
                          )
                        }
                        className={`shrink-0 rounded-xl px-3 py-2 text-[11px] font-bold transition disabled:opacity-60 ${
                          isReviewed
                            ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                            : "bg-teal-800 text-white hover:bg-teal-900"
                        }`}
                      >
                        {isReviewed
                          ? isId
                            ? "Buka kembali"
                            : "Reopen"
                          : isId
                            ? "Tandai ditinjau"
                            : "Mark reviewed"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

      {/* Audit Logs */}
      <section id="audit-log" className="g-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            {t.admin.auditTitle} ({filteredLogs.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {["ALL", "SUCCESS", "DENIED", "RATE_LIMITED"].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setOutcomeFilter(f);
                  setAuditPage(1);
                }}
                aria-pressed={outcomeFilter === f}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  outcomeFilter === f
                    ? "bg-teal-800 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.enums.auditOutcomes[f] ?? f}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          {filteredLogs.length === 0 ? (
            <div className="g-empty">
              <span className="g-icon-chip mx-auto">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-slate-500">
                {t.admin.auditEmpty}
              </p>
            </div>
          ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="py-2 pr-3">{t.admin.thTime}</th>
                <th className="py-2 pr-3">{t.admin.thActor}</th>
                <th className="py-2 pr-3">{t.admin.thAction}</th>
                <th className="py-2 pr-3">{t.admin.thResource}</th>
                <th className="py-2 pr-3">{t.admin.thOutcome}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleLogs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap py-2.5 pr-3 text-[11px] text-slate-500">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">
                    {l.actor
                      ? `${l.actor.name} (${
                          t.enums.roles[l.actor.role as UserRole] ??
                          l.actor.role
                        })`
                      : t.admin.systemActor}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-900">
                    {l.action}
                  </td>
                  <td className="py-2.5 pr-3 text-[11px] text-slate-600">
                    {l.resourceType}:{l.resourceId.slice(0, 10)}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        l.outcome === "SUCCESS"
                          ? "bg-teal-100 text-teal-900"
                          : l.outcome === "DENIED"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {t.enums.auditOutcomes[l.outcome] ?? l.outcome}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
        {filteredLogs.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              {isId ? "Menampilkan" : "Showing"}{" "}
              {(currentAuditPage - 1) * auditPageSize + 1}-
              {Math.min(currentAuditPage * auditPageSize, filteredLogs.length)}{" "}
              {isId ? "dari" : "of"} {filteredLogs.length}
            </p>
            <nav
              aria-label={isId ? "Halaman log audit" : "Audit log pages"}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                disabled={currentAuditPage === 1}
                onClick={() =>
                  setAuditPage((page) => Math.max(1, page - 1))
                }
                className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isId ? "Sebelumnya" : "Previous"}
              </button>
              <span className="text-xs font-semibold text-slate-600">
                {currentAuditPage} / {auditPageCount}
              </span>
              <button
                type="button"
                disabled={currentAuditPage === auditPageCount}
                onClick={() =>
                  setAuditPage((page) =>
                    Math.min(auditPageCount, page + 1)
                  )
                }
                className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isId ? "Berikutnya" : "Next"}
              </button>
            </nav>
          </div>
        )}
      </section>
        </div>

        <aside className="space-y-4">
          <section className="g-card space-y-3 p-4">
            <div>
              <p className="g-eyebrow text-[9px] text-indigo-700">
                {isId ? "TINDAKAN" : "ACTIONS"}
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                {isId ? "Perlu ditinjau" : "Needs review"}
              </h2>
            </div>
            <Link
              href="/admin/responders"
              className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-3 transition hover:bg-amber-100"
            >
              <span>
                <span className="block text-xs font-bold text-slate-900">
                  {isId ? "Aplikasi responder" : "Responder applications"}
                </span>
                <span className="mt-1 block text-[10px] text-slate-600">
                  {isId ? "Menunggu verifikasi" : "Awaiting verification"}
                </span>
              </span>
              <span className="rounded-lg bg-white px-2.5 py-1 font-display text-lg font-bold text-amber-800">
                {pendingCount}
              </span>
            </Link>
            <Link
              href="#sos-abuse"
              className="flex items-center justify-between gap-3 rounded-xl bg-red-50 p-3 transition hover:bg-red-100"
            >
              <span>
                <span className="block text-xs font-bold text-slate-900">
                  {isId ? "Tinjauan SOS" : "SOS safety review"}
                </span>
                <span className="mt-1 block text-[10px] text-slate-600">
                  {isId ? "Laporan penyalahgunaan" : "Abuse reports"}
                </span>
              </span>
              <span className="rounded-lg bg-white px-2.5 py-1 font-display text-lg font-bold text-red-800">
                {openAbuseCount}
              </span>
            </Link>
            <Link
              href="/admin/safe-zones"
              className="flex min-h-10 items-center justify-between rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {isId ? "Usulan fasilitas bantuan" : "Support facility suggestions"}
              <span aria-hidden="true">→</span>
            </Link>
          </section>

          <section className="g-card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="g-eyebrow text-[9px] text-slate-500">
                  {isId ? "JEJAK TERBARU" : "LATEST ACTIVITY"}
                </p>
                <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                  {isId ? "Aktivitas admin" : "Admin activity"}
                </h2>
              </div>
              <Link href="#audit-log" className="text-[10px] font-bold text-indigo-700 hover:underline">
                {isId ? "Semua" : "View all"}
              </Link>
            </div>
            {logs.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                {t.admin.auditEmpty}
              </p>
            ) : (
              <ul className="space-y-3">
                {logs.slice(0, 5).map((log) => (
                  <li key={log.id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                    <p className="break-all font-mono text-[10px] font-bold text-slate-800">
                      {log.action}
                    </p>
                    <p className="mt-1 truncate text-[10px] text-slate-500">
                      {log.actor?.name ?? t.admin.systemActor} ·{" "}
                      {new Date(log.createdAt).toLocaleString(isId ? "id-ID" : "en-US")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-indigo-100 bg-indigo-50/80 p-4">
            <p className="text-xs font-bold text-indigo-950">
              {isId ? "Operasi yang aman" : "Safety-first operations"}
            </p>
            <p className="mt-1.5 text-xs leading-5 text-indigo-900/80">
              {isId
                ? "Akses identitas, bukti, dan lokasi dibatasi sesuai peran dan setiap keputusan penting tercatat di audit."
                : "Identity, evidence, and location access stays role-scoped; important decisions are recorded in the audit log."}
            </p>
          </section>
        </aside>
      </div>
    </PageTransition>
  );
}
