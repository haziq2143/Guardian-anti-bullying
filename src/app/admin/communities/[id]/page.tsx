"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock3,
  History,
  MapPin,
  UserMinus,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface CommunityDetail {
  id: string;
  name: string;
  slug: string;
  area: string;
  proposal: string;
  scope: string;
  status: "ACTIVE" | "SUSPENDED";
  warningCount: number;
  warningNote: string;
  warnedAt: string | null;
  suspensionReason: string;
  suspendedAt: string | null;
  createdAt: string;
  updatedAt: string;
  leader: { id: string; name: string; email: string; role: string } | null;
  memberCount: number;
  activityCount: number;
}

interface CommunityMember {
  id: string;
  memberRole: "LEADER" | "MEMBER";
  joinedAt: string;
  user: { id: string; name: string; email: string; role: string };
}

interface CommunityActivity {
  id: string;
  title: string;
  description: string;
  format: "ONLINE" | "IN_PERSON" | "HYBRID";
  location: string;
  startsAt: string;
  endsAt: string;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";
  registeredCount: number;
  verifiedCount: number;
}

interface ModerationEntry {
  id: string;
  action: string;
  outcome: string;
  metadataJson: string;
  createdAt: string;
  actor: { id: string; name: string; email: string; role: string } | null;
}

export default function AdminCommunityDetailPage() {
  const params = useParams<{ id: string }>();
  const communityId = params?.id;
  const { user, loading: authLoading } = useAuth();
  const { locale, notify } = usePreferences();
  const isId = locale === "id";

  const [community, setCommunity] = useState<CommunityDetail | null>(null);
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [activities, setActivities] = useState<CommunityActivity[]>([]);
  const [history, setHistory] = useState<ModerationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [warnNote, setWarnNote] = useState("");
  const [suspendReason, setSuspendReason] = useState("");
  const [removeLeaderReason, setRemoveLeaderReason] = useState("");

  const loadDetail = useCallback(async () => {
    if (!user || user.role !== "SUPER_ADMIN" || !communityId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/communities/${communityId}`, {
        cache: "no-store",
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        community?: CommunityDetail;
        members?: CommunityMember[];
        activities?: CommunityActivity[];
        moderationHistory?: ModerationEntry[];
      } | null;
      if (!res.ok || !payload?.community) {
        throw new Error(
          payload?.error ??
            (isId
              ? "Detail komunitas tidak dapat dimuat."
              : "Community details could not be loaded.")
        );
      }
      setCommunity(payload.community);
      setMembers(payload.members ?? []);
      setActivities(payload.activities ?? []);
      setHistory(payload.moderationHistory ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isId
            ? "Detail komunitas tidak dapat dimuat."
            : "Community details could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, [communityId, isId, user]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const runGovernanceAction = async (
    body: Record<string, unknown>,
    successMsg: string,
    onSuccess?: () => void
  ) => {
    if (!communityId) return;
    setBusyAction(String(body.action));
    setError("");
    try {
      const res = await fetch(`/api/admin/communities/${communityId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        community?: CommunityDetail;
        members?: CommunityMember[];
        activities?: CommunityActivity[];
        moderationHistory?: ModerationEntry[];
      } | null;
      if (!res.ok || !payload?.community) {
        const msg =
          payload?.error ??
          (isId ? "Tindakan gagal diproses." : "Action could not be completed.");
        setError(msg);
        notify(msg, "error");
        return;
      }
      setCommunity(payload.community);
      setMembers(payload.members ?? []);
      setActivities(payload.activities ?? []);
      setHistory(payload.moderationHistory ?? []);
      onSuccess?.();
      notify(successMsg, "success");
    } catch {
      const msg = isId
        ? "Kesalahan jaringan saat memproses tindakan."
        : "Network error while processing action.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setBusyAction(null);
    }
  };

  if (authLoading || loading) {
    return (
      <PageSkeleton
        title={isId ? "Memuat detail komunitas..." : "Loading community details..."}
        cards={3}
      />
    );
  }

  if (!user || user.role !== "SUPER_ADMIN") {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
          {isId ? "Akses khusus Super Admin." : "Super Admin access required."}
        </div>
      </div>
    );
  }

  if (!community) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 py-12">
        <Link
          href="/admin/communities"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {isId ? "Kembali ke semua komunitas" : "Back to all communities"}
        </Link>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
          {error || (isId ? "Komunitas tidak ditemukan." : "Community not found.")}
        </div>
      </div>
    );
  }

  const isSuspended = community.status === "SUSPENDED";
  const hasWarning = Boolean(community.warningNote);

  return (
    <PageTransition className="mx-auto max-w-[1500px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/communities"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {isId ? "Kembali ke semua komunitas" : "Back to all communities"}
        </Link>
        <span className="font-mono text-[11px] text-slate-500">
          slug: {community.slug}
        </span>
      </div>

      <header className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-[#f2f5ff] to-[#e5ebff] p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${
                  isSuspended
                    ? "bg-red-100 text-red-800"
                    : "bg-emerald-100 text-emerald-900"
                }`}
              >
                {isSuspended ? (
                  <>
                    <Ban className="h-3.5 w-3.5" />
                    {isId ? "Ditangguhkan" : "Suspended"}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isId ? "Aktif" : "Active"}
                  </>
                )}
              </span>
              {hasWarning && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {isId
                    ? `Peringatan aktif (${community.warningCount}x)`
                    : `Active warning (${community.warningCount}x)`}
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-3xl font-semibold text-slate-950 sm:text-4xl">
              {community.name}
            </h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
              <MapPin className="h-4 w-4 text-indigo-700" />
              {community.area} ·{" "}
              {isId ? "Dibuat" : "Created"}{" "}
              {new Date(community.createdAt).toLocaleDateString(
                isId ? "id-ID" : "en-US",
                { dateStyle: "medium" }
              )}
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
              {community.proposal}
            </p>
          </div>

          <div className="rounded-xl border border-white bg-white/85 p-4 text-xs shadow-sm sm:min-w-[240px]">
            <p className="g-eyebrow text-[9px] text-slate-500">
              {isId ? "KETUA KOMUNITAS" : "COMMUNITY LEADER"}
            </p>
            {community.leader ? (
              <div className="mt-1.5">
                <p className="text-sm font-bold text-slate-900">
                  {community.leader.name}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                  {community.leader.email}
                </p>
              </div>
            ) : (
              <p className="mt-1.5 font-semibold text-amber-800">
                {isId ? "Belum ada ketua ditunjuk" : "No leader currently appointed"}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white bg-white/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">
              {isId ? "Total anggota" : "Total members"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-indigo-800">
              {community.memberCount}
            </p>
          </div>
          <div className="rounded-xl border border-white bg-white/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">
              {isId ? "Total kegiatan" : "Total activities"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-teal-800">
              {community.activityCount}
            </p>
          </div>
          <div className="rounded-xl border border-white bg-white/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">
              {isId ? "Total peringatan" : "Total warnings"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-amber-800">
              {community.warningCount}
            </p>
          </div>
          <div className="rounded-xl border border-white bg-white/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">
              {isId ? "Status operasional" : "Operational status"}
            </p>
            <p
              className={`mt-1 font-display text-xl font-semibold ${
                isSuspended ? "text-red-700" : "text-emerald-800"
              }`}
            >
              {isSuspended
                ? isId
                  ? "Ditangguhkan"
                  : "Suspended"
                : isId
                  ? "Aktif"
                  : "Active"}
            </p>
          </div>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {error}
        </div>
      )}

      {isSuspended && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-950">
          <p className="flex items-center gap-2 font-bold">
            <Ban className="h-4 w-4 text-red-700" />
            {isId
              ? "Komunitas sedang diberhentikan sementara (ditangguhkan)"
              : "This community is currently suspended"}
          </p>
          {community.suspensionReason && (
            <p className="mt-1.5 text-xs leading-relaxed">
              {community.suspensionReason}
            </p>
          )}
          {community.suspendedAt && (
            <p className="mt-1 text-[11px] text-red-800/80">
              {isId ? "Ditangguhkan pada:" : "Suspended on:"}{" "}
              {new Date(community.suspendedAt).toLocaleString(
                isId ? "id-ID" : "en-US"
              )}
            </p>
          )}
        </div>
      )}

      {hasWarning && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <div>
            <p className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              {isId ? "Peringatan aktif untuk komunitas ini" : "Active warning on this community"}
            </p>
            <p className="mt-1 text-xs leading-relaxed">{community.warningNote}</p>
            {community.warnedAt && (
              <p className="mt-1 text-[11px] text-amber-900/75">
                {new Date(community.warnedAt).toLocaleString(isId ? "id-ID" : "en-US")}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              void runGovernanceAction(
                { action: "CLEAR_WARNING" },
                isId
                  ? "Peringatan aktif berhasil dicabut."
                  : "Active warning cleared."
              )
            }
            className="rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 disabled:opacity-60"
          >
            {isId ? "Cabut peringatan aktif" : "Clear active warning"}
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]">
        <div className="space-y-6">
          {/* Community Activities */}
          <section className="g-card space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-teal-700" />
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  {isId ? "Kegiatan komunitas" : "Community activities"} ({activities.length})
                </h2>
              </div>
            </div>
            {activities.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                {isId
                  ? "Komunitas ini belum memiliki kegiatan."
                  : "This community has no activities yet."}
              </p>
            ) : (
              <div className="space-y-3">
                {activities.map((act) => (
                  <article
                    key={act.id}
                    className="rounded-xl border border-slate-200 bg-[#fffdf9] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-teal-900">
                            {act.format}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              act.status === "PUBLISHED"
                                ? "bg-emerald-100 text-emerald-900"
                                : act.status === "CANCELLED"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {act.status}
                          </span>
                        </div>
                        <h3 className="mt-2 text-sm font-bold text-slate-950">
                          {act.title}
                        </h3>
                      </div>
                      <div className="text-right text-[11px] font-semibold text-slate-600">
                        <p>
                          {act.registeredCount}{" "}
                          {isId ? "terdaftar" : "registered"}
                        </p>
                        <p className="text-emerald-800">
                          {act.verifiedCount}{" "}
                          {isId ? "hadir terverifikasi" : "verified attendance"}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {act.description}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5" />
                        {new Date(act.startsAt).toLocaleString(
                          isId ? "id-ID" : "en-US",
                          { dateStyle: "medium", timeStyle: "short" }
                        )}
                      </span>
                      {act.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {act.location}
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Community Members */}
          <section className="g-card space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-indigo-700" />
              <h2 className="font-display text-xl font-semibold text-slate-900">
                {isId ? "Anggota komunitas" : "Community members"} ({members.length})
              </h2>
            </div>
            {members.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                {isId ? "Belum ada anggota terdaftar." : "No registered members yet."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] uppercase text-slate-500">
                      <th className="py-2 pr-3">{isId ? "Nama" : "Name"}</th>
                      <th className="py-2 pr-3">Email</th>
                      <th className="py-2 pr-3">{isId ? "Peran" : "Role"}</th>
                      <th className="py-2">{isId ? "Bergabung" : "Joined"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {members.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">
                          {m.user.name}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-600">
                          {m.user.email}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              m.memberRole === "LEADER"
                                ? "bg-indigo-100 text-indigo-900"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {m.memberRole === "LEADER"
                              ? isId
                                ? "Ketua"
                                : "Leader"
                              : isId
                                ? "Anggota"
                                : "Member"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-2.5 text-[11px] text-slate-500">
                          {new Date(m.joinedAt).toLocaleDateString(
                            isId ? "id-ID" : "en-US"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Super Admin Governance Controls + Audit Timeline */}
        <aside className="space-y-5">
          {/* Warn Community */}
          <section className="g-card space-y-3 p-5">
            <div className="flex items-center gap-2 text-amber-900">
              <AlertTriangle className="h-4 w-4" />
              <h2 className="font-display text-lg font-semibold">
                {isId ? "Beri peringatan komunitas" : "Issue community warning"}
              </h2>
            </div>
            <p className="text-xs leading-5 text-slate-600">
              {isId
                ? "Peringatan akan tampil langsung di dashboard Ketua Komunitas dan tercatat di log audit."
                : "Warnings appear directly on the Community Leader dashboard and are recorded in the audit log."}
            </p>
            <textarea
              rows={3}
              value={warnNote}
              onChange={(e) => setWarnNote(e.target.value)}
              placeholder={
                isId
                  ? "Tulis alasan peringatan resmi (minimal 10 karakter)..."
                  : "Describe the formal warning reason (min 10 characters)..."
              }
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs"
            />
            <button
              type="button"
              disabled={busyAction !== null || warnNote.trim().length < 10}
              onClick={() =>
                void runGovernanceAction(
                  { action: "WARN", note: warnNote.trim() },
                  isId
                    ? "Peringatan resmi dikirim ke komunitas."
                    : "Formal warning issued to community.",
                  () => setWarnNote("")
                )
              }
              className="w-full rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-700 disabled:opacity-50"
            >
              {busyAction === "WARN"
                ? isId
                  ? "Mengirim..."
                  : "Sending..."
                : isId
                  ? "Kirim peringatan resmi"
                  : "Send formal warning"}
            </button>
          </section>

          {/* Suspend or Reactivate Community */}
          <section
            className={`rounded-2xl border p-5 shadow-sm space-y-3 ${
              isSuspended
                ? "border-emerald-200 bg-emerald-50/40"
                : "border-red-200 bg-red-50/40"
            }`}
          >
            <div className="flex items-center gap-2">
              {isSuspended ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-800" />
              ) : (
                <Ban className="h-4 w-4 text-red-700" />
              )}
              <h2 className="font-display text-lg font-semibold text-slate-950">
                {isSuspended
                  ? isId
                    ? "Aktifkan kembali komunitas"
                    : "Reactivate community"
                  : isId
                    ? "Berhentikan / tangguhkan komunitas"
                    : "Suspend community"}
              </h2>
            </div>
            <p className="text-xs leading-5 text-slate-700">
              {isSuspended
                ? isId
                  ? "Mengaktifkan kembali akan menampilkan komunitas di direktori publik dan membuka kembali pendaftaran anggota serta pembuatan kegiatan."
                  : "Reactivating restores the community in the public directory and re-enables member sign-ups and activity creation."
                : isId
                  ? "Komunitas yang ditangguhkan disembunyikan dari direktori publik, tidak dapat menerima anggota baru, dan tidak dapat membuat kegiatan baru."
                  : "Suspended communities are hidden from the public directory, blocked from new memberships, and cannot create new activities."}
            </p>
            {isSuspended ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  void runGovernanceAction(
                    { action: "REACTIVATE" },
                    isId
                      ? "Komunitas diaktifkan kembali."
                      : "Community reactivated."
                  )
                }
                className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
              >
                {busyAction === "REACTIVATE"
                  ? isId
                    ? "Memproses..."
                    : "Processing..."
                  : isId
                    ? "Aktifkan kembali komunitas"
                    : "Reactivate community"}
              </button>
            ) : (
              <>
                <textarea
                  rows={3}
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder={
                    isId
                      ? "Tulis alasan pemberhentian/penangguhan (minimal 10 karakter)..."
                      : "Provide the suspension reason (min 10 characters)..."
                  }
                  className="w-full rounded-xl border border-red-200 bg-white p-3 text-xs"
                />
                <button
                  type="button"
                  disabled={busyAction !== null || suspendReason.trim().length < 10}
                  onClick={() =>
                    void runGovernanceAction(
                      { action: "SUSPEND", reason: suspendReason.trim() },
                      isId
                        ? "Komunitas berhasil diberhentikan sementara."
                        : "Community suspended.",
                      () => setSuspendReason("")
                    )
                  }
                  className="w-full rounded-xl bg-red-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-800 disabled:opacity-50"
                >
                  {busyAction === "SUSPEND"
                    ? isId
                      ? "Memproses..."
                      : "Processing..."
                    : isId
                      ? "Berhentikan / tangguhkan komunitas"
                      : "Suspend community"}
                </button>
              </>
            )}
          </section>

          {/* Remove Community Leader */}
          {community.leader && (
            <section className="g-card space-y-3 p-5">
              <div className="flex items-center gap-2 text-slate-900">
                <UserMinus className="h-4 w-4 text-red-700" />
                <h2 className="font-display text-lg font-semibold">
                  {isId ? "Copot ketua komunitas" : "Remove community leader"}
                </h2>
              </div>
              <p className="text-xs leading-5 text-slate-600">
                {isId
                  ? `Mencabut hak Ketua Komunitas dari ${community.leader.name} dan mengembalikan akunnya ke Anggota GUARDIAN biasa tanpa menghapus komunitas.`
                  : `Revokes Community Leader privileges from ${community.leader.name} and returns the account to regular GUARDIAN Member without deleting the community.`}
              </p>
              <textarea
                rows={2}
                value={removeLeaderReason}
                onChange={(e) => setRemoveLeaderReason(e.target.value)}
                placeholder={
                  isId
                    ? "Alasan pencopotan ketua (minimal 10 karakter)..."
                    : "Reason for leader removal (min 10 characters)..."
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs"
              />
              <button
                type="button"
                disabled={
                  busyAction !== null || removeLeaderReason.trim().length < 10
                }
                onClick={() =>
                  void runGovernanceAction(
                    {
                      action: "REMOVE_LEADER",
                      reason: removeLeaderReason.trim(),
                    },
                    isId
                      ? "Ketua komunitas berhasil dicopot."
                      : "Community leader removed.",
                    () => setRemoveLeaderReason("")
                  )
                }
                className="w-full rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-800 transition hover:bg-red-100 disabled:opacity-50"
              >
                {busyAction === "REMOVE_LEADER"
                  ? isId
                    ? "Memproses..."
                    : "Processing..."
                  : isId
                    ? "Copot ketua komunitas"
                    : "Remove leader"}
              </button>
            </section>
          )}

          {/* Moderation History */}
          <section className="g-card space-y-3 p-5">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-700" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {isId ? "Riwayat tata kelola" : "Governance history"}
              </h2>
            </div>
            {history.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                {isId
                  ? "Belum ada catatan tindakan pada komunitas ini."
                  : "No recorded governance events for this community yet."}
              </p>
            ) : (
              <ul className="space-y-3">
                {history.map((entry) => {
                  let detailNote = "";
                  try {
                    const meta = JSON.parse(entry.metadataJson) as {
                      note?: string;
                      reason?: string;
                    };
                    detailNote = meta.reason || meta.note || "";
                  } catch {
                    detailNote = "";
                  }
                  return (
                    <li
                      key={entry.id}
                      className="border-b border-slate-100 pb-3 text-xs last:border-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-slate-900">
                          {entry.action}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(entry.createdAt).toLocaleDateString(
                            isId ? "id-ID" : "en-US"
                          )}
                        </span>
                      </div>
                      {detailNote && (
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                          {detailNote}
                        </p>
                      )}
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {entry.actor?.name ?? (isId ? "Sistem" : "System")}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </PageTransition>
  );
}
