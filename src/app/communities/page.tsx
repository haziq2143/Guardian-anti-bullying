"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowRight, HandHeart, MapPin, Users } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

interface CommunityItem {
  id: string;
  name: string;
  slug: string;
  area: string;
  proposal: string;
  leader: { id: string; name: string } | null;
  memberCount: number;
  membership: { memberRole: string } | null;
}

interface ProposalItem {
  id: string;
  name: string;
  area: string;
  proposal: string;
  createdAt: string;
  proposer: { id: string; name: string };
  endorsementCount: number;
  endorsedByMe: boolean;
}

export default function CommunitiesPage() {
  const { user } = useAuth();
  const { locale } = usePreferences();
  const isId = locale === "id";
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState("");
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [proposalText, setProposalText] = useState("");
  const [formBusy, setFormBusy] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [busyItem, setBusyItem] = useState("");
  const [actionError, setActionError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadingError("");
    try {
      const response = await fetch("/api/communities", { cache: "no-store" });
      if (!response.ok) throw new Error(isId ? "Komunitas tidak dapat dimuat." : "Communities could not be loaded.");
      const payload = (await response.json()) as {
        communities: CommunityItem[];
        pendingProposals: ProposalItem[];
      };
      setCommunities(payload.communities);
      setProposals(payload.pendingProposals);
    } catch (error) {
      setLoadingError(error instanceof Error ? error.message : (isId ? "Komunitas tidak dapat dimuat." : "Communities could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [isId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submitProposal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormBusy(true);
    setFormMessage("");
    setFormError("");
    try {
      const response = await fetch("/api/community-proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, area, proposal: proposalText }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? (isId ? "Proposal tidak dapat dikirim." : "Proposal could not be submitted."));
      setName("");
      setArea("");
      setProposalText("");
      setFormMessage(isId
        ? "Proposal terkirim. Bagikan dan ajak minimal 5 akun lain untuk mendukung."
        : "Proposal submitted. Invite at least five other accounts to support it.");
      await loadData();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : (isId ? "Proposal tidak dapat dikirim." : "Proposal could not be submitted."));
    } finally {
      setFormBusy(false);
    }
  };

  const updateProposalSupport = async (item: ProposalItem) => {
    if (!user) return;
    setBusyItem(item.id);
    setActionError("");
    try {
      const response = await fetch(`/api/community-proposals/${item.id}/endorsement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: item.endorsedByMe ? "WITHDRAW" : "SUPPORT" }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? (isId ? "Dukungan tidak dapat diperbarui." : "Support could not be updated."));
      await loadData();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : (isId ? "Dukungan tidak dapat diperbarui." : "Support could not be updated."));
    } finally {
      setBusyItem("");
    }
  };

  const updateMembership = async (item: CommunityItem) => {
    if (!user) return;
    setBusyItem(item.id);
    setActionError("");
    try {
      const response = await fetch(`/api/communities/${item.id}/membership`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: item.membership ? "LEAVE" : "JOIN" }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? (isId ? "Keanggotaan tidak dapat diperbarui." : "Membership could not be updated."));
      await loadData();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : (isId ? "Keanggotaan tidak dapat diperbarui." : "Membership could not be updated."));
    } finally {
      setBusyItem("");
    }
  };

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <header className="rounded-3xl border border-sky-100 bg-gradient-to-br from-white via-sky-50 to-indigo-50 p-6 shadow-sm sm:p-9">
        <p className="g-eyebrow text-[10px] text-indigo-700">{isId ? "DUKUNGAN SEBAYA" : "PEER SUPPORT"}</p>
        <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold text-slate-950 sm:text-4xl">
          {isId ? "Bangun komunitas dukungan di sekitarmu" : "Build support communities around you"}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
          {isId
            ? "Gabung komunitas yang sudah disetujui atau ajukan komunitas baru. Proposal perlu dukungan dari minimal lima akun lain sebelum Super Admin dapat menyetujui pembentukannya."
            : "Join an approved community or propose a new one. A proposal needs support from at least five other accounts before a Super Admin can approve its creation."}
        </p>
        {user?.role === "COMMUNITY_LEADER" && (
          <Link href="/admin/community" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-800">
            {isId ? "Kelola komunitasmu" : "Manage your community"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </header>

      {actionError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{actionError}</div>
      )}
      {loadingError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <span>{loadingError}</span>
          <button type="button" onClick={() => void loadData()} className="font-bold underline">{isId ? "Coba lagi" : "Retry"}</button>
        </div>
      )}

      <section aria-labelledby="approved-communities" className="space-y-4">
        <div>
          <p className="g-eyebrow text-[9px] text-teal-800">{isId ? "KOMUNITAS AKTIF" : "ACTIVE COMMUNITIES"}</p>
          <h2 id="approved-communities" className="mt-1 font-display text-2xl font-semibold text-slate-950">
            {isId ? "Komunitas yang bisa diikuti" : "Communities you can join"}
          </h2>
        </div>
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{isId ? "Memuat komunitas..." : "Loading communities..."}</div>
        ) : communities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            {isId ? "Belum ada komunitas yang disetujui. Kamu bisa mengajukan yang baru." : "There are no approved communities yet. You can propose one."}
          </div>
        ) : (
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,32rem),1fr))]">
            {communities.map((community) => (
              <article key={community.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-slate-900">{community.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />{community.area}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
                    <Users className="h-3 w-3" />{community.memberCount}
                  </span>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{community.proposal}</p>
                <p className="mt-3 text-xs text-slate-500">
                  {isId ? "Ketua" : "Leader"}: {community.leader?.name ?? (isId ? "Belum ditunjuk" : "Not appointed")}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {user ? (
                    <button
                      type="button"
                      disabled={busyItem === community.id || Boolean(community.membership?.memberRole === "LEADER")}
                      onClick={() => void updateMembership(community)}
                      className={`min-h-10 rounded-xl px-4 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-60 ${
                        community.membership
                          ? "border border-slate-300 text-slate-700 hover:bg-slate-50"
                          : "bg-indigo-700 text-white hover:bg-indigo-800"
                      }`}
                    >
                      {community.membership?.memberRole === "LEADER"
                        ? (isId ? "Ketua komunitas" : "Community leader")
                        : community.membership
                          ? (isId ? "Keluar dari komunitas" : "Leave community")
                          : (isId ? "Gabung komunitas" : "Join community")}
                    </button>
                  ) : (
                    <Link href="/login" className="inline-flex min-h-10 items-center rounded-xl bg-indigo-700 px-4 text-xs font-bold text-white">
                      {isId ? "Masuk untuk bergabung" : "Sign in to join"}
                    </Link>
                  )}
                  {community.membership?.memberRole === "LEADER" && (
                    <Link href="/admin/community" className="inline-flex min-h-10 items-center rounded-xl border border-indigo-200 px-4 text-xs font-bold text-indigo-800">
                      {isId ? "Dashboard komunitas" : "Community dashboard"}
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <div className="space-y-4">
          <div>
            <p className="g-eyebrow text-[9px] text-amber-800">{isId ? "PROPOSAL TERBUKA" : "OPEN PROPOSALS"}</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-slate-950">{isId ? "Dukung ide komunitas" : "Support a community idea"}</h2>
          </div>
          {proposals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
              {isId ? "Belum ada proposal terbuka." : "There are no open proposals yet."}
            </div>
          ) : (
            <div className="space-y-3">
              {proposals.map((item) => {
                const isAuthor = user?.id === item.proposer.id;
                return (
                  <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-slate-900">{item.name}</h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />{item.area}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${item.endorsementCount >= 5 ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
                        {item.endorsementCount}/5 {isId ? "dukungan" : "supports"}
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.proposal}</p>
                    <p className="mt-3 text-xs text-slate-500">
                      {isId ? "Diajukan oleh" : "Proposed by"} {isAuthor ? (isId ? "kamu" : "you") : item.proposer.name}
                    </p>
                    <div className="mt-4">
                      {isAuthor ? (
                        <p className="text-xs font-medium text-slate-500">
                          {isId ? "Kamu tidak dapat mendukung proposal sendiri." : "You cannot support your own proposal."}
                        </p>
                      ) : user ? (
                        <button
                          type="button"
                          disabled={busyItem === item.id}
                          onClick={() => void updateProposalSupport(item)}
                          className="min-h-10 rounded-xl border border-indigo-200 px-4 text-xs font-bold text-indigo-800 hover:bg-indigo-50 disabled:opacity-60"
                        >
                          {item.endorsedByMe
                            ? (isId ? "Tarik dukungan" : "Withdraw support")
                            : (isId ? "Dukung proposal" : "Support proposal")}
                        </button>
                      ) : (
                        <Link href="/login" className="inline-flex min-h-10 items-center rounded-xl border border-indigo-200 px-4 text-xs font-bold text-indigo-800">
                          {isId ? "Masuk untuk mendukung" : "Sign in to support"}
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="h-fit rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2 text-indigo-800">
            <HandHeart className="h-5 w-5" />
            <p className="g-eyebrow text-[9px]">{isId ? "AJUKAN KOMUNITAS" : "PROPOSE A COMMUNITY"}</p>
          </div>
          <h2 className="mt-2 font-display text-xl font-semibold text-slate-950">
            {isId ? "Mulai dari kebutuhan sekitar" : "Start with a local need"}
          </h2>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            {isId
              ? "Setelah diajukan, proposal perlu 5 dukungan dari akun lain. Super Admin memutuskan pembentukan komunitas dan pengangkatan ketua secara terpisah."
              : "After submission, the proposal needs five endorsements from other accounts. A Super Admin separately decides whether to create the community and appoint its leader."}
          </p>
          {!user ? (
            <Link href="/login" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white">
              {isId ? "Masuk untuk mengajukan" : "Sign in to propose"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <form onSubmit={submitProposal} className="mt-5 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                {isId ? "Nama komunitas" : "Community name"}
                <input required minLength={3} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                {isId ? "Area yang dilayani" : "Area served"}
                <input required minLength={2} maxLength={120} value={area} onChange={(event) => setArea(event.target.value)} placeholder={isId ? "Contoh: Kecamatan atau lingkungan" : "For example: neighborhood or district"} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                {isId ? "Proposal dan tujuan" : "Proposal and purpose"}
                <textarea required minLength={40} maxLength={5000} rows={6} value={proposalText} onChange={(event) => setProposalText(event.target.value)} placeholder={isId ? "Jelaskan kebutuhan, tujuan, dan cara komunitas akan mendukung korban atau saksi." : "Describe the need, purpose, and how the community will support victims or witnesses."} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm leading-6 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                <span className="mt-1 block font-normal text-slate-500">{proposalText.length}/5000</span>
              </label>
              {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{formError}</p>}
              {formMessage && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{formMessage}</p>}
              <button type="submit" disabled={formBusy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-60">
                {formBusy ? (isId ? "Mengirim..." : "Submitting...") : (isId ? "Kirim proposal" : "Submit proposal")}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
