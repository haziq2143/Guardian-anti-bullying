"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Lock,
  ShieldAlert,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import {
  AnimatedNumber,
  ExpandableSection,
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
  const { user, loading: authLoading } = useAuth();
  const { t, notify } = usePreferences();

  const [responders, setResponders] = useState<ResponderApplicant[]>([]);
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [abuseReports, setAbuseReports] = useState<AbuseEntry[]>([]);
  const [denied, setDenied] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [outcomeFilter, setOutcomeFilter] = useState<string>("ALL");
  const [actionTarget, setActionTarget] = useState<{
    userId: string;
    decision: "REJECTED" | "SUSPENDED";
  } | null>(null);
  const [reasonNote, setReasonNote] = useState("");

  const loadAdminData = useCallback(async () => {
    if (!user) return;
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

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleVerify = async (
    targetUserId: string,
    decision: "VERIFIED" | "REJECTED" | "SUSPENDED",
    rejectionReason?: string
  ) => {
    setBusyId(targetUserId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/responders/${targetUserId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          ...(rejectionReason?.trim()
            ? { rejectionReason: rejectionReason.trim() }
            : {}),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error ?? t.common.networkError);
        return;
      }
      setActionTarget(null);
      setReasonNote("");
      setFeedback(t.admin.updatedFeedback);
      notify(t.admin.updatedFeedback, "success");
      await loadAdminData();
    } finally {
      setBusyId(null);
    }
  };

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

  const pendingCount = responders.filter(
    (r) => r.verificationStatus === "PENDING"
  ).length;
  const verifiedCount = responders.filter(
    (r) => r.verificationStatus === "VERIFIED"
  ).length;
  const filteredLogs =
    outcomeFilter === "ALL"
      ? logs
      : logs.filter((l) => l.outcome === outcomeFilter);

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="g-page-head g-page-head--peach">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-peach-100 bg-white/70 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-700">
          <UserCheck className="h-3.5 w-3.5 text-teal-700" />
          {t.admin.title}
        </div>
        <h1 className="flex items-center gap-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
          <UserCheck className="h-6 w-6 text-teal-700" />
          {t.admin.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600">
          {t.admin.subtitle}
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {t.admin.kpiPending}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold text-amber-800">
              <AnimatedNumber value={pendingCount} />
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {t.admin.kpiVerified}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold text-emerald-800">
              <AnimatedNumber value={verifiedCount} />
            </p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {t.admin.kpiAbuse}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold text-red-700">
              <AnimatedNumber value={abuseReports.length} />
            </p>
          </div>
          <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {t.admin.kpiAudit}
            </p>
            <p className="mt-0.5 font-display text-2xl font-semibold text-slate-900">
              <AnimatedNumber value={logs.length} />
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          {feedback}
        </div>
      )}

      {/* Responder Verification Queue */}
      <section className="g-card p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold text-slate-900">
          {t.admin.queueTitle} ({responders.length})
        </h2>
        <div className="mt-4 space-y-3">
          {responders.length === 0 && (
            <div className="g-empty">
              <span className="g-icon-chip mx-auto">
                <UserCheck className="h-5 w-5" />
              </span>
              <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-slate-500">
                {t.admin.queueEmpty}
              </p>
            </div>
          )}
          {responders.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {r.user.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      r.verificationStatus === "VERIFIED"
                        ? "bg-teal-100 text-teal-900"
                        : r.verificationStatus === "PENDING"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-red-100 text-red-900"
                    }`}
                  >
                    {t.enums.verification[r.verificationStatus]}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {t.admin.rolePrefix}{" "}
                    {t.enums.roles[r.user.role as UserRole] ?? r.user.role}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  {r.user.email} &bull; {t.admin.scopePrefix}{" "}
                  {r.user.institutionScope} &bull; {t.admin.radiusPrefix}{" "}
                  {r.radiusKm} km
                </p>
                {r.skillsNote && (
                  <p className="mt-1 text-xs text-slate-700">
                    {t.admin.notePrefix} {r.skillsNote}
                  </p>
                )}
                {r.rejectionReason && (
                  <p className="mt-1 text-xs font-medium text-red-700">
                    {t.admin.reasonPrefix} {r.rejectionReason}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {r.verificationStatus !== "VERIFIED" && (
                  <button
                    type="button"
                    disabled={busyId === r.userId}
                    onClick={() => handleVerify(r.userId, "VERIFIED")}
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-900"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                    {t.admin.btnApprove}
                  </button>
                )}
                {r.verificationStatus !== "REJECTED" && (
                  <button
                    type="button"
                    disabled={busyId === r.userId}
                    onClick={() => {
                      setActionTarget({
                        userId: r.userId,
                        decision: "REJECTED",
                      });
                      setReasonNote("");
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> {t.admin.btnReject}
                  </button>
                )}
                {r.verificationStatus === "VERIFIED" && (
                  <button
                    type="button"
                    disabled={busyId === r.userId}
                    onClick={() => {
                      setActionTarget({
                        userId: r.userId,
                        decision: "SUSPENDED",
                      });
                      setReasonNote("");
                    }}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900"
                  >
                    {t.admin.btnSuspend}
                  </button>
                )}
              </div>

              <div className="w-full">
                <ExpandableSection open={actionTarget?.userId === r.userId}>
                  <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <input
                      type="text"
                      value={reasonNote}
                      onChange={(e) => setReasonNote(e.target.value)}
                      placeholder={`${t.admin.reasonPlaceholderPrefix} ${
                        actionTarget
                          ? t.enums.verification[actionTarget.decision]
                          : ""
                      }...`}
                      className="min-w-[220px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyId === r.userId}
                      onClick={() =>
                        actionTarget &&
                        void handleVerify(
                          r.userId,
                          actionTarget.decision,
                          reasonNote
                        )
                      }
                      className="rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      {t.admin.btnConfirm}{" "}
                      {actionTarget
                        ? t.enums.verification[actionTarget.decision]
                        : ""}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionTarget(null)}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600"
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                </ExpandableSection>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SOS Abuse Reports */}
      {abuseReports.length > 0 && (
        <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-red-900">
            <ShieldAlert className="h-4 w-4" />
            {t.admin.abuseTitle} ({abuseReports.length})
          </h2>
          <div className="mt-3 space-y-2">
            {abuseReports.map((ab) => (
              <div
                key={ab.id}
                className="rounded-2xl border border-red-100 bg-red-50/50 p-3.5 text-xs"
              >
                <p className="font-bold text-slate-900">
                  {t.admin.targetPrefix} {ab.targetType} &bull;{" "}
                  {t.admin.reporterPrefix} {ab.reportedBy.name} (
                  {t.enums.roles[ab.reportedBy.role as UserRole] ??
                    ab.reportedBy.role}
                  )
                </p>
                <p className="mt-1 text-slate-700">{ab.reason}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Audit Logs */}
      <section className="g-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            {t.admin.auditTitle} ({filteredLogs.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {["ALL", "SUCCESS", "DENIED", "RATE_LIMITED"].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setOutcomeFilter(f)}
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
              {filteredLogs.map((l) => (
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
      </section>
    </PageTransition>
  );
}
