"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Building2,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { AnimatedNumber, PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface AdminCommunityRow {
  id: string;
  name: string;
  slug: string;
  area: string;
  proposal: string;
  status: "ACTIVE" | "SUSPENDED";
  warningCount: number;
  warningNote: string;
  warnedAt: string | null;
  suspensionReason: string;
  suspendedAt: string | null;
  createdAt: string;
  leader: { id: string; name: string; email: string } | null;
  memberCount: number;
  activityCount: number;
}

export default function AdminCommunitiesDirectoryPage() {
  const { user, loading: authLoading } = useAuth();
  const { locale } = usePreferences();
  const isId = locale === "id";

  const [communities, setCommunities] = useState<AdminCommunityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "WARNED" | "SUSPENDED"
  >("ALL");

  const loadCommunities = useCallback(async () => {
    if (!user || user.role !== "SUPER_ADMIN") {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/community", { cache: "no-store" });
      const data = (await res
        .json()
        .catch(() => null)) as {
        error?: string;
        communities?: AdminCommunityRow[];
      } | null;
      if (!res.ok || !data) {
        throw new Error(
          data?.error ??
            (isId
              ? "Daftar komunitas tidak dapat dimuat (pastikan server dev sudah di-restart setelah pembaruan skema)."
              : "Communities could not be loaded (restart the dev server if the schema was just updated).")
        );
      }
      setCommunities(data.communities ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isId
            ? "Daftar komunitas tidak dapat dimuat."
            : "Communities could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, [isId, user]);

  useEffect(() => {
    void loadCommunities();
  }, [loadCommunities]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return communities.filter((c) => {
      if (statusFilter === "ACTIVE" && c.status !== "ACTIVE") return false;
      if (statusFilter === "SUSPENDED" && c.status !== "SUSPENDED") return false;
      if (statusFilter === "WARNED" && !c.warningNote) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q) ||
        (c.leader?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [communities, query, statusFilter]);

  if (authLoading) {
    return (
      <PageSkeleton
        title={isId ? "Memuat daftar komunitas..." : "Loading communities..."}
        cards={3}
      />
    );
  }

  if (!user || user.role !== "SUPER_ADMIN") {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
          <p className="font-bold">
            {isId ? "Akses khusus Super Admin" : "Super Admin access required"}
          </p>
          <p className="mt-1">
            {isId
              ? "Pemantauan seluruh komunitas dan tindakan tata kelola hanya tersedia untuk Super Admin."
              : "Platform-wide community oversight and governance actions are restricted to Super Administrators."}
          </p>
        </div>
      </div>
    );
  }

  const activeCount = communities.filter((c) => c.status === "ACTIVE").length;
  const warnedCount = communities.filter((c) => Boolean(c.warningNote)).length;
  const suspendedCount = communities.filter((c) => c.status === "SUSPENDED").length;

  return (
    <PageTransition className="mx-auto max-w-[1500px] space-y-6">
      <header className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-[#f2f5ff] to-[#e5ebff] p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="g-eyebrow text-[9px] text-indigo-700">
              {isId ? "TATA KELOLA KOMUNITAS" : "COMMUNITY OVERSIGHT"}
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-slate-950 sm:text-4xl">
              {isId ? "Semua komunitas dukungan" : "All support communities"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {isId
                ? "Pantau seluruh komunitas yang terdaftar, tinjau anggota serta kegiatannya, dan ambil tindakan peringatan atau penangguhan bila diperlukan."
                : "Monitor every registered community, inspect its members and activities, and issue warnings or suspensions when needed."}
            </p>
          </div>
          <Link
            href="/admin/community/proposals"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 text-xs font-bold text-indigo-800 shadow-sm transition hover:bg-indigo-50"
          >
            {isId ? "Lihat proposal komunitas" : "Review community proposals"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-white bg-white/85 p-3.5 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">
              {isId ? "Total komunitas" : "Total communities"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-slate-950">
              <AnimatedNumber value={communities.length} />
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {isId ? "Komunitas aktif" : "Active communities"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-emerald-800">
              <AnimatedNumber value={activeCount} />
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {isId ? "Peringatan aktif" : "Active warnings"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-amber-800">
              <AnimatedNumber value={warnedCount} />
            </p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {isId ? "Ditangguhkan" : "Suspended"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-red-700">
              <AnimatedNumber value={suspendedCount} />
            </p>
          </div>
        </div>
      </header>

      <section className="g-card flex flex-wrap items-center justify-between gap-3 p-4">
        <label className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isId
                ? "Cari nama komunitas, area, atau ketua..."
                : "Search community name, area, or leader..."
            }
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { value: "ALL", id: "Semua", en: "All" },
              { value: "ACTIVE", id: "Aktif", en: "Active" },
              { value: "WARNED", id: "Diperingatkan", en: "Warned" },
              { value: "SUSPENDED", id: "Ditangguhkan", en: "Suspended" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              aria-pressed={statusFilter === tab.value}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                statusFilter === tab.value
                  ? "bg-indigo-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {isId ? tab.id : tab.en}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadCommunities()}
            className="font-bold underline"
          >
            {isId ? "Coba lagi" : "Retry"}
          </button>
        </div>
      )}

      {loading ? (
        <div className="g-card p-6 text-sm text-slate-600">
          {isId ? "Memuat daftar komunitas..." : "Loading communities..."}
        </div>
      ) : filtered.length === 0 ? (
        <div className="g-empty space-y-2">
          <Building2 className="mx-auto h-6 w-6 text-slate-400" />
          <p className="text-sm font-semibold text-slate-700">
            {isId
              ? "Tidak ada komunitas yang cocok dengan filter ini."
              : "No communities match this filter."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((community) => {
            const isSuspended = community.status === "SUSPENDED";
            const hasWarning = Boolean(community.warningNote);
            return (
              <Link
                key={community.id}
                href={`/admin/communities/${community.id}`}
                className={`g-card group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-md ${
                  isSuspended
                    ? "border-red-200 hover:border-red-300"
                    : hasWarning
                      ? "border-amber-200 hover:border-amber-300"
                      : "hover:border-indigo-300"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-slate-950 group-hover:text-indigo-800">
                        {community.name}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" />
                        {community.area}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                          isSuspended
                            ? "bg-red-100 text-red-800"
                            : "bg-emerald-100 text-emerald-900"
                        }`}
                      >
                        {isSuspended ? (
                          <>
                            <Ban className="h-3 w-3" />
                            {isId ? "Ditangguhkan" : "Suspended"}
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            {isId ? "Aktif" : "Active"}
                          </>
                        )}
                      </span>
                      {hasWarning && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                          <AlertTriangle className="h-3 w-3" />
                          {isId
                            ? `Peringatan (${community.warningCount})`
                            : `Warned (${community.warningCount})`}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {community.proposal}
                  </p>

                  {isSuspended && community.suspensionReason && (
                    <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span className="line-clamp-2">{community.suspensionReason}</span>
                    </p>
                  )}
                  {!isSuspended && hasWarning && (
                    <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span className="line-clamp-2">{community.warningNote}</span>
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Users className="h-3.5 w-3.5 text-indigo-700" />
                      {community.memberCount} {isId ? "anggota" : "members"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <CalendarDays className="h-3.5 w-3.5 text-teal-700" />
                      {community.activityCount} {isId ? "kegiatan" : "activities"}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-bold text-indigo-800">
                    {community.leader
                      ? community.leader.name
                      : isId
                        ? "Tanpa ketua"
                        : "No leader"}
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
