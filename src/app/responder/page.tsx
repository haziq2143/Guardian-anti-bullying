"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ClipboardCheck,
  Flag,
  Lock,
  MapPin,
  Radio,
  ShieldCheck,
  UserPlus,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import {
  ExpandableSection,
  PageTransition,
} from "@/components/MotionPrimitives";
import { formatTemplate } from "@/lib/i18n";
import {
  playSubtleAlertChime,
  sendBrowserNotification,
} from "@/lib/alerts-feedback";
import type { VerificationStatus } from "@/lib/constants";

const ScopedSosMap = dynamic(
  () => import("@/components/ScopedSosMap").then((m) => m.ScopedSosMap),
  { ssr: false }
);

interface ResponderProfile {
  id: string;
  verificationStatus: VerificationStatus;
  isAvailable: boolean;
  baseLat: number;
  baseLng: number;
  radiusKm: number;
  skillsNote: string;
  rejectionReason: string | null;
  appliedAt?: string;
  ethicsAcceptedAt?: string | null;
  safetyProtocolAcceptedAt?: string | null;
}

interface ResponderAlert {
  dispatchId: string;
  dispatchStatus: string;
  approxDistanceMeters: number;
  notifiedAt: string;
  requesterName: string;
  sos: {
    id: string;
    alertType: "SOS_NOW" | "HELP_ALERT";
    status: string;
    gpsFallbackMode: string;
    locationLabel: string;
    latitude: number | null;
    longitude: number | null;
    locationAccuracy: number | null;
    locationSharingActive: boolean;
    approxDistanceText: string | null;
    myDispatchStatus: string | null;
    acceptedByResponderName: string | null;
    expiresAt: string;
  };
}

export default function ResponderPage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const {
    t,
    soundAlertsEnabled,
    browserNotificationsEnabled,
    notify,
  } = usePreferences();

  const [profile, setProfile] = useState<ResponderProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [alerts, setAlerts] = useState<ResponderAlert[]>([]);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [ethicsAccepted, setEthicsAccepted] = useState(false);
  const [safetyProtocolAccepted, setSafetyProtocolAccepted] = useState(false);
  const [applyBaseLat, setApplyBaseLat] = useState("-6.2002");
  const [applyBaseLng, setApplyBaseLng] = useState("106.8168");
  const [applyRadiusKm, setApplyRadiusKm] = useState("5");
  const [applySkillsNote, setApplySkillsNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [abuseTargetSosId, setAbuseTargetSosId] = useState<string | null>(null);
  const [abuseReason, setAbuseReason] = useState("");
  const lastStreamSigRef = useRef<string>("");
  const seenNotifiedIdsRef = useRef<Set<string>>(new Set());

  const loadData = useCallback(async () => {
    if (!user || authLoading) return;
    try {
      const profRes = await fetch("/api/responder/profile", {
        cache: "no-store",
      });
      if (profRes.ok) {
        const pData = (await profRes.json()) as {
          profile: ResponderProfile | null;
        };
        setProfile(pData.profile);
      }
      setProfileLoaded(true);

      // Only verified capability holders receive responder dispatch data.
      if (user.responderVerificationStatus !== "VERIFIED") {
        setAlerts([]);
        setBlockedReason(null);
        return;
      }

      const alertsRes = await fetch("/api/responder/alerts", {
        cache: "no-store",
      });
      if (alertsRes.status === 403) {
        const errData = (await alertsRes.json()) as { error: string };
        setBlockedReason(errData.error);
        setAlerts([]);
      } else if (alertsRes.ok) {
        const aData = (await alertsRes.json()) as { alerts: ResponderAlert[] };
        setBlockedReason(null);
        setAlerts(aData.alerts);
      }
    } catch {
      setProfileLoaded(true);
    }
  }, [user, authLoading]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!user || user.responderVerificationStatus !== "VERIFIED") return;
    const es = new EventSource("/api/sos/stream");
    es.onopen = () => setSseConnected(true);
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          responderAlerts?: {
            id: string;
            alertType?: string;
            status: string;
            myDispatchStatus?: string | null;
          }[];
        };
        setSseConnected(true);
        const list = payload.responderAlerts ?? [];
        const sig = JSON.stringify(
          list.map((a) => `${a.id}:${a.status}:${a.myDispatchStatus ?? ""}`)
        );

        // Fire real chime / notification only when a newly notified alert arrives
        for (const a of list) {
          if (
            a.myDispatchStatus === "NOTIFIED" &&
            !seenNotifiedIdsRef.current.has(a.id)
          ) {
            seenNotifiedIdsRef.current.add(a.id);
            if (lastStreamSigRef.current !== "") {
              if (soundAlertsEnabled) playSubtleAlertChime();
              if (browserNotificationsEnabled) {
                sendBrowserNotification(
                  `GUARDIAN ${a.alertType ?? "SOS"}`,
                  t.responder.preAcceptPrivacy
                );
              }
            }
          }
        }

        if (sig !== lastStreamSigRef.current) {
          lastStreamSigRef.current = sig;
          void loadData();
        }
      } catch {
        // Ignore malformed tick
      }
    };
    es.onerror = () => setSseConnected(false);
    return () => {
      setSseConnected(false);
      es.close();
    };
  }, [
    user,
    loadData,
    soundAlertsEnabled,
    browserNotificationsEnabled,
    t.responder.preAcceptPrivacy,
  ]);

  const persistProfile = async (nextProfile: ResponderProfile) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/responder/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isAvailable: nextProfile.isAvailable,
          baseLat: Number(nextProfile.baseLat),
          baseLng: Number(nextProfile.baseLng),
          radiusKm: Number(nextProfile.radiusKm),
          skillsNote: nextProfile.skillsNote,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        profile?: ResponderProfile;
      };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }
      if (data.profile) setProfile(data.profile);
      const msg = nextProfile.isAvailable
        ? t.responder.msgSavedOnDuty
        : t.responder.msgSavedOffDuty;
      setMessage(msg);
      notify(msg, "success");
    } finally {
      setBusy(false);
    }
  };

  const toggleAvailabilityQuick = async () => {
    if (!profile) return;
    const updated = { ...profile, isAvailable: !profile.isAvailable };
    setProfile(updated);
    await persistProfile(updated);
  };

  const updateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await persistProfile(profile);
  };

  const submitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!ethicsAccepted || !safetyProtocolAccepted) {
      setError(t.responder.errConsentRequired);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/responder/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ethicsAccepted,
          safetyProtocolAccepted,
          baseLat: Number(applyBaseLat),
          baseLng: Number(applyBaseLng),
          radiusKm: Number(applyRadiusKm),
          skillsNote: applySkillsNote,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }
      setMessage(t.responder.msgApplied);
      notify(t.responder.msgApplied, "success");
      await refreshUser();
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const respondToAlert = async (
    sosId: string,
    decision: "ACCEPTED" | "DECLINED" | "UNABLE"
  ) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/sos/${sosId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }
      const msg = formatTemplate(t.responder.msgResponded, { decision });
      setMessage(msg);
      notify(msg, "success");
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const transitionSos = async (
    sosId: string,
    nextStatus: "ASSISTANCE_IN_PROGRESS" | "RESOLVED"
  ) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sos/${sosId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nextStatus }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }
      const msg = formatTemplate(t.responder.msgTransitioned, {
        status: t.enums.sosStatus[nextStatus] ?? nextStatus,
      });
      setMessage(msg);
      notify(msg, "success");
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const submitAlertAbuse = async (sosId: string) => {
    if (abuseReason.trim().length < 5) {
      setError(t.responder.errAbuseMin);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sos/${sosId}/abuse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: "ALERT", reason: abuseReason }),
      });
      if (res.ok) {
        setAbuseTargetSosId(null);
        setAbuseReason("");
        setMessage(t.responder.msgAbuseSaved);
        notify(t.responder.msgAbuseSaved, "success");
      } else {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? t.common.networkError);
      }
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return <PageSkeleton title={t.common.loadingWorkspace} cards={2} />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <Lock className="mx-auto h-9 w-9 text-teal-800" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            {t.responder.protectedTitle}
          </h1>
          <p className="mt-1.5 text-xs text-slate-600">
            {t.responder.protectedDesc}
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

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Duty Header */}
      <div className="g-page-head">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
              <Radio className="h-5 w-5 text-teal-700" />
              {t.responder.title}
            </h1>
            <p className="text-xs text-slate-600">{t.responder.subtitle}</p>
          </div>

          {profile && (
            <div className="flex flex-wrap items-center gap-2">
              {profile.verificationStatus === "VERIFIED" && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void toggleAvailabilityQuick()}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-[0.98] ${
                      profile.isAvailable
                        ? "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {profile.isAvailable
                      ? t.responder.dutyAvailable
                      : t.responder.dutyOff}
                  </button>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                      sseConnected
                        ? "bg-teal-50 text-teal-900 ring-1 ring-teal-200"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        sseConnected
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                      }`}
                    />
                    {sseConnected
                      ? t.responder.streamLive
                      : t.responder.streamReconnecting}
                  </span>
                </>
              )}
              <span
                className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                  profile.verificationStatus === "VERIFIED"
                    ? "bg-teal-100 text-teal-950"
                    : profile.verificationStatus === "PENDING"
                    ? "bg-amber-100 text-amber-900"
                    : "bg-red-100 text-red-900"
                }`}
              >
                {t.responder.verifPrefix}{" "}
                {t.enums.verification[profile.verificationStatus]}
              </span>
            </div>
          )}
          {!profile && profileLoaded && (
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
              {t.responder.notAppliedBadge}
            </span>
          )}
        </div>

        {/* 3-Point Safety Protocol */}
        <div className="mt-4 grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] text-slate-700 sm:grid-cols-3">
          {t.responder.safetyRules.map((rule) => (
            <p key={rule.title}>
              <strong>{rule.title}</strong> {rule.body}
            </p>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
        >
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          {message}
        </div>
      )}

      {blockedReason && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-xs text-amber-950">
          <p className="font-bold">{t.responder.restrictedTitle}</p>
          <p className="mt-1 leading-relaxed">{blockedReason}</p>
        </div>
      )}

      {profileLoaded && !profile && (
        <form
          onSubmit={submitApplication}
          className="space-y-4 rounded-3xl border border-teal-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-800 text-white">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {t.responder.applyTitle}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {t.responder.applyDesc}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                {t.auth.baseLat}
              </label>
              <input
                type="number"
                step="0.0001"
                required
                value={applyBaseLat}
                onChange={(e) => setApplyBaseLat(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                {t.auth.baseLng}
              </label>
              <input
                type="number"
                step="0.0001"
                required
                value={applyBaseLng}
                onChange={(e) => setApplyBaseLng(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                {t.auth.radiusKm}
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="50"
                required
                value={applyRadiusKm}
                onChange={(e) => setApplyRadiusKm(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600">
              {t.responder.skillsNoteLabel}
            </label>
            <textarea
              rows={2}
              value={applySkillsNote}
              onChange={(e) => setApplySkillsNote(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>

          <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
            <input
              type="checkbox"
              checked={ethicsAccepted}
              onChange={(e) => setEthicsAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-teal-700"
            />
            <span>{t.responder.ethicsLabel}</span>
          </label>
          <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
            <input
              type="checkbox"
              checked={safetyProtocolAccepted}
              onChange={(e) => setSafetyProtocolAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-teal-700"
            />
            <span>{t.responder.safetyLabel}</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-900 active:scale-[0.99] disabled:opacity-60"
          >
            <ClipboardCheck className="h-4 w-4" />
            {busy ? t.responder.applyingBtn : t.responder.applyBtn}
          </button>
        </form>
      )}

      {profile?.verificationStatus === "PENDING" && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-950">
          <p className="flex items-center gap-2 text-sm font-bold">
            <Clock className="h-4 w-4" />
            {t.responder.pendingTitle}
          </p>
          <p className="mt-1 leading-relaxed">{t.responder.pendingDesc}</p>
          {profile.rejectionReason && (
            <p className="mt-2 font-semibold text-red-800">
              {t.responder.adminNotePrefix} {profile.rejectionReason}
            </p>
          )}
        </div>
      )}

      {profile &&
        (profile.verificationStatus === "REJECTED" ||
          profile.verificationStatus === "SUSPENDED") && (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-xs text-red-950">
            <p className="text-sm font-bold">
              {profile.verificationStatus === "SUSPENDED"
                ? t.responder.suspendedTitle
                : t.responder.rejectedTitle}
            </p>
            <p className="mt-1 leading-relaxed">
              {profile.rejectionReason ?? t.responder.reapplyDesc}
            </p>
            <p className="mt-2 text-red-800">{t.responder.reapplyDesc}</p>
          </div>
        )}

      {profile &&
        (profile.verificationStatus === "REJECTED" ||
          profile.verificationStatus === "SUSPENDED") && (
          <form
            onSubmit={submitApplication}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <UserPlus className="h-4 w-4 text-teal-700" />
              {t.responder.reapplyBtn}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  {t.auth.baseLat}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={applyBaseLat}
                  onChange={(e) => setApplyBaseLat(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  {t.auth.baseLng}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={applyBaseLng}
                  onChange={(e) => setApplyBaseLng(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  {t.auth.radiusKm}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="50"
                  required
                  value={applyRadiusKm}
                  onChange={(e) => setApplyRadiusKm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
            <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
              <input
                type="checkbox"
                checked={ethicsAccepted}
                onChange={(e) => setEthicsAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-teal-700"
              />
              <span>{t.responder.ethicsLabel}</span>
            </label>
            <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
              <input
                type="checkbox"
                checked={safetyProtocolAccepted}
                onChange={(e) => setSafetyProtocolAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-teal-700"
              />
              <span>{t.responder.safetyLabel}</span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60"
            >
              <ClipboardCheck className="h-4 w-4" />
              {busy ? t.responder.applyingBtn : t.responder.applyBtn}
            </button>
          </form>
        )}

      {profile?.verificationStatus === "VERIFIED" && (
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Coverage Settings */}
        {profile && (
          <form
            onSubmit={updateSettings}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
          >
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-teal-700" />
              {t.responder.settingsTitle}
            </h2>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold">
              <span>{t.responder.availableToggleLabel}</span>
              <input
                type="checkbox"
                checked={profile.isAvailable}
                onChange={(e) =>
                  setProfile({ ...profile, isAvailable: e.target.checked })
                }
                className="h-4 w-4 accent-teal-700"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  {t.auth.baseLat}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={profile.baseLat}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      baseLat: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  {t.auth.baseLng}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={profile.baseLng}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      baseLng: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                {t.auth.radiusKm}: {profile.radiusKm} km
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="50"
                value={profile.radiusKm}
                onChange={(e) =>
                  setProfile({ ...profile, radiusKm: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                {t.responder.skillsNoteLabel}
              </label>
              <textarea
                rows={2}
                value={profile.skillsNote}
                onChange={(e) =>
                  setProfile({ ...profile, skillsNote: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-teal-800 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-900 active:scale-[0.99]"
            >
              {t.responder.savePrefsBtn}
            </button>
          </form>
        )}

        {/* Dispatched Alerts */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              {t.responder.queueTitle} ({alerts.length})
            </h2>
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t.common.refresh}
            </button>
          </div>

          {alerts.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <Radio className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-800">
                {t.responder.emptyTitle}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                {profile?.verificationStatus === "VERIFIED"
                  ? t.responder.emptyVerifiedDesc
                  : t.responder.emptyPendingDesc}
              </p>
            </div>
          ) : (
            <AnimatePresence>
              {alerts.map((item) => {
                const isSosNow = item.sos.alertType === "SOS_NOW";
                return (
                  <motion.div
                    key={item.dispatchId}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className={`rounded-3xl border bg-white p-5 shadow-sm ${
                      isSosNow
                        ? "border-l-4 border-slate-200 border-l-red-600"
                        : "border-l-4 border-slate-200 border-l-amber-500"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isSosNow
                                ? "bg-red-600 text-white"
                                : "bg-amber-500 text-white"
                            }`}
                          >
                            <AlertTriangle className="h-3 w-3" />
                            {item.sos.alertType}
                          </span>
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-900">
                            {item.sos.approxDistanceText ?? "Nearby"}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                            {t.responder.sessionPrefix}{" "}
                            {t.enums.sosStatus[item.sos.status] ??
                              item.sos.status}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {t.responder.dispatchPrefix} {item.dispatchStatus}
                          </span>
                        </div>

                        <p className="text-sm font-bold text-slate-900">
                          {t.responder.callerPrefix} {item.requesterName}
                        </p>
                        <p className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span>
                            {t.responder.landmarkPrefix}{" "}
                            {item.sos.locationLabel || t.responder.gpsOnly}
                          </span>
                          <span>&bull;</span>
                          <span>
                            {t.responder.modePrefix} {item.sos.gpsFallbackMode}
                          </span>
                          <span>&bull;</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(item.notifiedAt).toLocaleTimeString()}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {item.dispatchStatus === "NOTIFIED" &&
                          (item.sos.status === "RESPONDER_NOTIFIED" ||
                            item.sos.status === "ESCALATED") && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  respondToAlert(item.sos.id, "ACCEPTED")
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-900 active:scale-[0.98]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                                {t.responder.btnAccept}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  respondToAlert(item.sos.id, "DECLINED")
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />{" "}
                                {t.responder.btnDecline}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  respondToAlert(item.sos.id, "UNABLE")
                                }
                                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                {t.responder.btnUnable}
                              </button>
                            </>
                          )}

                        {item.dispatchStatus === "ACCEPTED" &&
                          item.sos.status === "ACCEPTED" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                transitionSos(
                                  item.sos.id,
                                  "ASSISTANCE_IN_PROGRESS"
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />{" "}
                              {t.responder.btnStartAssisting}
                            </button>
                          )}

                        {item.dispatchStatus === "ACCEPTED" &&
                          (item.sos.status === "ACCEPTED" ||
                            item.sos.status === "ASSISTANCE_IN_PROGRESS") && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                transitionSos(item.sos.id, "RESOLVED")
                              }
                              className="inline-flex items-center gap-1 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-bold text-white"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                              {t.responder.btnMarkSafe}
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() => {
                            setAbuseTargetSosId(item.sos.id);
                            setAbuseReason("");
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Flag className="h-3.5 w-3.5" />{" "}
                          {t.responder.btnAbuse}
                        </button>
                      </div>
                    </div>

                    {item.dispatchStatus === "NOTIFIED" && (
                      <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                        {t.responder.preAcceptPrivacy}
                      </p>
                    )}

                    <ExpandableSection open={abuseTargetSosId === item.sos.id}>
                      <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                        <p className="text-xs font-bold text-red-900">
                          {t.responder.abuseTitle}
                        </p>
                        <textarea
                          rows={2}
                          value={abuseReason}
                          onChange={(e) => setAbuseReason(e.target.value)}
                          placeholder={t.responder.abusePlaceholder}
                          className="mt-2 w-full rounded-lg border border-red-200 bg-white p-2.5 text-xs"
                        />
                        <div className="mt-2 flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void submitAlertAbuse(item.sos.id)}
                            className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            {t.responder.abuseSubmit}
                          </button>
                          <button
                            type="button"
                            onClick={() => setAbuseTargetSosId(null)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                          >
                            {t.common.cancel}
                          </button>
                        </div>
                      </div>
                    </ExpandableSection>

                    {item.sos.latitude !== null &&
                      item.sos.longitude !== null && (
                        <div className="mt-4">
                          <ScopedSosMap
                            latitude={item.sos.latitude}
                            longitude={item.sos.longitude}
                            accuracyMeters={item.sos.locationAccuracy}
                            label={item.sos.locationLabel}
                            responderLat={profile?.baseLat ?? null}
                            responderLng={profile?.baseLng ?? null}
                            alertType={item.sos.alertType}
                          />
                        </div>
                      )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>
      )}
    </PageTransition>
  );
}
