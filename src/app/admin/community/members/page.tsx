"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, UserRound, UserRoundX } from "lucide-react";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface CommunityMember {
  id: string;
  memberRole: "MEMBER" | "LEADER";
  joinedAt: string;
  user: { id: string; name: string };
}

interface MemberPayload {
  community: { id: string; name: string };
  members: CommunityMember[];
  pagination: { page: number; total: number; totalPages: number };
}

export default function CommunityMembersPage() {
  const { locale } = usePreferences();
  const isId = locale === "id";
  const [page, setPage] = useState(1);
  const [payload, setPayload] = useState<MemberPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/community/members?page=${page}`, { cache: "no-store" });
      const result = (await response.json()) as MemberPayload & { error?: string };
      if (!response.ok) throw new Error(result.error ?? (isId ? "Anggota tidak dapat dimuat." : "Members could not be loaded."));
      setPayload(result);
      setPage((current) => Math.min(current, result.pagination.totalPages));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : (isId ? "Anggota tidak dapat dimuat." : "Members could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [isId, page]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const removeMember = async (member: CommunityMember) => {
    const confirmed = window.confirm(
      isId
        ? `Keluarkan ${member.user.name} dari komunitas?`
        : `Remove ${member.user.name} from this community?`
    );
    if (!confirmed) return;
    setBusyId(member.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/community/members/${member.id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? (isId ? "Anggota tidak dapat dikeluarkan." : "Member could not be removed."));
      setMessage(isId ? "Anggota telah dikeluarkan dari komunitas." : "Member removed from the community.");
      await loadMembers();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : (isId ? "Anggota tidak dapat dikeluarkan." : "Member could not be removed."));
    } finally {
      setBusyId("");
    }
  };

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <Link href="/admin/community" className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700 hover:underline">
          <ArrowLeft className="h-4 w-4" />{isId ? "Kembali ke dashboard" : "Back to dashboard"}
        </Link>
        <p className="g-eyebrow mt-5 text-[9px] text-indigo-700">{isId ? "KEANGGOTAAN" : "MEMBERSHIP"}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-slate-950">
          {payload?.community.name ?? (isId ? "Anggota komunitas" : "Community members")}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {isId
            ? "Kelola keanggotaan komunitasmu. Informasi pribadi seperti email tidak ditampilkan."
            : "Manage your community membership. Private details such as email addresses are not shown."}
        </p>
      </header>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</div>}
      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</div>}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">{isId ? "Daftar anggota" : "Member list"}</h2>
            <p className="mt-1 text-xs text-slate-500">
              {payload ? `${payload.pagination.total} ${isId ? "anggota" : "members"}` : "—"}
            </p>
          </div>
          <span className="text-[10px] font-semibold text-slate-500">{isId ? "10 per halaman" : "10 per page"}</span>
        </div>

        {loading ? (
          <p className="p-5 text-sm text-slate-600">{isId ? "Memuat anggota..." : "Loading members..."}</p>
        ) : !payload || payload.members.length === 0 ? (
          <p className="p-5 text-sm text-slate-600">{isId ? "Belum ada anggota." : "No members yet."}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {payload.members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{member.user.name}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {member.memberRole === "LEADER"
                        ? (isId ? "Ketua komunitas" : "Community leader")
                        : `${isId ? "Bergabung" : "Joined"} ${new Date(member.joinedAt).toLocaleDateString(isId ? "id-ID" : "en-US", { day: "numeric", month: "short", year: "numeric" })}`}
                    </p>
                  </div>
                </div>
                {member.memberRole === "MEMBER" && (
                  <button
                    type="button"
                    disabled={busyId === member.id}
                    onClick={() => void removeMember(member)}
                    className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-800 hover:bg-rose-50 disabled:opacity-60"
                  >
                    <UserRoundX className="h-4 w-4" />
                    {busyId === member.id
                      ? (isId ? "Memproses..." : "Processing...")
                      : (isId ? "Keluarkan" : "Remove")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {payload && (
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-500">
              {isId ? "Halaman" : "Page"} {payload.pagination.page} {isId ? "dari" : "of"} {payload.pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                aria-label={isId ? "Halaman sebelumnya" : "Previous page"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={page >= payload.pagination.totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                aria-label={isId ? "Halaman berikutnya" : "Next page"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </PageTransition>
  );
}
