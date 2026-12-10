"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardCheck, Users } from "lucide-react";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface CommunityProposal {
  id: string;
  name: string;
  area: string;
  proposal: string;
  communityDecision: "PENDING" | "APPROVED" | "REJECTED";
  leaderDecision: "PENDING" | "APPOINTED" | "DECLINED";
  reviewNote: string;
  createdAt: string;
  proposer: { id: string; name: string; email: string; role: string };
  endorsementCount: number;
  community: { id: string; status: string; leaderId: string | null } | null;
}

interface ReviewChoice {
  communityDecision: "" | "APPROVED" | "REJECTED";
  leaderDecision: "" | "APPOINTED" | "DECLINED";
  reviewNote: string;
}

const EMPTY_CHOICE: ReviewChoice = {
  communityDecision: "",
  leaderDecision: "",
  reviewNote: "",
};

const PAGE_SIZE = 10;

export default function CommunityProposalsAdminPage() {
  const { locale } = usePreferences();
  const isId = locale === "id";
  const [proposals, setProposals] = useState<CommunityProposal[]>([]);
  const [choices, setChoices] = useState<Record<string, ReviewChoice>>({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [appointmentBusyId, setAppointmentBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadProposals = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/community/proposals", { cache: "no-store" });
      const payload = (await response.json()) as { proposals?: CommunityProposal[]; error?: string };
      if (!response.ok) throw new Error(payload.error ?? (isId ? "Proposal tidak dapat dimuat." : "Proposals could not be loaded."));
      setProposals(payload.proposals ?? []);
      const pendingCount = (payload.proposals ?? []).filter(
        (item) => item.communityDecision === "PENDING"
      ).length;
      setPage((current) => Math.min(current, Math.max(1, Math.ceil(pendingCount / PAGE_SIZE))));
      setChoices((current) => {
        const next = { ...current };
        for (const item of payload.proposals ?? []) {
          if (item.communityDecision === "PENDING") next[item.id] ??= { ...EMPTY_CHOICE };
        }
        return next;
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : (isId ? "Proposal tidak dapat dimuat." : "Proposals could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [isId]);

  useEffect(() => {
    void loadProposals();
  }, [loadProposals]);

  const updateChoice = (id: string, field: keyof ReviewChoice, value: string) => {
    setChoices((current) => ({
      ...current,
      [id]: {
        ...(current[id] ?? EMPTY_CHOICE),
        [field]: value,
        ...(field === "communityDecision" && value === "REJECTED" ? { leaderDecision: "DECLINED" } : {}),
      },
    }));
  };

  const review = async (proposal: CommunityProposal) => {
    const choice = choices[proposal.id] ?? EMPTY_CHOICE;
    if (!choice.communityDecision || !choice.leaderDecision) {
      setError(isId ? "Pilih keputusan komunitas dan keputusan ketua secara terpisah." : "Choose the community and leader decisions separately.");
      return;
    }
    if (choice.communityDecision === "APPROVED" && proposal.endorsementCount < 5) {
      setError(isId ? "Proposal belum memiliki lima dukungan." : "This proposal does not have five endorsements yet.");
      return;
    }
    if (choice.communityDecision === "REJECTED" && choice.leaderDecision !== "DECLINED") {
      setError(isId ? "Komunitas yang ditolak tidak dapat memiliki ketua yang diangkat." : "A rejected community cannot appoint a leader.");
      return;
    }

    setBusyId(proposal.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/community/proposals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: proposal.id,
          ...choice,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? (isId ? "Keputusan tidak dapat disimpan." : "Decision could not be saved."));
      setMessage(isId
        ? `Keputusan untuk "${proposal.name}" berhasil disimpan.`
        : `Decisions for "${proposal.name}" were saved.`);
      await loadProposals();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : (isId ? "Keputusan tidak dapat disimpan." : "Decision could not be saved."));
    } finally {
      setBusyId("");
    }
  };

  const appointProposer = async (proposal: CommunityProposal) => {
    setAppointmentBusyId(proposal.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/community/proposals/${proposal.id}/leader`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision: "APPOINTED" }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? (isId ? "Pengangkatan tidak dapat disimpan." : "Appointment could not be saved."));
      setMessage(isId
        ? `${proposal.proposer.name} telah diangkat sebagai Ketua Komunitas.`
        : `${proposal.proposer.name} has been appointed Community Leader.`);
      await loadProposals();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : (isId ? "Pengangkatan tidak dapat disimpan." : "Appointment could not be saved."));
    } finally {
      setAppointmentBusyId("");
    }
  };

  const pendingProposals = proposals.filter((item) => item.communityDecision === "PENDING");
  const awaitingLeader = proposals.filter(
    (item) =>
      item.communityDecision === "APPROVED" &&
      item.leaderDecision === "DECLINED" &&
      item.community?.leaderId === null
  );
  const totalPages = Math.max(1, Math.ceil(pendingProposals.length / PAGE_SIZE));
  const visibleProposals = pendingProposals.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="g-eyebrow text-[9px] text-indigo-700">{isId ? "TATA KELOLA KOMUNITAS" : "COMMUNITY GOVERNANCE"}</p>
        <h1 className="mt-1 flex items-center gap-2 font-display text-3xl font-semibold text-slate-950">
          <ClipboardCheck className="h-7 w-7 text-indigo-700" />
          {isId ? "Tinjau proposal komunitas" : "Review community proposals"}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {isId
            ? "Keputusan membentuk komunitas dan mengangkat pengusul sebagai Ketua Komunitas adalah dua keputusan terpisah. Persetujuan komunitas memerlukan minimal lima dukungan dari akun lain."
            : "Deciding to create a community and appoint its proposer as Community Leader are separate decisions. Community approval requires at least five endorsements from other accounts."}
        </p>
      </header>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</div>}
      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</div>}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-700">
          {pendingProposals.length} {isId ? "proposal menunggu tinjauan" : "proposals awaiting review"}
        </p>
        <button type="button" onClick={() => void loadProposals()} className="text-xs font-bold text-indigo-700 hover:underline">
          {isId ? "Muat ulang" : "Refresh"}
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{isId ? "Memuat proposal..." : "Loading proposals..."}</div>
      ) : pendingProposals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-semibold text-slate-800">{isId ? "Tidak ada proposal terbuka" : "No open proposals"}</p>
          <p className="mt-1 text-sm text-slate-500">{isId ? "Proposal baru akan muncul di sini." : "New proposals will appear here."}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleProposals.map((proposal) => {
            const choice = choices[proposal.id] ?? EMPTY_CHOICE;
            const proposerEligible =
              proposal.proposer.role === "MEMBER" ||
              proposal.proposer.role === "COMMUNITY_LEADER";
            return (
              <article key={proposal.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-slate-950">{proposal.name}</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {proposal.area} · {isId ? "Diajukan oleh" : "Proposed by"} {proposal.proposer.name} ({proposal.proposer.email})
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {new Date(proposal.createdAt).toLocaleString(isId ? "id-ID" : "en-US")}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${proposal.endorsementCount >= 5 ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
                    {proposal.endorsementCount}/5 {isId ? "dukungan" : "endorsements"}
                  </span>
                </div>
                <p className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{proposal.proposal}</p>

                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {isId ? "Keputusan pembentukan komunitas" : "Community creation decision"}
                    <select
                      value={choice.communityDecision}
                      onChange={(event) => updateChoice(proposal.id, "communityDecision", event.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                      <option value="">{isId ? "Pilih keputusan" : "Choose a decision"}</option>
                      <option value="APPROVED" disabled={proposal.endorsementCount < 5}>{isId ? "Setujui komunitas" : "Approve community"}</option>
                      <option value="REJECTED">{isId ? "Tolak komunitas" : "Reject community"}</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    {isId ? "Keputusan pengangkatan pengusul sebagai ketua" : "Appoint proposer as Community Leader"}
                    <select
                      value={choice.leaderDecision}
                      disabled={choice.communityDecision === "REJECTED"}
                      onChange={(event) => updateChoice(proposal.id, "leaderDecision", event.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                    >
                      <option value="">{isId ? "Pilih secara terpisah" : "Choose separately"}</option>
                      <option value="APPOINTED" disabled={!proposerEligible}>{isId ? "Angkat sebagai Ketua Komunitas" : "Appoint as Community Leader"}</option>
                      <option value="DECLINED">{isId ? "Tidak mengangkat" : "Do not appoint"}</option>
                    </select>
                    {!proposerEligible && (
                      <span className="mt-1 block font-normal text-amber-800">
                        {isId ? "Pengusul dengan role ini tidak dapat diangkat sebagai Ketua Komunitas." : "A proposer with this role cannot be appointed as Community Leader."}
                      </span>
                    )}
                    {choice.communityDecision === "APPROVED" && choice.leaderDecision === "DECLINED" && (
                      <span className="mt-1 block font-normal text-slate-500">
                        {isId ? "Komunitas tetap dibuat tanpa ketua; Super Admin dapat mengatur penunjukan nanti." : "The community will be created without a leader; a Super Admin can appoint one later."}
                      </span>
                    )}
                  </label>
                </div>
                <label className="mt-3 block text-xs font-semibold text-slate-700">
                  {isId ? "Catatan keputusan (opsional)" : "Decision note (optional)"}
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={choice.reviewNote}
                    onChange={(event) => updateChoice(proposal.id, "reviewNote", event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    {isId ? "Pendukung akan otomatis menjadi anggota jika komunitas disetujui." : "Endorsers will become members automatically if the community is approved."}
                  </p>
                  <button
                    type="button"
                    disabled={busyId === proposal.id || !choice.communityDecision || !choice.leaderDecision}
                    onClick={() => void review(proposal)}
                    className="min-h-10 rounded-xl bg-indigo-700 px-4 text-xs font-bold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyId === proposal.id ? (isId ? "Menyimpan..." : "Saving...") : (isId ? "Simpan dua keputusan" : "Save both decisions")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && pendingProposals.length > 0 && (
        <div className="flex items-center justify-between border-t border-slate-200 pt-4">
          <span className="text-xs text-slate-500">{isId ? "Halaman" : "Page"} {page} {isId ? "dari" : "of"} {totalPages} · 10 {isId ? "per halaman" : "per page"}</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} aria-label={isId ? "Halaman sebelumnya" : "Previous page"} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} aria-label={isId ? "Halaman berikutnya" : "Next page"} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {!loading && awaitingLeader.length > 0 && (
        <section className="space-y-3">
          <div>
            <p className="g-eyebrow text-[9px] text-amber-800">{isId ? "PENGANGKATAN KETUA TERPISAH" : "SEPARATE LEADER APPOINTMENT"}</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-950">
              {isId ? "Komunitas disetujui tanpa ketua" : "Approved communities without a leader"}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {isId
                ? "Keputusan ini tidak mengubah persetujuan pembentukan komunitas. Pengusul hanya dapat diangkat jika tidak memegang role Case Handler atau Super Admin dan belum memimpin komunitas lain."
                : "This action does not change the community approval. The proposer is eligible only if they are not a Case Handler or Super Admin and do not already lead another community."}
            </p>
          </div>
          {awaitingLeader.map((proposal) => {
            const eligible = proposal.proposer.role === "MEMBER" || proposal.proposer.role === "COMMUNITY_LEADER";
            return (
              <article key={proposal.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <h3 className="font-semibold text-slate-900">{proposal.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {proposal.area} · {isId ? "Pengusul:" : "Proposer:"} {proposal.proposer.name} · {isId ? "Role:" : "Role:"} {proposal.proposer.role}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!eligible || appointmentBusyId === proposal.id}
                  onClick={() => void appointProposer(proposal)}
                  className="min-h-10 rounded-xl bg-indigo-700 px-4 text-xs font-bold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {appointmentBusyId === proposal.id
                    ? (isId ? "Menyimpan..." : "Saving...")
                    : (isId ? "Angkat pengusul sebagai ketua" : "Appoint proposer as leader")}
                </button>
              </article>
            );
          })}
        </section>
      )}
    </PageTransition>
  );
}
