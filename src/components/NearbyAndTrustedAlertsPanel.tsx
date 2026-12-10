"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardCopy,
  ExternalLink,
  HeartHandshake,
  MapPin,
  PhoneCall,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { usePreferences } from "./PreferencesProvider";

const ScopedSosMap = dynamic(
  () => import("./ScopedSosMap").then((m) => m.ScopedSosMap),
  { ssr: false }
);

export interface NearbyCommunityAlertItem {
  id: string;
  alertType: "SOS_NOW" | "HELP_ALERT";
  status: string;
  approxDistanceMeters: number;
  approxDistanceText: string;
  coarseAreaLabel: string;
  helpersCount: number;
  acknowledgedByMe: boolean;
  myActionType: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface TrustedContactAlertItem {
  id: string;
  alertType: "SOS_NOW" | "HELP_ALERT";
  status: string;
  gpsFallbackMode: string;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  locationAccuracy: number | null;
  locationSharingActive: boolean;
  communityHelpersCount: number;
  duressActive: boolean;
  lastLocationAt: string | null;
  signalStale: boolean;
  locationTrail: { lat: number; lng: number; accuracy: number | null; ts: string }[];
  requesterName?: string | null;
  relationship: string;
  createdAt: string;
  expiresAt: string;
}

interface NearbyAndTrustedAlertsPanelProps {
  nearbyAlerts: NearbyCommunityAlertItem[];
  trustedAlerts: TrustedContactAlertItem[];
  nearbyAlertsEnabled: boolean;
  onRefresh: () => Promise<void> | void;
  onToggleNearbyQuick: () => Promise<void> | void;
  togglingNearby?: boolean;
}

export function NearbyAndTrustedAlertsPanel({
  nearbyAlerts,
  trustedAlerts,
  nearbyAlertsEnabled,
  onRefresh,
  onToggleNearbyQuick,
  togglingNearby = false,
}: NearbyAndTrustedAlertsPanelProps) {
  const { locale, notify } = usePreferences();
  const isId = locale === "id";
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCommunityAck = async (
    sosId: string,
    actionType: "MONITORING" | "CALLED_EMERGENCY"
  ) => {
    setBusyId(`${sosId}:${actionType}`);
    try {
      const res = await fetch(`/api/sos/${sosId}/community-ack`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actionType }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        helpersCount?: number;
      } | null;
      if (!res.ok) {
        notify(
          data?.error ??
            (isId ? "Gagal mengirim status siaga." : "Failed to send standby status."),
          "error"
        );
        return;
      }
      notify(
        actionType === "CALLED_EMERGENCY"
          ? isId
            ? "Tercatat: Anda telah menghubungi layanan darurat 112/110."
            : "Recorded: You contacted emergency services 112/110."
          : isId
          ? "Status siaga dikirim. Pemohon tahu ada anggota komunitas terdekat yang peduli."
          : "Standby status sent. Requester knows nearby community members are alert.",
        "success"
      );
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveTrusted = async (sosId: string) => {
    setBusyId(`resolve:${sosId}`);
    try {
      const res = await fetch(`/api/sos/${sosId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nextStatus: "RESOLVED",
          reason: "Confirmed safe by Trusted Contact",
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        notify(
          data?.error ??
            (isId ? "Gagal menandai sesi aman." : "Failed to mark session safe."),
          "error"
        );
        return;
      }
      notify(
        isId
          ? "Sesi darurat ditandai aman & selesai. Berbagi lokasi dihentikan."
          : "Emergency session marked safe & resolved. Location sharing stopped.",
        "success"
      );
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyDispatchScript = async (alert: TrustedContactAlertItem) => {
    const hasCoords = alert.latitude !== null && alert.longitude !== null;
    const mapsUrl = hasCoords
      ? `https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`
      : "-";
    const lastUpdated = alert.lastLocationAt
      ? new Date(alert.lastLocationAt).toLocaleString(isId ? "id-ID" : "en-US")
      : new Date(alert.createdAt).toLocaleString(isId ? "id-ID" : "en-US");

    const script = isId
      ? [
          `[LAPORAN DARURAT GUARDIAN — ${alert.duressActive ? "DURESS / PAKSAAN AKTIF" : alert.alertType}]`,
          `Nama / Kontak: ${alert.requesterName || "Anggota GUARDIAN"} (${alert.relationship})`,
          `Koordinat GPS Terakhir: ${hasCoords ? `${alert.latitude}, ${alert.longitude}` : "Tidak tersedia"} (akurasi ~${alert.locationAccuracy ?? "?"}m)`,
          `Keterangan Lokasi: ${alert.locationLabel || "-"}`,
          `Link Peta: ${mapsUrl}`,
          `Pembaruan Terakhir: ${lastUpdated}${alert.signalStale ? " [SINYAL TERPUTUS — KOORDINAT TERAKHIR]" : ""}`,
          alert.duressActive
            ? "PERHATIAN: Korban memasukkan PIN Paksaan (sedang ditekan pelaku). MOHON JANGAN menelepon/chat HP korban — segera kirim petugas ke lokasi."
            : "Mohon bantuan petugas ke lokasi tersebut segera.",
        ].join("\n")
      : [
          `[GUARDIAN EMERGENCY REPORT — ${alert.duressActive ? "DURESS / COERCION ACTIVE" : alert.alertType}]`,
          `Person: ${alert.requesterName || "GUARDIAN Member"} (${alert.relationship})`,
          `Last GPS Coordinates: ${hasCoords ? `${alert.latitude}, ${alert.longitude}` : "Unavailable"} (accuracy ~${alert.locationAccuracy ?? "?"}m)`,
          `Landmark: ${alert.locationLabel || "-"}`,
          `Map Link: ${mapsUrl}`,
          `Last Updated: ${lastUpdated}${alert.signalStale ? " [SIGNAL STALE — LAST KNOWN POSITION]" : ""}`,
          alert.duressActive
            ? "CRITICAL: Victim entered Duress PIN under coercion. Do NOT call/message their phone directly — dispatch responders to the coordinates."
            : "Please dispatch emergency assistance to the coordinates above.",
        ].join("\n");

    try {
      await navigator.clipboard.writeText(script);
      setCopiedId(alert.id);
      notify(
        isId
          ? "Skrip laporan 110/112 disalin ke clipboard."
          : "110/112 dispatch script copied to clipboard.",
        "success"
      );
      window.setTimeout(() => setCopiedId((prev) => (prev === alert.id ? null : prev)), 2500);
    } catch {
      notify(
        isId ? "Gagal menyalin otomatis. Salin koordinat secara manual." : "Clipboard copy failed.",
        "error"
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Trusted Contacts Remote Rescue Panel (shown whenever a trusted person has an active SOS) */}
      {trustedAlerts.length > 0 && (
        <section className="rounded-3xl border-2 border-red-400 bg-white p-5 shadow-md sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-red-900">
                <HeartHandshake className="h-3.5 w-3.5" />
                {isId
                  ? "Kontak Tepercaya — Bantuan Jarak Jauh"
                  : "Trusted Contact — Remote Rescue"}
              </span>
              <h2 className="mt-2 font-display text-xl font-semibold text-slate-950">
                {isId
                  ? "Orang yang Memercayai Anda Membutuhkan Bantuan Segera"
                  : "Someone Who Trusts You Needs Immediate Help"}
              </h2>
            </div>
            <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
              {trustedAlerts.length} {isId ? "Aktif" : "Active"}
            </span>
          </div>

          <div className="mt-4 space-y-5">
            {trustedAlerts.map((alert) => {
              const hasCoords =
                alert.latitude !== null && alert.longitude !== null;
              const mapsUrl = hasCoords
                ? `https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`
                : null;
              const policeUrl = hasCoords
                ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `police station near ${alert.latitude},${alert.longitude}`
                  )}`
                : null;
              const hospitalUrl = hasCoords
                ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `hospital near ${alert.latitude},${alert.longitude}`
                  )}`
                : null;

              return (
                <div
                  key={alert.id}
                  className="rounded-2xl border border-red-200 bg-red-50/40 p-4 sm:p-5"
                >
                  {alert.duressActive && (
                    <div
                      role="alert"
                      className="mb-4 rounded-2xl border-2 border-red-700 bg-red-600 p-4 text-xs text-white shadow-sm"
                    >
                      <p className="flex items-center gap-1.5 font-extrabold uppercase tracking-wide">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        {isId
                          ? "PERINGATAN PAKSAAN (DURESS PIN AKTIF)"
                          : "COERCION ALERT (DURESS PIN ACTIVE)"}
                      </p>
                      <p className="mt-1 leading-relaxed text-red-50">
                        {isId
                          ? "Korban memasukkan PIN Paksaan. Layar HP korban dan feed warga sekitar sengaja disamarkan seperti batal agar pelaku tidak curiga. JANGAN menelepon atau mengirim pesan ke HP korban — segera hubungi 112 / 110 dengan koordinat di bawah!"
                          : "The requester entered their Duress PIN. Their phone screen and nearby public alerts appear cancelled so the perpetrator is not alerted. Do NOT call or text their phone — call 112 / 110 with the coordinates below!"}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-950">
                          {alert.requesterName || "GUARDIAN Member"}
                        </span>
                        <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          {alert.relationship}
                        </span>
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-800">
                          {alert.status}
                        </span>
                        {alert.signalStale && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-950">
                            {isId
                              ? "Sinyal terputus — lokasi terakhir tersimpan"
                              : "Signal stale — last known GPS preserved"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700">
                        <MapPin className="mr-1 inline h-3.5 w-3.5 text-red-600" />
                        {alert.locationLabel || alert.gpsFallbackMode}
                        {hasCoords && (
                          <span className="ml-2 font-mono text-[11px] text-slate-600">
                            ({alert.latitude}, {alert.longitude}
                            {alert.locationAccuracy
                              ? `, ±${Math.round(alert.locationAccuracy)}m`
                              : ""}
                            )
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {isId ? "Jejak titik GPS:" : "GPS breadcrumb points:"}{" "}
                        <strong>{alert.locationTrail.length}</strong> &bull;{" "}
                        {isId ? "Pembaruan terakhir:" : "Last update:"}{" "}
                        {new Date(
                          alert.lastLocationAt || alert.createdAt
                        ).toLocaleTimeString(isId ? "id-ID" : "en-US")}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === `resolve:${alert.id}`}
                      onClick={() => handleResolveTrusted(alert.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-teal-900 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isId ? "Tandai Aman / Selesai" : "Mark Safe / Resolved"}
                    </button>
                  </div>

                  {/* Remote Rescue Action Card (Anak Rantau) */}
                  <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-700">
                      {isId
                        ? "Aksi Bantuan Jarak Jauh (Meski Beda Kota / Rantau)"
                        : "Remote Rescue Actions (Works From Any City)"}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {isId ? "Buka Google Maps" : "Open Google Maps"}
                        </a>
                      )}
                      {policeUrl && (
                        <a
                          href={policeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-950 hover:bg-sky-100"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {isId
                            ? "Polsek Terdekat dari Korban"
                            : "Nearest Police to Victim"}
                        </a>
                      )}
                      {hospitalUrl && (
                        <a
                          href={hospitalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950 hover:bg-emerald-100"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          {isId
                            ? "RS / IGD Terdekat dari Korban"
                            : "Nearest Hospital to Victim"}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopyDispatchScript(alert)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
                      >
                        {copiedId === alert.id ? (
                          <ClipboardCheck className="h-3.5 w-3.5" />
                        ) : (
                          <ClipboardCopy className="h-3.5 w-3.5" />
                        )}
                        {isId
                          ? "Salin Skrip Laporan 110/112"
                          : "Copy 110/112 Report Script"}
                      </button>
                      <a
                        href="tel:112"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
                      >
                        <PhoneCall className="h-3.5 w-3.5" />
                        {isId ? "Hubungi 112" : "Call 112"}
                      </a>
                    </div>
                  </div>

                  {hasCoords && (
                    <div className="mt-4">
                      <ScopedSosMap
                        latitude={alert.latitude!}
                        longitude={alert.longitude!}
                        accuracyMeters={alert.locationAccuracy}
                        label={alert.locationLabel}
                        alertType={alert.alertType}
                        trail={alert.locationTrail}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Nearby Community Alerts (Open to ALL regular members — zero special role required!) */}
      <section className="g-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="g-eyebrow text-[10px] text-teal-800">
              {isId
                ? "Siaga Komunitas Terdekat — Semua Anggota"
                : "Nearby Community Alerts — All Members"}
            </span>
            <h2 className="mt-1 flex items-center gap-2 font-display text-lg font-semibold text-slate-950">
              <Users className="h-5 w-5 text-teal-700" />
              {isId
                ? "Bantu Anggota di Sekitar Anda Tanpa Perlu Role Khusus"
                : "Support Nearby Members Without a Special Role"}
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
              {isId
                ? "Siapa pun yang mengaktifkan Siaga Sekitar menerima peringatan area kasar dan estimasi jarak (tanpa nama atau titik GPS presisi korban demi melindungi privasi & mencegah penyalahgunaan)."
                : "Any member who opts in receives coarse area and approximate distance alerts (never victim identity or exact GPS coordinates, preventing stalking or misuse)."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={togglingNearby}
              onClick={() => onToggleNearbyQuick()}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                nearbyAlertsEnabled
                  ? "bg-teal-800 text-white hover:bg-teal-900"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {nearbyAlertsEnabled
                ? isId
                  ? "Siaga Sekitar: AKTIF"
                  : "Nearby Alerts: ON"
                : isId
                ? "Aktifkan Siaga Sekitar"
                : "Enable Nearby Alerts"}
            </button>
            <Link
              href="/settings#trusted-contacts-settings"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {isId ? "Atur Radius & Kontak" : "Radius & Contacts"}
            </Link>
          </div>
        </div>

        {!nearbyAlertsEnabled ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            {isId
              ? "Mode Siaga Sekitar Anda sedang nonaktif. Klik 'Aktifkan Siaga Sekitar' di atas atau atur titik area & radius (0,5–15 km) di Pengaturan untuk menerima sinyal darurat komunitas terdekat."
              : "Nearby Community Alerts are currently off. Click 'Enable Nearby Alerts' above or set your base area & radius (0.5–15 km) in Settings to help protect people nearby."}
          </div>
        ) : nearbyAlerts.length === 0 ? (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              {isId
                ? "Tidak ada sinyal SOS aktif di dalam radius siaga Anda saat ini."
                : "No active SOS alerts within your nearby radius right now."}
            </span>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {nearbyAlerts.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-amber-300 bg-amber-50/50 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
                          item.alertType === "SOS_NOW"
                            ? "bg-red-600"
                            : "bg-amber-600"
                        }`}
                      >
                        {item.alertType === "SOS_NOW"
                          ? isId
                            ? "SOS DARURAT"
                            : "URGENT SOS"
                          : isId
                          ? "BUTUH BANTUAN"
                          : "HELP ALERT"}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
                        {item.approxDistanceText}
                      </span>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-900">
                        {item.helpersCount}{" "}
                        {isId ? "warga siaga" : "members alert"}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {isId ? "Area Perkiraan:" : "Approximate Area:"}{" "}
                      {item.coarseAreaLabel}
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-600">
                      {isId
                        ? "Prinsip Saksi Aman (3D): Alihkan perhatian dari jarak aman, Delegasikan ke petugas keamanan / 112 / 110, atau Dokumentasikan secara aman. Jangan menghadapi pelaku sendirian."
                        : "Safe Bystander (3D): Distract safely from a distance, Delegate to security / 112 / 110, or Document safely. Never confront a perpetrator alone."}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === `${item.id}:MONITORING`}
                      onClick={() => handleCommunityAck(item.id, "MONITORING")}
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        item.acknowledgedByMe && item.myActionType === "MONITORING"
                          ? "bg-teal-800 text-white"
                          : "border border-teal-300 bg-white text-teal-900 hover:bg-teal-50"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {item.acknowledgedByMe && item.myActionType === "MONITORING"
                        ? isId
                          ? "Anda Sedang Siaga"
                          : "You Are Alert"
                        : isId
                        ? "Saya Siaga Membantu"
                        : "I Am Ready to Help"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `${item.id}:CALLED_EMERGENCY`}
                      onClick={() =>
                        handleCommunityAck(item.id, "CALLED_EMERGENCY")
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-900 hover:bg-red-100"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      {isId ? "Sudah Lapor 112/110" : "Called 112/110"}
                    </button>
                    <a
                      href="tel:112"
                      className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
                    >
                      112
                    </a>
                    <Link
                      href="/report"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {isId ? "Catat Saksi" : "Witness Report"}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
