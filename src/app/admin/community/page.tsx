"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  CalendarDays,
  Clock3,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface CommunitySummary {
  id: string;
  name: string;
  area: string;
  status: string;
  warningCount?: number;
  warningNote?: string;
  warnedAt?: string | null;
  suspensionReason?: string;
  suspendedAt?: string | null;
  memberCount: number;
  activityCount: number;
}

interface CommunityActivity {
  id: string;
  title: string;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";
  format: "ONLINE" | "IN_PERSON" | "HYBRID";
  startsAt: string;
  endsAt: string;
  location: string;
}

export default function CommunityAdminDashboardPage() {
  const { user, loading } = useAuth();
  const { locale } = usePreferences();
  const isId = locale === "id";
  const [community, setCommunity] = useState<CommunitySummary | null>(null);
  const [activities, setActivities] = useState<CommunityActivity[]>([]);
  const [now, setNow] = useState<number | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboardData = useCallback(async () => {
    if (!user || user.role !== "COMMUNITY_LEADER") {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    setError("");
    try {
      const [communityResponse, activityResponse] = await Promise.all([
        fetch("/api/admin/community", { cache: "no-store" }),
        fetch("/api/admin/community/activities", { cache: "no-store" }),
      ]);
      const failedResponse = [communityResponse, activityResponse].find((response) => !response.ok);
      if (failedResponse) {
        const payload = (await failedResponse.json()) as { error?: string };
        throw new Error(payload.error ?? (isId ? "Data komunitas tidak dapat dimuat." : "Community data could not be loaded."));
      }

      const [communityPayload, activityPayload] = await Promise.all([
        communityResponse.json() as Promise<{ community: CommunitySummary }>,
        activityResponse.json() as Promise<{ activities: CommunityActivity[] }>,
      ]);
      setCommunity(communityPayload.community);
      setActivities(activityPayload.activities);
      setNow(Date.now());
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : isId
            ? "Data komunitas tidak dapat dimuat."
            : "Community data could not be loaded."
      );
    } finally {
      setDataLoading(false);
    }
  }, [isId, user]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    if (!loading && user?.role === "SUPER_ADMIN") {
      window.location.replace("/admin");
    }
  }, [loading, user]);

  if (loading) {
    return <PageSkeleton title={isId ? "Memuat dashboard komunitas" : "Loading community dashboard"} cards={3} />;
  }

  if (!user || user.role !== "COMMUNITY_LEADER") {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            {isId ? "Dashboard khusus Ketua Komunitas" : "Community Leader dashboard"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {isId
              ? "Ajukan komunitas dukungan terlebih dahulu. Dashboard ini tersedia setelah keputusan Super Admin."
              : "Submit a support community proposal first. This dashboard becomes available after Super Admin approval."}
          </p>
          <Link
            href={user ? "/communities" : "/login"}
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white"
          >
            {user
              ? (isId ? "Lihat komunitas dukungan" : "Browse support communities")
              : (isId ? "Masuk" : "Sign in")}
          </Link>
        </div>
      </div>
    );
  }

  const publishedActivities = activities.filter((activity) => activity.status === "PUBLISHED").length;
  const upcomingActivities = activities
    .filter((activity) => activity.status === "PUBLISHED" && now !== null && new Date(activity.endsAt).getTime() >= now)
    .sort((left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime())
    .slice(0, 4);

  return (
    <PageTransition className="mx-auto max-w-[1500px] space-y-6">
      <header className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-[#f2f5ff] to-[#e5ebff] p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="g-eyebrow text-[9px] text-indigo-700">
              {isId ? "DASHBOARD KETUA KOMUNITAS" : "COMMUNITY LEADER DASHBOARD"}
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-slate-950 sm:text-4xl">
              {community?.name ?? (isId ? "Komunitasmu" : "Your community")}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {community
                ? `${community.area} · ${isId ? "Kelola kegiatan dan keanggotaan komunitas ini." : "Manage this community's activities and membership."}`
                : isId
                  ? "Memuat data komunitas..."
                  : "Loading community details..."}
            </p>
          </div>
          <Link
            href="/community"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-800"
          >
            {isId ? "Halaman komunitas publik" : "Public community page"}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white bg-white/80 p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">{isId ? "Anggota" : "Members"}</p>
            <p className="mt-1 font-display text-3xl font-semibold text-indigo-800">
              {dataLoading ? "—" : community?.memberCount ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-white bg-white/80 p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">{isId ? "Kegiatan dipublikasikan" : "Published activities"}</p>
            <p className="mt-1 font-display text-3xl font-semibold text-emerald-800">
              {dataLoading ? "—" : publishedActivities}
            </p>
          </div>
          <div className="rounded-xl border border-white bg-white/80 p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">{isId ? "Total kegiatan" : "Total activities"}</p>
            <p className="mt-1 font-display text-3xl font-semibold text-slate-800">
              {dataLoading ? "—" : community?.activityCount ?? activities.length}
            </p>
          </div>
        </div>
      </header>

      {community?.status === "SUSPENDED" && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-950"
        >
          <p className="flex items-center gap-2 font-bold">
            <Ban className="h-4 w-4 text-red-700" />
            {isId
              ? "Komunitasmu sedang ditangguhkan oleh Super Admin"
              : "Your community is currently suspended by a Super Admin"}
          </p>
          {community.suspensionReason && (
            <p className="mt-1.5 text-xs leading-relaxed">
              {community.suspensionReason}
            </p>
          )}
          <p className="mt-1.5 text-xs text-red-900/80">
            {isId
              ? "Komunitas tidak tampil di direktori publik dan pembuatan kegiatan baru dibatasi hingga diaktifkan kembali."
              : "The community is hidden from the public directory and new activity creation is paused until reactivated."}
          </p>
        </div>
      )}

      {community?.warningNote && (
        <div
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <p className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            {isId
              ? `Peringatan resmi dari Super Admin${community.warningCount ? ` (${community.warningCount}x)` : ""}`
              : `Formal warning from Super Admin${community.warningCount ? ` (${community.warningCount}x)` : ""}`}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed">{community.warningNote}</p>
          {community.warnedAt && (
            <p className="mt-1 text-[11px] text-amber-900/75">
              {new Date(community.warnedAt).toLocaleString(isId ? "id-ID" : "en-US")}
            </p>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <span>{error}</span>
          <button type="button" onClick={() => void loadDashboardData()} className="font-bold underline">
            {isId ? "Coba lagi" : "Try again"}
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-3">
          <div>
            <p className="g-eyebrow text-[9px] text-indigo-700">{isId ? "RUANG KERJA" : "WORKSPACE"}</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
              {isId ? "Kelola komunitasmu" : "Manage your community"}
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href="/admin/community/activities"
              className="group flex min-h-32 items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <CalendarDays className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-semibold text-slate-900">{isId ? "Kegiatan komunitas" : "Community activities"}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-600">
                  {isId ? "Buat kegiatan pencegahan dan kelola pendaftaran anggota." : "Create prevention activities and manage member registrations."}
                </span>
              </span>
            </Link>
            <Link
              href="/admin/community/members"
              className="group flex min-h-32 items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Users className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-semibold text-slate-900">{isId ? "Anggota komunitas" : "Community members"}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-600">
                  {isId ? "Lihat anggota dan kelola keanggotaan komunitasmu." : "View members and manage your community's membership."}
                </span>
              </span>
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="g-eyebrow text-[9px] text-slate-500">{isId ? "AGENDA" : "SCHEDULE"}</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                {isId ? "Kegiatan mendatang" : "Upcoming activities"}
              </h2>
            </div>
            <Link href="/admin/community/activities" className="text-xs font-bold text-indigo-700 hover:underline">
              {isId ? "Lihat semua" : "View all"}
            </Link>
          </div>
          {dataLoading ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{isId ? "Memuat agenda..." : "Loading schedule..."}</p>
          ) : upcomingActivities.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{isId ? "Belum ada kegiatan mendatang." : "No upcoming activities."}</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {upcomingActivities.map((activity) => (
                <li key={activity.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-indigo-50 text-center text-[9px] font-bold uppercase leading-tight text-indigo-800">
                      <CalendarDays className="mb-0.5 h-3.5 w-3.5" />
                      {new Date(activity.startsAt).getDate()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{activity.title}</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {new Date(activity.startsAt).toLocaleDateString(isId ? "id-ID" : "en-US", { weekday: "short", day: "numeric", month: "short" })}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <Clock3 className="h-3.5 w-3.5" />
                    {new Date(activity.startsAt).toLocaleTimeString(isId ? "id-ID" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="rounded-xl border border-indigo-100 bg-indigo-50/80 p-4 text-xs leading-5 text-indigo-900/80">
        {isId
          ? "Hak Ketua Komunitas hanya berlaku untuk komunitas ini. Kamu tetap dapat kembali ke halaman GUARDIAN biasa kapan saja."
          : "Community Leader access is limited to this community. You can return to regular GUARDIAN pages at any time."}
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/communities" className="rounded-lg border border-indigo-200 bg-white px-3 py-2 font-bold text-indigo-800 hover:bg-indigo-100">
            {isId ? "Jelajahi komunitas" : "Browse communities"}
          </Link>
          <Link href="/" className="rounded-lg border border-indigo-200 bg-white px-3 py-2 font-bold text-indigo-800 hover:bg-indigo-100">
            {isId ? "Beranda GUARDIAN" : "GUARDIAN home"}
          </Link>
        </div>
      </aside>
    </PageTransition>
  );
}
