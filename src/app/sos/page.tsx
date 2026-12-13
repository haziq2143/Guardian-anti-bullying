"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flag,
  KeyRound,
  LocateFixed,
  Lock,
  MapPinOff,
  PhoneCall,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Users,
  WifiOff,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import {
  ExpandableSection,
  PageTransition,
} from "@/components/MotionPrimitives";
import { AntiCoercionToolsPanel } from "@/components/AntiCoercionToolsPanel";
import {
  NearbyAndTrustedAlertsPanel,
  type NearbyCommunityAlertItem,
  type TrustedContactAlertItem,
} from "@/components/NearbyAndTrustedAlertsPanel";
import { TERMINAL_SOS_STATUSES, type SosStatus } from "@/lib/constants";
import { formatTemplate } from "@/lib/i18n/utils";
import {
  playSubtleAlertChime,
  sendBrowserNotification,
} from "@/lib/alerts-feedback";

const ScopedSosMap = dynamic(
  () => import("@/components/ScopedSosMap").then((m) => m.ScopedSosMap),
  { ssr: false }
);

interface SosItem {
  id: string;
  alertType: "SOS_NOW" | "HELP_ALERT";
  status: SosStatus;
  gpsFallbackMode: string;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  locationAccuracy: number | null;
  locationSharingActive: boolean;
  locationSharingEndedAt: string | null;
  endedReason: string | null;
  acceptedByResponderName: string | null;
  dispatchedCount: number;
  communityHelpersCount?: number;
  silentMode?: boolean;
  lastLocationAt?: string | null;
  signalStale?: boolean;
  locationTrail?: { lat: number; lng: number; accuracy: number | null; ts: string }[];
  expiresAt: string;
  createdAt: string;
}

export default function SosPage() {
  const { user, loading: authLoading, refreshUser: refreshAuth } = useAuth();
  const {
    t,
    locale,
    soundAlertsEnabled,
    browserNotificationsEnabled,
    notify,
  } = usePreferences();

  const [sessions, setSessions] = useState<SosItem[]>([]);
  const [nearbyAlerts, setNearbyAlerts] = useState<NearbyCommunityAlertItem[]>([]);
  const [trustedAlerts, setTrustedAlerts] = useState<TrustedContactAlertItem[]>([]);
  const [togglingNearby, setTogglingNearby] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [endedNotice, setEndedNotice] = useState<string | null>(null);

  // PIN verification prompt when user has a Safe/Duress PIN configured
  const [pendingPinAction, setPendingPinAction] = useState<{
    sosId: string;
    nextStatus: "RESOLVED" | "CANCELLED";
  } | null>(null);
  const [pinInput, setPinInput] = useState("");
  // Keeps silent background breadcrumb updates alive after a PIN-based cancel/resolve:
  // if Safe PIN was entered, the next location PATCH returns 409 and stops immediately;
  // if Duress PIN was entered, live GPS keeps updating silently for Trusted Contacts.
  const [silentTrailSessionId, setSilentTrailSessionId] = useState<string | null>(null);
  const [quickTriggerBanner, setQuickTriggerBanner] = useState(false);

  const [gpsStatus, setGpsStatus] = useState<
    "IDLE" | "CAPTURING" | "GPS" | "MANUAL_APPROX" | "OFFLINE_GUIDANCE"
  >("IDLE");
  const [latitude, setLatitude] = useState<number | null>(-6.2);
  const [longitude, setLongitude] = useState<number | null>(106.8167);
  const [accuracy, setAccuracy] = useState<number | null>(25);
  const [locationLabel, setLocationLabel] = useState(
    "North Campus Courtyard (Demo)"
  );
  const [showCoordsEditor, setShowCoordsEditor] = useState(false);
  const [disclosureAck, setDisclosureAck] = useState(false);

  const [abuseTargetId, setAbuseTargetId] = useState<string | null>(null);
  const [abuseReason, setAbuseReason] = useState("");
  const [sseConnected, setSseConnected] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const gpsRequestIdRef = useRef(0);
  const lastAcceptedIdRef = useRef<string | null>(null);
  const lastLivePushAtRef = useRef(0);

  const fetchSessions = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const [sosRes, nearbyRes] = await Promise.all([
        fetch("/api/sos", { cache: "no-store" }),
        fetch("/api/sos/nearby", { cache: "no-store" }),
      ]);
      if (sosRes.ok) {
        const data = (await sosRes.json().catch(() => null)) as {
          sessions?: SosItem[];
        } | null;
        if (Array.isArray(data?.sessions)) {
          setSessions(data.sessions);
        }
      }
      if (nearbyRes.ok) {
        const nData = (await nearbyRes.json().catch(() => null)) as {
          nearbyAlerts?: NearbyCommunityAlertItem[];
          trustedAlerts?: TrustedContactAlertItem[];
        } | null;
        if (Array.isArray(nData?.nearbyAlerts)) {
          setNearbyAlerts(nData.nearbyAlerts);
        }
        if (Array.isArray(nData?.trustedAlerts)) {
          setTrustedAlerts(nData.trustedAlerts);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchSessions();
  }, [fetchSessions]);

  // Monitor browser connectivity so offline users immediately get cellular emergency fallback
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncOnlineState = () => setIsOffline(!window.navigator.onLine);
    syncOnlineState();
    window.addEventListener("online", syncOnlineState);
    window.addEventListener("offline", syncOnlineState);
    return () => {
      window.removeEventListener("online", syncOnlineState);
      window.removeEventListener("offline", syncOnlineState);
    };
  }, []);

  // Handle PWA Quick SOS shortcut (/sos?trigger=quick)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("trigger") === "quick") {
      setQuickTriggerBanner(true);
      const el = document.getElementById("sos-trigger-console");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, []);

  // Real-time SSE updates + audio/desktop cue on verified responder acceptance
  useEffect(() => {
    if (!user) return;
    const es = new EventSource("/api/sos/stream");
    es.onopen = () => setSseConnected(true);
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          ownSessions?: SosItem[];
          nearbyAlerts?: NearbyCommunityAlertItem[];
          trustedAlerts?: TrustedContactAlertItem[];
        };
        if (Array.isArray(payload.nearbyAlerts)) {
          setNearbyAlerts(payload.nearbyAlerts);
        }
        if (Array.isArray(payload.trustedAlerts)) {
          setTrustedAlerts(payload.trustedAlerts);
        }
        if (Array.isArray(payload.ownSessions)) {
          setSessions(payload.ownSessions);
          setSseConnected(true);

          const accepted = payload.ownSessions.find(
            (s) => s.status === "ACCEPTED" && s.acceptedByResponderName && !s.silentMode
          );
          if (accepted && lastAcceptedIdRef.current !== accepted.id) {
            lastAcceptedIdRef.current = accepted.id;
            const msg = formatTemplate(t.sos.acceptedBanner, {
              name: accepted.acceptedByResponderName ?? "Responder",
            });
            if (soundAlertsEnabled) playSubtleAlertChime();
            if (browserNotificationsEnabled) {
              sendBrowserNotification("GUARDIAN SOS", msg);
            }
          }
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
    soundAlertsEnabled,
    browserNotificationsEnabled,
    t.sos.acceptedBanner,
  ]);

  // Deterministic polling fallback when SSE is disconnected or timed out
  // (for example on serverless deployments with bounded function durations).
  useEffect(() => {
    if (!user || sseConnected) return;
    const poll = window.setInterval(() => {
      void fetchSessions();
    }, 4000);
    return () => window.clearInterval(poll);
  }, [user, sseConnected, fetchSessions]);

  const requestBrowserGps = () => {
    const reqId = ++gpsRequestIdRef.current;
    if (!navigator.geolocation) {
      setGpsStatus("MANUAL_APPROX");
      setLatitude(null);
      setLongitude(null);
      setAccuracy(null);
      setError(t.sos.errGpsUnavailable);
      return;
    }
    setGpsStatus("CAPTURING");
    setError(null);
    setFeedback(null);

    const timer = window.setTimeout(() => {
      if (gpsRequestIdRef.current !== reqId) return;
      gpsRequestIdRef.current++;
      setGpsStatus("MANUAL_APPROX");
      setLatitude(null);
      setLongitude(null);
      setAccuracy(null);
      setError(t.sos.errGpsTimeout);
    }, 4500);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        window.clearTimeout(timer);
        if (gpsRequestIdRef.current !== reqId) return;
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        const acc = Math.round(pos.coords.accuracy);
        setLatitude(lat);
        setLongitude(lng);
        setAccuracy(acc);
        setGpsStatus("GPS");
        setLocationLabel((prev) =>
          prev === "North Campus Courtyard (Demo)"
            ? `GPS (${lat}, ${lng})`
            : prev
        );
        const msg = formatTemplate(t.sos.msgGpsCaptured, { lat, lng, acc });
        setFeedback(msg);
        notify(msg, "info");
      },
      () => {
        window.clearTimeout(timer);
        if (gpsRequestIdRef.current !== reqId) return;
        setGpsStatus("MANUAL_APPROX");
        setLatitude(null);
        setLongitude(null);
        setAccuracy(null);
        setError(t.sos.errGpsDenied);
      },
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
    );
  };

  const triggerSos = async (alertType: "SOS_NOW" | "HELP_ALERT") => {
    if (!disclosureAck) {
      setError(t.sos.errDisclosure);
      return;
    }
    setBusy(true);
    setError(null);
    setFeedback(null);
    setEndedNotice(null);

    const effectiveMode =
      gpsStatus === "GPS"
        ? "GPS"
        : gpsStatus === "OFFLINE_GUIDANCE"
        ? "OFFLINE_GUIDANCE"
        : latitude !== null && longitude !== null
        ? "GPS"
        : "MANUAL_APPROX";

    try {
      const res = await fetch("/api/sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alertType,
          gpsFallbackMode: effectiveMode,
          latitude: effectiveMode === "GPS" ? latitude : null,
          longitude: effectiveMode === "GPS" ? longitude : null,
          locationAccuracy: effectiveMode === "GPS" ? accuracy : null,
          locationLabel,
        }),
      });
      const data = (await res.json()) as { error?: string; session?: SosItem };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }
      const msg = formatTemplate(t.sos.msgDispatched, {
        type: alertType === "SOS_NOW" ? t.sos.sosNowTitle : t.sos.helpAlertTitle,
        count: data.session?.dispatchedCount ?? 0,
      });
      setFeedback(msg);
      notify(msg, "success");
      await fetchSessions();
    } catch {
      setError(t.sos.errNetFallback);
    } finally {
      setBusy(false);
    }
  };

  const activeSession = sessions.find(
    (s) => !TERMINAL_SOS_STATUSES.has(s.status)
  );

  // Continuous live GPS breadcrumb streaming while an active GPS SOS is open
  // (or silently in the background after a Duress PIN until server returns 409)
  const trackingSessionId =
    activeSession && activeSession.gpsFallbackMode === "GPS"
      ? activeSession.id
      : silentTrailSessionId;

  useEffect(() => {
    if (
      !trackingSessionId ||
      typeof navigator === "undefined" ||
      !navigator.geolocation
    ) {
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastLivePushAtRef.current < 10_000) return;
        lastLivePushAtRef.current = now;
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        const acc = Math.round(pos.coords.accuracy);
        void fetch(`/api/sos/${trackingSessionId}/location`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            latitude: lat,
            longitude: lng,
            locationAccuracy: acc,
          }),
        })
          .then((res) => {
            if (res.status === 409 || res.status === 404 || res.status === 403) {
              setSilentTrailSessionId((prev) =>
                prev === trackingSessionId ? null : prev
              );
            }
          })
          .catch(() => {});
      },
      () => {
        // Silently preserve last-known coordinates on server if GPS drops
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [trackingSessionId]);

  const handleToggleNearbyQuick = async () => {
    if (!user) return;
    setTogglingNearby(true);
    try {
      const nextEnabled = !user.nearbyAlertsEnabled;
      const res = await fetch("/api/user/safety", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nearbyAlertsEnabled: nextEnabled,
          ...(nextEnabled
            ? {
                nearbyBaseLat: latitude ?? -6.2,
                nearbyBaseLng: longitude ?? 106.8167,
                nearbyRadiusKm: 3,
              }
            : {}),
        }),
      });
      if (res.ok) {
        await refreshAuth();
        await fetchSessions();
        notify(
          nextEnabled
            ? locale === "id"
              ? "Siaga Komunitas Terdekat diaktifkan (radius 3 km)."
              : "Nearby Community Alerts enabled (3 km radius)."
            : locale === "id"
            ? "Siaga Komunitas Terdekat dinonaktifkan."
            : "Nearby Community Alerts disabled.",
          "success"
        );
      }
    } finally {
      setTogglingNearby(false);
    }
  };

  const handleTransition = async (
    sosId: string,
    nextStatus: "RESOLVED" | "CANCELLED" | "ESCALATED",
    pin?: string
  ) => {
    if (
      user?.hasSafePin &&
      (nextStatus === "RESOLVED" || nextStatus === "CANCELLED") &&
      !pin
    ) {
      setPendingPinAction({ sosId, nextStatus });
      setPinInput("");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sos/${sosId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nextStatus,
          ...(pin ? { pin } : {}),
          reason:
            nextStatus === "CANCELLED"
              ? "Cancelled by requester"
              : nextStatus === "RESOLVED"
              ? "Requester confirmed safe"
              : "Escalated to institutional staff",
        }),
      });
      const data = (await res.json()) as { error?: string; session?: SosItem };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }
      setPendingPinAction(null);
      setPinInput("");
      if (nextStatus === "RESOLVED" || nextStatus === "CANCELLED") {
        if (pin) {
          // Arm silent background GPS check: stops immediately on 409 if Safe PIN,
          // keeps streaming silently if Duress PIN was entered under coercion.
          setSilentTrailSessionId(sosId);
        }
        const displayStatus = data.session?.status ?? nextStatus;
        const msg = formatTemplate(t.sos.msgEnded, {
          status: t.enums.sosStatus[displayStatus] ?? displayStatus,
          time: new Date().toLocaleTimeString(),
        });
        setEndedNotice(msg);
        setFeedback(null);
        if (!data.session?.silentMode) {
          notify(msg, "success");
        }
      } else {
        setFeedback(
          formatTemplate(t.sos.msgUpdated, {
            status: t.enums.sosStatus[nextStatus] ?? nextStatus,
          })
        );
      }
      await fetchSessions();
    } finally {
      setBusy(false);
    }
  };

  const handleReportAbuse = async (sosId: string) => {
    if (abuseReason.trim().length < 5) {
      setError(t.sos.errAbuseLength);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/sos/${sosId}/abuse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: "RESPONDER", reason: abuseReason }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? t.common.networkError);
        return;
      }
      setAbuseTargetId(null);
      setAbuseReason("");
      setFeedback(t.sos.msgAbuseLogged);
      notify(t.sos.msgAbuseLogged, "success");
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return <PageSkeleton title={t.common.loadingWorkspace} cards={2} />;
  }

  const stageStep = !activeSession
    ? 0
    : activeSession.status === "ACCEPTED"
    ? 3
    : activeSession.status === "ASSISTANCE_IN_PROGRESS"
    ? 4
    : 2;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Direct Emergency Strip */}
      <div className="g-page-head relative overflow-hidden border-red-300 bg-red-50/80 p-5 sm:p-6">
        <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-red-600" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
              <PhoneCall className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold leading-tight text-red-950 sm:text-3xl">
                {t.sos.headerTitle}
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-red-900/80">
                {t.sos.headerDesc}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {t.support.contacts.slice(0, 3).map((c) => {
              const telNumber = c.number.split("/")[0].trim();
              return (
                <a
                  key={c.number}
                  href={`tel:${telNumber}`}
                  className="rounded-lg border border-red-300 bg-white/70 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-red-800 transition hover:bg-white"
                >
                  {c.label}: <span className="font-mono">{c.number}</span>
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {isOffline && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
              <div>
                <p className="text-sm font-bold text-amber-950">
                  {locale === "id"
                    ? "Koneksi internet terputus (Mode Offline)"
                    : "Internet connection lost (Offline Mode)"}
                </p>
                <p className="mt-1 max-w-2xl">
                  {locale === "id"
                    ? "Pengiriman SOS online membutuhkan data atau Wi-Fi, namun panggilan seluler darurat tetap bisa dilakukan tanpa kuota. Jika Timer Check-In keselamatan sudah aktif sebelumnya, server tetap memicu SOS otomatis bila melewati batas waktu."
                    : "Online SOS dispatch requires mobile data or Wi-Fi, but cellular emergency calls still work without data. If a Safety Check-In timer is already running, the server will still escalate automatically when overdue."}
                </p>
              </div>
            </div>
            <a
              href="/offline-emergency.html"
              className="inline-flex min-h-10 items-center rounded-xl border border-amber-400 bg-white px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
            >
              {locale === "id" ? "Buka Halaman Darurat Offline" : "Open Offline Emergency Page"}
            </a>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {t.support.contacts.map((c) => {
              const telNumber = c.number.split("/")[0].trim();
              return (
                <a
                  key={`offline-${c.number}`}
                  href={`tel:${telNumber}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  {c.label}: {c.number}
                </a>
              );
            })}
          </div>
        </div>
      )}

      {!user ? (
        <div className="g-card p-8 text-center">
          <span className="g-icon-chip mx-auto">
            <Lock className="h-5 w-5" />
          </span>
          <h2 className="mt-3 font-display text-2xl font-semibold text-slate-950">
            {t.sos.signInTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-slate-600">
            {t.sos.signInDesc}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-teal-800 px-5 py-3 text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:bg-teal-900"
            >
              {t.nav.signIn}
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-700 transition hover:bg-slate-50"
            >
              {t.nav.createAccount}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
              >
                {error}
              </motion.div>
            )}
            {feedback && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900"
              >
                {feedback}
              </motion.div>
            )}
            {endedNotice && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-xs font-semibold text-emerald-950"
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{endedNotice}</span>
              </motion.div>
            )}
            {quickTriggerBanner && !activeSession && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950"
              >
                <span>
                  {locale === "id"
                    ? "Mode Pintasan Cepat PWA aktif — centang persetujuan privasi lalu tekan SOS NOW, atau buka Mode Kamuflase 5x Ketuk di bawah."
                    : "PWA Quick SOS shortcut active — confirm privacy notice and press SOS NOW, or open 5-Tap Camouflage Mode below."}
                </span>
                <button
                  type="button"
                  onClick={() => setQuickTriggerBanner(false)}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900"
                >
                  {t.common.close}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {activeSession ? (
            <motion.section
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border-2 border-red-300 bg-white p-5 shadow-md sm:p-6"
            >
              {/* Animated 4-Stage Progress Bar */}
              <div className="mb-5 space-y-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: `${(stageStep / 4) * 100}%` }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-teal-700"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {t.sos.activeStages.map((label, idx) => {
                    const done = stageStep >= idx + 1;
                    return (
                      <div
                        key={label}
                        className={`rounded-xl border px-2.5 py-2 text-center text-[11px] font-bold transition ${
                          done
                            ? "border-teal-600 bg-teal-50 text-teal-950"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                        }`}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        activeSession.alertType === "SOS_NOW"
                          ? "animate-sos-beacon bg-red-600 text-white"
                          : "bg-amber-600 text-white"
                      }`}
                    >
                      <Radio className="h-3.5 w-3.5" />
                      {activeSession.alertType === "SOS_NOW"
                        ? t.sos.activeSosNow
                        : t.sos.activeHelpAlert}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      {t.sos.sseLabel}{" "}
                      {sseConnected
                        ? t.sos.sseConnected
                        : t.sos.sseReconnecting}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl font-semibold text-slate-900">
                    {t.sos.statusPrefix}{" "}
                    {t.enums.sosStatus[activeSession.status] ??
                      activeSession.status}
                  </h2>
                  <p className="text-xs text-slate-700">
                    {t.enums.sosStatusExplain[activeSession.status] ?? ""}
                  </p>
                  <p className="text-xs text-slate-500">
                    {t.sos.modePrefix}{" "}
                    <code>
                      {activeSession.gpsFallbackMode === "OFFLINE_GUIDANCE"
                        ? t.sos.modeOffline
                        : activeSession.gpsFallbackMode === "MANUAL_APPROX"
                        ? t.sos.modeManual
                        : t.sos.modeReadyGps}
                    </code>{" "}
                    &bull; {t.sos.locationPrefix}{" "}
                    {activeSession.locationLabel || t.sos.notProvided} &bull;{" "}
                    {t.sos.dispatchedTo}{" "}
                    <strong>{activeSession.dispatchedCount}</strong>{" "}
                    {t.sos.verifiedRespondersWord}
                  </p>

                  {activeSession.acceptedByResponderName && (
                    <motion.div
                      role="status"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-950"
                    >
                      <CheckCircle2 className="h-4 w-4 text-teal-700" />
                      {formatTemplate(t.sos.acceptedBanner, {
                        name: activeSession.acceptedByResponderName,
                      })}
                    </motion.div>
                  )}

                  {typeof activeSession.communityHelpersCount === "number" &&
                    activeSession.communityHelpersCount > 0 && (
                      <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-950">
                        <Users className="h-3.5 w-3.5 text-sky-700" />
                        {locale === "id"
                          ? `${activeSession.communityHelpersCount} anggota komunitas terdekat sedang siaga membantu`
                          : `${activeSession.communityHelpersCount} nearby community member(s) are standing by to help`}
                      </div>
                    )}

                  {activeSession.status === "UNANSWERED" && (
                    <div
                      role="status"
                      className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950"
                    >
                      {t.sos.unansweredBanner}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleTransition(activeSession.id, "RESOLVED")
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-900 active:scale-[0.98]"
                  >
                    <CheckCircle2 className="h-4 w-4" /> {t.sos.btnResolve}
                  </button>
                  {activeSession.status !== "ESCALATED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleTransition(activeSession.id, "ESCALATED")
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <ShieldAlert className="h-4 w-4" /> {t.sos.btnEscalate}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleTransition(activeSession.id, "CANCELLED")
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <XCircle className="h-4 w-4" /> {t.sos.btnCancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbuseTargetId(activeSession.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Flag className="h-3.5 w-3.5" /> {t.sos.btnAbuse}
                  </button>
                </div>
              </div>

              {pendingPinAction && pendingPinAction.sosId === activeSession.id && (
                <div className="mt-4 rounded-2xl border border-slate-300 bg-slate-50 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <KeyRound className="h-4 w-4 text-teal-700" />
                    {locale === "id"
                      ? "Masukkan PIN Keamanan untuk menghentikan SOS"
                      : "Enter your Safety PIN to end this SOS session"}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                      placeholder="••••"
                      className="w-36 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy || pinInput.length < 4}
                      onClick={() =>
                        handleTransition(
                          pendingPinAction.sosId,
                          pendingPinAction.nextStatus,
                          pinInput
                        )
                      }
                      className="rounded-xl bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-50"
                    >
                      {locale === "id" ? "Konfirmasi" : "Confirm"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingPinAction(null);
                        setPinInput("");
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      {t.common.close}
                    </button>
                  </div>
                </div>
              )}

              {activeSession.latitude !== null &&
                activeSession.longitude !== null && (
                  <div className="mt-5">
                    <ScopedSosMap
                      latitude={activeSession.latitude}
                      longitude={activeSession.longitude}
                      accuracyMeters={activeSession.locationAccuracy}
                      label={activeSession.locationLabel}
                      alertType={activeSession.alertType}
                      trail={activeSession.locationTrail}
                    />
                  </div>
                )}

              <ExpandableSection open={abuseTargetId === activeSession.id}>
                <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                  <p className="text-xs font-bold text-red-900">
                    {t.sos.abuseFormTitle}
                  </p>
                  <textarea
                    rows={2}
                    value={abuseReason}
                    onChange={(e) => setAbuseReason(e.target.value)}
                    placeholder={t.sos.abusePlaceholder}
                    className="mt-2 w-full rounded-xl border border-red-200 bg-white p-2.5 text-xs"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReportAbuse(activeSession.id)}
                      className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {t.sos.abuseSubmit}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAbuseTargetId(null)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      {t.common.close}
                    </button>
                  </div>
                </div>
              </ExpandableSection>
            </motion.section>
          ) : (
            <section id="sos-trigger-console" className="grid gap-6 lg:grid-cols-12">
              <div className="g-card space-y-4 p-5 sm:p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="g-eyebrow text-[10px] text-teal-800">
                      {t.sos.step1Label}
                    </span>
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      {t.sos.step1Title}
                    </h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-800">
                    {gpsStatus === "OFFLINE_GUIDANCE"
                      ? t.sos.modeOffline
                      : latitude !== null && longitude !== null
                      ? t.sos.modeReadyGps
                      : t.sos.modeManual}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">
                  {t.sos.step1Desc}
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={requestBrowserGps}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-950 transition hover:bg-teal-100 active:scale-[0.98]"
                  >
                    <LocateFixed className="h-4 w-4" />
                    {gpsStatus === "CAPTURING"
                      ? t.sos.btnCapturingGps
                      : t.sos.btnUseGps}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gpsRequestIdRef.current++;
                      setGpsStatus("MANUAL_APPROX");
                      setLatitude(null);
                      setLongitude(null);
                      setAccuracy(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      gpsStatus === "MANUAL_APPROX"
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <MapPinOff className="h-4 w-4" /> {t.sos.btnManualLandmark}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gpsRequestIdRef.current++;
                      setGpsStatus("OFFLINE_GUIDANCE");
                      setLatitude(null);
                      setLongitude(null);
                      setAccuracy(null);
                      setLocationLabel("Offline / Direct Hotline Fallback");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      gpsStatus === "OFFLINE_GUIDANCE"
                        ? "border-amber-700 bg-amber-600 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <PhoneCall className="h-4 w-4" /> {t.sos.btnOfflineMode}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gpsRequestIdRef.current++;
                      setGpsStatus("GPS");
                      setLatitude(-6.2);
                      setLongitude(106.8167);
                      setAccuracy(25);
                      setLocationLabel("North Campus Courtyard (Demo GPS)");
                      setError(null);
                      setFeedback(t.sos.msgDemoRestored);
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {t.sos.btnResetDemo}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.sos.landmarkLabel}
                  </label>
                  <input
                    type="text"
                    value={locationLabel}
                    onChange={(e) => setLocationLabel(e.target.value)}
                    placeholder={t.sos.landmarkPlaceholder}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs"
                  />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowCoordsEditor((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition ${
                        showCoordsEditor ? "rotate-180" : ""
                      }`}
                    />
                    {showCoordsEditor
                      ? t.sos.toggleCoordsHide
                      : t.sos.toggleCoordsShow}
                  </button>
                  <ExpandableSection open={showCoordsEditor}>
                    <div className="mt-2 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">
                          {t.sos.latLabel}
                        </label>
                        <input
                          type="number"
                          step="0.0001"
                          value={latitude ?? ""}
                          onChange={(e) =>
                            setLatitude(
                              e.target.value ? Number(e.target.value) : null
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">
                          {t.sos.lngLabel}
                        </label>
                        <input
                          type="number"
                          step="0.0001"
                          value={longitude ?? ""}
                          onChange={(e) =>
                            setLongitude(
                              e.target.value ? Number(e.target.value) : null
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </ExpandableSection>
                </div>

                <label className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
                  <input
                    type="checkbox"
                    checked={disclosureAck}
                    onChange={(e) => setDisclosureAck(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>
                    <strong>{t.sos.privacyCheckStrong}</strong>{" "}
                    {t.sos.privacyCheckBody}
                  </span>
                </label>

                <p className="text-[11px] text-slate-500">
                  {t.sos.sseLabel}{" "}
                  <span
                    className={`font-semibold ${
                      sseConnected ? "text-teal-700" : "text-amber-700"
                    }`}
                  >
                    {sseConnected ? t.sos.sseConnected : t.sos.sseConnecting}
                  </span>
                </p>
              </div>

              <div className="g-card flex flex-col justify-between space-y-4 p-5 sm:p-6 lg:col-span-5">
                <div className="space-y-3">
                  <div>
                    <span className="g-eyebrow text-[10px] text-slate-500">
                      {t.sos.step2Label}
                    </span>
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      {t.sos.step2Title}
                    </h2>
                  </div>

                  {/* Immediate zero-delay emergency dispatch */}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => triggerSos("SOS_NOW")}
                    className="w-full rounded-2xl border-2 border-red-700 bg-red-600 p-4 text-left text-white shadow-sm transition hover:bg-red-700 active:scale-[0.99] disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-base font-extrabold">
                        <AlertTriangle className="h-5 w-5" />{" "}
                        {t.sos.sosNowTitle}
                      </span>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">
                        {t.sos.sosNowBadge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-red-50">
                      {t.sos.sosNowDesc}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => triggerSos("HELP_ALERT")}
                    className="w-full rounded-2xl border-2 border-amber-700 bg-amber-600 p-4 text-left text-white shadow-sm transition hover:bg-amber-700 active:scale-[0.99] disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-base font-extrabold">
                        <ShieldAlert className="h-5 w-5" />{" "}
                        {t.sos.helpAlertTitle}
                      </span>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">
                        {t.sos.helpAlertBadge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-amber-50">
                      {t.sos.helpAlertDesc}
                    </p>
                  </button>
                </div>

                <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                  {t.sos.rateLimitNote}
                </p>
              </div>
            </section>
          )}

          {/* Anti-Coercion Protection: Safety Check-In Timer, Camouflage 5-Tap & Shake-to-SOS */}
          <AntiCoercionToolsPanel
            hasSafePin={Boolean(user.hasSafePin)}
            latitude={latitude}
            longitude={longitude}
            locationLabel={locationLabel}
            onSilentSosTriggered={fetchSessions}
          />

          {/* Trusted Contacts Remote Rescue & Nearby Community Alerts (All Members) */}
          <NearbyAndTrustedAlertsPanel
            nearbyAlerts={nearbyAlerts}
            trustedAlerts={trustedAlerts}
            nearbyAlertsEnabled={Boolean(user.nearbyAlertsEnabled)}
            onRefresh={fetchSessions}
            onToggleNearbyQuick={handleToggleNearbyQuick}
            togglingNearby={togglingNearby}
          />

          {/* Session History */}
          <section className="g-card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-teal-700" />
              {t.sos.historyTitle}
            </h2>
            {loading ? (
              <p className="mt-3 text-xs text-slate-500">{t.common.loading}</p>
            ) : sessions.length === 0 ? (
              <p className="mt-3 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
                {t.sos.historyEmpty}
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <span
                        className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          s.alertType === "SOS_NOW"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {s.alertType}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                        {t.enums.sosStatus[s.status] ?? s.status}
                      </span>
                      <p className="mt-1 text-slate-600">
                        {s.locationLabel || s.gpsFallbackMode} &bull;{" "}
                        <strong>
                          {s.locationSharingActive
                            ? t.sos.sharingActive
                            : t.sos.sharingEnded}
                        </strong>
                      </p>
                    </div>
                    <div className="text-right text-[11px] text-slate-500">
                      <p>
                        {new Date(s.createdAt).toLocaleString(
                          locale === "id" ? "id-ID" : "en-US"
                        )}
                      </p>
                      {s.acceptedByResponderName && (
                        <p className="font-semibold text-teal-800">
                          {t.sos.responderPrefix} {s.acceptedByResponderName}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </PageTransition>
  );
}
