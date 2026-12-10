"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, UserCheck, XCircle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { ExpandableSection, PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";
import type { UserRole, VerificationStatus } from "@/lib/constants";

interface ResponderApplicant {
  id: string;
  userId: string;
  verificationStatus: VerificationStatus;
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

type ReviewDecision = "REJECTED" | "SUSPENDED";

export default function ResponderVerificationPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, notify, locale } = usePreferences();
  const isId = locale === "id";
  const [responders, setResponders] = useState<ResponderApplicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | "ALL">(
    "PENDING"
  );
  const [actionTarget, setActionTarget] = useState<{
    userId: string;
    decision: ReviewDecision;
  } | null>(null);
  const [reasonNote, setReasonNote] = useState("");

  const loadResponders = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/responders", {
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        responders?: ResponderApplicant[];
        error?: string;
      };
      if (!response.ok || !payload.responders) {
        throw new Error(payload.error ?? "Unable to load responder applications.");
      }
      setResponders(payload.responders);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load responder applications."
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "SUPER_ADMIN") {
      void loadResponders();
    }
  }, [authLoading, loadResponders, user]);

  const handleVerify = async (
    targetUserId: string,
    decision: "VERIFIED" | ReviewDecision,
    rejectionReason?: string
  ) => {
    setBusyId(targetUserId);
    setError("");
    setFeedback("");
    try {
      const response = await fetch(
        `/api/admin/responders/${targetUserId}/verify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            ...(rejectionReason?.trim()
              ? { rejectionReason: rejectionReason.trim() }
              : {}),
          }),
        }
      );
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to update responder status.");
      }
      setActionTarget(null);
      setReasonNote("");
      setFeedback(t.admin.updatedFeedback);
      notify(t.admin.updatedFeedback, "success");
      await loadResponders(false);
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Unable to update responder status."
      );
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading) {
    return <PageSkeleton title={t.common.loadingWorkspace} cards={3} />;
  }

  if (!user || user.role !== "SUPER_ADMIN") {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <section className="g-card space-y-3 p-6 text-center">
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            {!user
              ? t.admin.protectedTitle
              : isId
                ? "Akses khusus Super Admin"
                : "Super Admin access only"}
          </h1>
          <p className="text-sm leading-6 text-slate-600">
            {!user
              ? t.admin.protectedDesc
              : isId
                ? "Verifikasi responder dilakukan secara platform-wide oleh Super Admin."
                : "Responder verification is managed platform-wide by Super Admins."}
          </p>
          <Link
            href={!user ? "/login" : "/admin/community"}
            className="inline-flex min-h-11 items-center rounded-xl bg-teal-800 px-4 text-sm font-bold text-white"
          >
            {!user
              ? t.nav.signIn
              : isId
                ? "Kembali ke dashboard"
                : "Return to dashboard"}
          </Link>
        </section>
      </div>
    );
  }

  const pendingCount = responders.filter(
    (responder) => responder.verificationStatus === "PENDING"
  ).length;
  const verifiedCount = responders.filter(
    (responder) => responder.verificationStatus === "VERIFIED"
  ).length;
  const visibleResponders =
    statusFilter === "ALL"
      ? responders
      : responders.filter(
          (responder) => responder.verificationStatus === statusFilter
        );

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      <header className="g-page-head g-page-head--sky">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="g-eyebrow text-[10px] text-teal-800">
              {isId ? "AKSES & KESELAMATAN" : "SAFETY & ACCESS"}
            </p>
            <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
              <ShieldCheck className="h-7 w-7 text-teal-700" />
              {isId ? "Verifikasi responder" : "Responder verification"}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
              {isId
                ? "Periksa pengajuan dan kelola akses responder di halaman tersendiri. Perubahan status tidak mengubah peran dasar anggota."
                : "Review applications and manage responder access here. Verification never changes a member's base role."}
            </p>
          </div>
          <Link
            href="/admin"
            className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            {isId ? "Kembali ke beranda admin" : "Back to admin home"}
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-semibold text-slate-600">
              {isId ? "Menunggu verifikasi" : "Pending verification"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-amber-800">
              {pendingCount}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-xs font-semibold text-slate-600">
              {isId ? "Terverifikasi" : "Verified"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-emerald-800">
              {verifiedCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs font-semibold text-slate-600">
              {isId ? "Total pengajuan" : "Total applications"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-slate-900">
              {responders.length}
            </p>
          </div>
        </div>
      </header>

      {feedback && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {feedback}
        </p>
      )}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p role="alert">{error}</p>
          <button
            type="button"
            onClick={() => void loadResponders()}
            className="min-h-9 rounded-lg border border-red-300 bg-white px-3 text-xs font-bold"
          >
            {isId ? "Coba lagi" : "Retry"}
          </button>
        </div>
      )}

      <section className="g-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {t.admin.queueTitle} ({visibleResponders.length})
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {isId
                ? "Responder diverifikasi untuk menerima alert berdasarkan lokasi."
                : "Responders are verified to receive location-based alerts."}
            </p>
          </div>
          <label className="text-xs font-semibold text-slate-600">
            {isId ? "Status" : "Status"}
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as VerificationStatus | "ALL"
                )
              }
              className="ml-2 min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800"
            >
              <option value="PENDING">{t.enums.verification.PENDING}</option>
              <option value="VERIFIED">{t.enums.verification.VERIFIED}</option>
              <option value="REJECTED">{t.enums.verification.REJECTED}</option>
              <option value="SUSPENDED">{t.enums.verification.SUSPENDED}</option>
              <option value="ALL">{isId ? "Semua status" : "All statuses"}</option>
            </select>
          </label>
        </div>

        {loading ? (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            {isId ? "Memuat pengajuan..." : "Loading applications..."}
          </p>
        ) : visibleResponders.length === 0 ? (
          <div className="g-empty">
            <span className="g-icon-chip mx-auto">
              <UserCheck className="h-5 w-5" />
            </span>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500">
              {statusFilter === "PENDING"
                ? t.admin.queueEmpty
                : isId
                  ? "Tidak ada responder dengan status ini."
                  : "No responders have this status."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleResponders.map((responder) => (
              <article
                key={responder.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 p-4"
              >
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {responder.user.name}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        responder.verificationStatus === "VERIFIED"
                          ? "bg-emerald-100 text-emerald-900"
                          : responder.verificationStatus === "PENDING"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-red-100 text-red-900"
                      }`}
                    >
                      {t.enums.verification[responder.verificationStatus]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {responder.user.email} · {t.admin.rolePrefix}{" "}
                    {t.enums.roles[responder.user.role as UserRole] ??
                      responder.user.role}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.admin.scopePrefix} {responder.user.institutionScope} ·{" "}
                    {t.admin.radiusPrefix} {responder.radiusKm} km
                  </p>
                  {responder.skillsNote && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                      {responder.skillsNote}
                    </p>
                  )}
                  {responder.rejectionReason && (
                    <p className="mt-2 text-xs font-medium text-red-700">
                      {t.admin.reasonPrefix} {responder.rejectionReason}
                    </p>
                  )}
                  {responder.verifiedBy && (
                    <p className="mt-2 text-xs text-slate-500">
                      {isId ? "Ditinjau oleh" : "Reviewed by"}{" "}
                      {responder.verifiedBy.name}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {responder.verificationStatus !== "VERIFIED" && (
                    <button
                      type="button"
                      disabled={busyId === responder.userId}
                      onClick={() =>
                        void handleVerify(responder.userId, "VERIFIED")
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-xs font-bold text-white disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {t.admin.btnApprove}
                    </button>
                  )}
                  {responder.verificationStatus !== "REJECTED" && (
                    <button
                      type="button"
                      disabled={busyId === responder.userId}
                      onClick={() => {
                        setActionTarget({
                          userId: responder.userId,
                          decision: "REJECTED",
                        });
                        setReasonNote("");
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-red-300 px-3 text-xs font-bold text-red-800 disabled:opacity-60"
                    >
                      <XCircle className="h-4 w-4" />
                      {t.admin.btnReject}
                    </button>
                  )}
                  {responder.verificationStatus === "VERIFIED" && (
                    <button
                      type="button"
                      disabled={busyId === responder.userId}
                      onClick={() => {
                        setActionTarget({
                          userId: responder.userId,
                          decision: "SUSPENDED",
                        });
                        setReasonNote("");
                      }}
                      className="min-h-10 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-900 disabled:opacity-60"
                    >
                      {t.admin.btnSuspend}
                    </button>
                  )}
                </div>

                <div className="w-full">
                  <ExpandableSection
                    open={actionTarget?.userId === responder.userId}
                  >
                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <input
                        type="text"
                        value={reasonNote}
                        onChange={(event) =>
                          setReasonNote(event.target.value)
                        }
                        maxLength={500}
                        placeholder={`${t.admin.reasonPlaceholderPrefix} ${
                          actionTarget
                            ? t.enums.verification[actionTarget.decision]
                            : ""
                        }...`}
                        className="min-h-10 min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 text-sm"
                      />
                      <button
                        type="button"
                        disabled={busyId === responder.userId}
                        onClick={() => {
                          if (actionTarget?.userId === responder.userId) {
                            void handleVerify(
                              responder.userId,
                              actionTarget.decision,
                              reasonNote
                            );
                          }
                        }}
                        className="min-h-10 rounded-lg bg-red-700 px-3.5 text-xs font-bold text-white disabled:opacity-60"
                      >
                        {t.admin.btnConfirm}{" "}
                        {actionTarget
                          ? t.enums.verification[actionTarget.decision]
                          : ""}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActionTarget(null)}
                        className="min-h-10 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600"
                      >
                        {t.common.cancel}
                      </button>
                    </div>
                  </ExpandableSection>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </PageTransition>
  );
}
