"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Clock, Lock, Radio } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { PageTransition } from "@/components/MotionPrimitives";
import { formatTemplate } from "@/lib/i18n/utils";
import {
  playSubtleAlertChime,
  sendBrowserNotification,
} from "@/lib/alerts-feedback";
import { ResponderHeader } from "./ResponderHeader";
import { ResponderApplicationForm } from "./ResponderApplicationForm";
import { CoverageSettingsForm } from "./CoverageSettingsForm";
import { ResponderAlertCard } from "./ResponderAlertCard";
import type {
  ResponderAlert,
  ResponderDecision,
  ResponderProfile,
  ResponderTransition,
} from "./responder-types";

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

  // Deterministic polling fallback whenever SSE is disconnected so verified
  // responders still receive updates on serverless or flaky connections.
  useEffect(() => {
    if (!user || user.responderVerificationStatus !== "VERIFIED" || sseConnected) {
      return;
    }
    const poll = window.setInterval(() => {
      void loadData();
    }, 4000);
    return () => window.clearInterval(poll);
  }, [user, sseConnected, loadData]);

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

  const respondToAlert = async (sosId: string, decision: ResponderDecision) => {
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
    nextStatus: ResponderTransition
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
      <ResponderHeader
        t={t}
        profile={profile}
        profileLoaded={profileLoaded}
        busy={busy}
        sseConnected={sseConnected}
        onToggleAvailability={() => void toggleAvailabilityQuick()}
      />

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
        <ResponderApplicationForm
          t={t}
          mode="APPLY"
          busy={busy}
          ethicsAccepted={ethicsAccepted}
          safetyProtocolAccepted={safetyProtocolAccepted}
          baseLat={applyBaseLat}
          baseLng={applyBaseLng}
          radiusKm={applyRadiusKm}
          skillsNote={applySkillsNote}
          onBaseLatChange={setApplyBaseLat}
          onBaseLngChange={setApplyBaseLng}
          onRadiusChange={setApplyRadiusKm}
          onSkillsNoteChange={setApplySkillsNote}
          onEthicsChange={setEthicsAccepted}
          onSafetyChange={setSafetyProtocolAccepted}
          onSubmit={submitApplication}
        />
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
          <ResponderApplicationForm
            t={t}
            mode="REAPPLY"
            busy={busy}
            ethicsAccepted={ethicsAccepted}
            safetyProtocolAccepted={safetyProtocolAccepted}
            baseLat={applyBaseLat}
            baseLng={applyBaseLng}
            radiusKm={applyRadiusKm}
            skillsNote={applySkillsNote}
            onBaseLatChange={setApplyBaseLat}
            onBaseLngChange={setApplyBaseLng}
            onRadiusChange={setApplyRadiusKm}
            onSkillsNoteChange={setApplySkillsNote}
            onEthicsChange={setEthicsAccepted}
            onSafetyChange={setSafetyProtocolAccepted}
            onSubmit={submitApplication}
          />
        )}

      {profile?.verificationStatus === "VERIFIED" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <CoverageSettingsForm
            t={t}
            profile={profile}
            busy={busy}
            onSubmit={updateSettings}
            onChange={(patch) =>
              setProfile((prev) => (prev ? { ...prev, ...patch } : prev))
            }
          />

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
                {alerts.map((item) => (
                  <ResponderAlertCard
                    key={item.dispatchId}
                    t={t}
                    item={item}
                    busy={busy}
                    abuseOpen={abuseTargetSosId === item.sos.id}
                    abuseReason={abuseReason}
                    responderLat={profile?.baseLat ?? null}
                    responderLng={profile?.baseLng ?? null}
                    onRespond={(sosId, decision) =>
                      void respondToAlert(sosId, decision)
                    }
                    onTransition={(sosId, nextStatus) =>
                      void transitionSos(sosId, nextStatus)
                    }
                    onOpenAbuse={(sosId) => {
                      setAbuseTargetSosId(sosId);
                      setAbuseReason("");
                    }}
                    onAbuseReasonChange={setAbuseReason}
                    onSubmitAbuse={(sosId) => void submitAlertAbuse(sosId)}
                    onCloseAbuse={() => setAbuseTargetSosId(null)}
                  />
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
