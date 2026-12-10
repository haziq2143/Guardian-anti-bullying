"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, PhoneCall, Users, X } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { usePreferences } from "./PreferencesProvider";
import {
  playSubtleAlertChime,
  sendBrowserNotification,
} from "@/lib/alerts-feedback";

interface BannerTrustedAlert {
  id: string;
  duressActive: boolean;
  requesterName?: string | null;
  relationship: string;
  locationLabel: string;
}

interface BannerNearbyAlert {
  id: string;
  alertType: string;
  approxDistanceText: string;
  coarseAreaLabel: string;
}

export function GlobalEmergencyAlertBanner() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { locale, soundAlertsEnabled, browserNotificationsEnabled } =
    usePreferences();
  const isId = locale === "id";

  const [trustedAlerts, setTrustedAlerts] = useState<BannerTrustedAlert[]>([]);
  const [nearbyAlerts, setNearbyAlerts] = useState<BannerNearbyAlert[]>([]);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  // /sos already renders the full real-time Trusted & Nearby panel and its own SSE stream.
  const disabledOnCurrentRoute = pathname === "/sos";

  const triggerCueIfNew = useCallback(
    (trusted: BannerTrustedAlert[], nearby: BannerNearbyAlert[]) => {
      let hasNewTrusted = false;
      let hasNewDuress = false;
      let hasNewNearby = false;

      for (const a of trusted) {
        const key = `t:${a.id}:${a.duressActive ? "d" : "n"}`;
        if (!notifiedIdsRef.current.has(key)) {
          notifiedIdsRef.current.add(key);
          hasNewTrusted = true;
          if (a.duressActive) hasNewDuress = true;
        }
      }
      for (const a of nearby) {
        const key = `n:${a.id}`;
        if (!notifiedIdsRef.current.has(key)) {
          notifiedIdsRef.current.add(key);
          hasNewNearby = true;
        }
      }

      if (hasNewTrusted || hasNewNearby) {
        if (soundAlertsEnabled) playSubtleAlertChime();
        if (browserNotificationsEnabled) {
          const title = hasNewDuress
            ? isId
              ? "GUARDIAN — DARURAT PAKSAAN (DURESS)"
              : "GUARDIAN — COERCION ALERT (DURESS)"
            : hasNewTrusted
            ? isId
              ? "GUARDIAN — SOS Kontak Tepercaya"
              : "GUARDIAN — Trusted Contact SOS"
            : isId
            ? "GUARDIAN — Siaga Komunitas Terdekat"
            : "GUARDIAN — Nearby Community Alert";
          const body = hasNewDuress
            ? isId
              ? "Kontak tepercaya memasukkan PIN Paksaan. JANGAN hubungi HP korban — buka GUARDIAN untuk koordinat & 112/110."
              : "A trusted contact entered their Duress PIN. Do NOT call their phone — open GUARDIAN for coordinates & 112/110."
            : isId
            ? "Ada sinyal darurat aktif yang membutuhkan perhatian Anda."
            : "An active emergency alert needs your attention.";
          sendBrowserNotification(title, body);
        }
      }
    },
    [browserNotificationsEnabled, isId, soundAlertsEnabled]
  );

  const fetchFallback = useCallback(async () => {
    if (!user || disabledOnCurrentRoute) return;
    const res = await fetch("/api/sos/nearby", { cache: "no-store" }).catch(
      () => null
    );
    if (!res?.ok) return;
    const data = (await res.json().catch(() => null)) as {
      trustedAlerts?: BannerTrustedAlert[];
      nearbyAlerts?: BannerNearbyAlert[];
    } | null;
    const nextTrusted = Array.isArray(data?.trustedAlerts)
      ? data.trustedAlerts
      : [];
    const nextNearby = Array.isArray(data?.nearbyAlerts)
      ? data.nearbyAlerts
      : [];
    setTrustedAlerts(nextTrusted);
    setNearbyAlerts(nextNearby);
    triggerCueIfNew(nextTrusted, nextNearby);
  }, [disabledOnCurrentRoute, triggerCueIfNew, user]);

  useEffect(() => {
    if (!user || disabledOnCurrentRoute) {
      setTrustedAlerts([]);
      setNearbyAlerts([]);
      return;
    }

    const es = new EventSource("/api/sos/stream");
    es.onopen = () => setSseConnected(true);
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          trustedAlerts?: BannerTrustedAlert[];
          nearbyAlerts?: BannerNearbyAlert[];
        };
        const nextTrusted = Array.isArray(payload.trustedAlerts)
          ? payload.trustedAlerts
          : [];
        const nextNearby = Array.isArray(payload.nearbyAlerts)
          ? payload.nearbyAlerts
          : [];
        setTrustedAlerts(nextTrusted);
        setNearbyAlerts(nextNearby);
        setSseConnected(true);
        triggerCueIfNew(nextTrusted, nextNearby);
      } catch {
        // Ignore malformed tick
      }
    };
    es.onerror = () => setSseConnected(false);

    return () => {
      setSseConnected(false);
      es.close();
    };
  }, [disabledOnCurrentRoute, triggerCueIfNew, user]);

  useEffect(() => {
    if (!user || disabledOnCurrentRoute || sseConnected) return;
    void fetchFallback();
    const id = window.setInterval(() => {
      void fetchFallback();
    }, 8000);
    return () => window.clearInterval(id);
  }, [disabledOnCurrentRoute, fetchFallback, sseConnected, user]);

  if (!user || disabledOnCurrentRoute) return null;
  if (trustedAlerts.length === 0 && nearbyAlerts.length === 0) return null;

  const duressAlert = trustedAlerts.find((a) => a.duressActive);
  const topTrusted = duressAlert ?? trustedAlerts[0] ?? null;
  const topNearby = nearbyAlerts[0] ?? null;

  const currentKey = topTrusted
    ? `trusted:${topTrusted.id}:${topTrusted.duressActive ? "duress" : "sos"}`
    : `nearby:${topNearby?.id ?? "none"}`;

  // Never allow dismissing an active Duress alert while it remains active.
  if (!duressAlert && dismissedKey === currentKey) return null;

  if (topTrusted) {
    return (
      <div
        role="alert"
        className={`sticky top-0 z-[70] border-b px-4 py-2.5 text-xs shadow-sm ${
          topTrusted.duressActive
            ? "border-red-800 bg-red-700 text-white"
            : "border-red-300 bg-red-600 text-white"
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <p className="font-semibold leading-snug">
              {topTrusted.duressActive ? (
                <>
                  <strong>
                    {isId
                      ? "DURESS PIN AKTIF:"
                      : "DURESS PIN ACTIVE:"}
                  </strong>{" "}
                  {topTrusted.requesterName || "Kontak Tepercaya"}{" "}
                  {isId
                    ? "memasukkan PIN Paksaan! JANGAN hubungi HP korban — segera buka peta & lapor 112/110."
                    : "entered their Duress PIN! Do NOT call their phone — open live map & call 112/110."}
                </>
              ) : (
                <>
                  <strong>
                    {isId ? "SOS KONTAK TEPERCAYA:" : "TRUSTED CONTACT SOS:"}
                  </strong>{" "}
                  {topTrusted.requesterName || "Kontak Tepercaya"}{" "}
                  {isId
                    ? "membutuhkan bantuan segera."
                    : "needs immediate help."}
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/sos"
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 text-[11px] font-extrabold text-red-800 hover:bg-red-50"
            >
              {isId ? "Buka Peta & Bantu" : "Open Map & Help"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href="tel:112"
              className="inline-flex items-center gap-1 rounded-lg border border-white/40 bg-red-800/60 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-900"
            >
              <PhoneCall className="h-3 w-3" /> 112
            </a>
            {!topTrusted.duressActive && (
              <button
                type="button"
                aria-label="Dismiss banner"
                onClick={() => setDismissedKey(currentKey)}
                className="rounded-md p-1 text-red-100 hover:bg-red-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="sticky top-0 z-[70] border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 shadow-sm"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 shrink-0 text-amber-700" />
          <p className="font-semibold leading-snug">
            <strong>
              {isId ? "Siaga Komunitas Terdekat:" : "Nearby Community Alert:"}
            </strong>{" "}
            {nearbyAlerts.length}{" "}
            {isId
              ? `sinyal darurat aktif di sekitar (${topNearby?.coarseAreaLabel ?? "area terdekat"}, ${topNearby?.approxDistanceText ?? ""}).`
              : `active alert(s) nearby (${topNearby?.coarseAreaLabel ?? "nearby area"}, ${topNearby?.approxDistanceText ?? ""}).`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/sos"
            className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-800"
          >
            {isId ? "Lihat & Siaga Bantu" : "View & Stand By"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            aria-label="Dismiss banner"
            onClick={() => setDismissedKey(currentKey)}
            className="rounded-md p-1 text-amber-800 hover:bg-amber-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
