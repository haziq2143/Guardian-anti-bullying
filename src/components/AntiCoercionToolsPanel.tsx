"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Info,
  KeyRound,
  ShieldAlert,
  Smartphone,
  Timer,
  Vibrate,
  X,
} from "lucide-react";
import { usePreferences } from "./PreferencesProvider";

interface ActiveCheckIn {
  id: string;
  dueAt: string;
  note: string;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
}

interface AntiCoercionToolsPanelProps {
  hasSafePin: boolean;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string;
  onSilentSosTriggered: () => Promise<void> | void;
}

export function AntiCoercionToolsPanel({
  hasSafePin,
  latitude,
  longitude,
  locationLabel,
  onSilentSosTriggered,
}: AntiCoercionToolsPanelProps) {
  const { locale, notify } = usePreferences();
  const isId = locale === "id";

  // Layer 1: Safety Check-In Timer
  const [activeCheckIn, setActiveCheckIn] = useState<ActiveCheckIn | null>(null);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [checkInNote, setCheckInNote] = useState("");
  const [checkInPin, setCheckInPin] = useState("");
  const [showCheckInPinPrompt, setShowCheckInPinPrompt] = useState(false);
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  // Layer 2: Camouflage Study Notes + 5-Tap + Shake-to-SOS
  const [camouflageOpen, setCamouflageOpen] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(false);
  const [showHonestTips, setShowHonestTips] = useState(false);
  const tapTimestampsRef = useRef<number[]>([]);
  const shakeTimestampsRef = useRef<number[]>([]);
  const silentTriggeringRef = useRef(false);

  const loadCheckIn = useCallback(async () => {
    const res = await fetch("/api/sos/check-in", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json().catch(() => null)) as {
      checkIn?: ActiveCheckIn | null;
    } | null;
    setActiveCheckIn(data?.checkIn ?? null);
  }, []);

  useEffect(() => {
    void loadCheckIn();
  }, [loadCheckIn]);

  // Live countdown for active check-in
  useEffect(() => {
    if (!activeCheckIn) {
      setRemainingSeconds(null);
      return;
    }
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(activeCheckIn.dueAt).getTime() - Date.now()) / 1000)
      );
      setRemainingSeconds(diff);
      if (diff === 0) {
        void loadCheckIn();
        void onSilentSosTriggered();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeCheckIn, loadCheckIn, onSilentSosTriggered]);

  const fireSilentSos = useCallback(
    async (origin: "5TAP" | "SHAKE") => {
      if (silentTriggeringRef.current) return;
      silentTriggeringRef.current = true;
      try {
        const hasCoords = latitude !== null && longitude !== null;
        await fetch("/api/sos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            alertType: "SOS_NOW",
            gpsFallbackMode: hasCoords ? "GPS" : "MANUAL_APPROX",
            latitude: hasCoords ? latitude : null,
            longitude: hasCoords ? longitude : null,
            locationLabel:
              locationLabel ||
              (origin === "5TAP"
                ? "Discreet Camouflage 5-Tap SOS"
                : "Discreet Shake-to-SOS"),
            silentMode: true,
          }),
        });
        // Zero red flash and zero audio in camouflage mode!
        await onSilentSosTriggered();
      } finally {
        window.setTimeout(() => {
          silentTriggeringRef.current = false;
        }, 4000);
      }
    },
    [latitude, longitude, locationLabel, onSilentSosTriggered]
  );

  // Shake-to-SOS listener (Web DeviceMotionEvent)
  useEffect(() => {
    if (!shakeEnabled || typeof window === "undefined") return;
    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      const magnitude = Math.sqrt(
        (acc.x ?? 0) ** 2 + (acc.y ?? 0) ** 2 + (acc.z ?? 0) ** 2
      );
      if (magnitude > 24) {
        const now = Date.now();
        shakeTimestampsRef.current = shakeTimestampsRef.current
          .filter((t) => now - t < 2000)
          .concat(now);
        if (shakeTimestampsRef.current.length >= 3) {
          shakeTimestampsRef.current = [];
          void fireSilentSos("SHAKE");
        }
      }
    };
    window.addEventListener("devicemotion", handleMotion);
    return () => window.removeEventListener("devicemotion", handleMotion);
  }, [shakeEnabled, fireSilentSos]);

  const handleToggleShake = async () => {
    if (shakeEnabled) {
      setShakeEnabled(false);
      return;
    }
    const motionEvent = window.DeviceMotionEvent as unknown as
      | { requestPermission?: () => Promise<"granted" | "denied"> }
      | undefined;
    if (motionEvent && typeof motionEvent.requestPermission === "function") {
      try {
        const perm = await motionEvent.requestPermission();
        if (perm !== "granted") {
          notify(
            isId
              ? "Izin sensor gerak ditolak browser."
              : "Motion sensor permission denied by browser.",
            "error"
          );
          return;
        }
      } catch {
        // Ignore on unsupported devices
      }
    }
    setShakeEnabled(true);
    notify(
      isId
        ? "Goyang HP 3x cepat saat layar aktif akan memicu SOS senyap."
        : "Shaking your phone 3x rapidly while screen is open triggers silent SOS.",
      "info"
    );
  };

  const handleCamouflageTap = () => {
    const now = Date.now();
    tapTimestampsRef.current = tapTimestampsRef.current
      .filter((t) => now - t < 2500)
      .concat(now);
    if (tapTimestampsRef.current.length >= 5) {
      tapTimestampsRef.current = [];
      void fireSilentSos("5TAP");
    }
  };

  const handleStartCheckIn = async () => {
    setCheckInBusy(true);
    try {
      const res = await fetch("/api/sos/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationMinutes,
          note: checkInNote.trim(),
          latitude,
          longitude,
          locationLabel,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        checkIn?: ActiveCheckIn;
      } | null;
      if (!res.ok) {
        notify(
          data?.error ??
            (isId ? "Gagal memulai Timer Check-In." : "Failed to start Check-In Timer."),
          "error"
        );
        return;
      }
      setActiveCheckIn(data?.checkIn ?? null);
      setCheckInNote("");
      notify(
        isId
          ? `Timer Check-In ${durationMinutes} menit aktif. Jika lewat tanpa konfirmasi, server otomatis memicu SOS.`
          : `${durationMinutes}-minute Safety Check-In active. Server auto-escalates SOS if overdue.`,
        "success"
      );
    } finally {
      setCheckInBusy(false);
    }
  };

  const handleCompleteCheckIn = async (pin?: string) => {
    if (!activeCheckIn) return;
    if (hasSafePin && !pin) {
      setShowCheckInPinPrompt(true);
      return;
    }
    setCheckInBusy(true);
    try {
      const res = await fetch("/api/sos/check-in", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeCheckIn.id,
          action: "COMPLETE",
          ...(pin ? { pin } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        status?: string;
      } | null;
      if (!res.ok) {
        notify(
          data?.error ??
            (isId ? "PIN salah atau gagal menghentikan timer." : "Incorrect PIN or failed to stop timer."),
          "error"
        );
        return;
      }
      setActiveCheckIn(null);
      setCheckInPin("");
      setShowCheckInPinPrompt(false);
      // Even if Duress PIN was used, server responds identically as COMPLETED
      notify(
        isId
          ? "Timer Check-In dihentikan."
          : "Safety Check-In stopped.",
        "success"
      );
      await onSilentSosTriggered();
    } finally {
      setCheckInBusy(false);
    }
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <>
      <section className="grid gap-5 lg:grid-cols-2">
        {/* Layer 1: Safety Check-In Timer (Zero-Touch Dead-Man's Switch) */}
        <div className="g-card space-y-3.5 p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="g-eyebrow text-[10px] text-teal-800">
                {isId
                  ? "Lapis 1 — Zero-Touch (Anti HP Dirampas)"
                  : "Layer 1 — Zero-Touch Dead-Man's Switch"}
              </span>
              <h3 className="mt-1 flex items-center gap-2 font-display text-lg font-semibold text-slate-950">
                <Timer className="h-5 w-5 text-teal-700" />
                {isId ? "Timer Check-In Keselamatan" : "Safety Check-In Timer"}
              </h3>
            </div>
            {activeCheckIn && remainingSeconds !== null && (
              <span className="rounded-xl bg-amber-100 px-3 py-1 font-mono text-sm font-extrabold text-amber-950">
                {formatCountdown(remainingSeconds)}
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            {isId
              ? "Aktifkan SEBELUM bertemu seseorang atau berjalan ke tempat sepi. Jika waktu habis tanpa Anda tekan 'Saya Aman' (dengan PIN Aman jika diatur), server otomatis memicu SOS menggunakan titik GPS terakhir — meski HP sudah mati atau dirampas."
              : "Start BEFORE meeting someone or walking somewhere isolated. If time runs out without confirming safe, the server auto-escalates an SOS from your last coordinates — even if your phone is powered off or taken."}
          </p>

          {activeCheckIn ? (
            <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50/70 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-950">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {isId ? "Timer sedang berjalan" : "Timer running"}
                </span>
                <span>
                  {isId ? "Batas:" : "Due:"}{" "}
                  {new Date(activeCheckIn.dueAt).toLocaleTimeString(
                    isId ? "id-ID" : "en-US"
                  )}
                </span>
              </div>
              {activeCheckIn.note && (
                <p className="text-xs text-slate-700">
                  {isId ? "Catatan:" : "Note:"} {activeCheckIn.note}
                </p>
              )}

              {showCheckInPinPrompt ? (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                  <label className="block text-[11px] font-bold text-slate-700">
                    {isId
                      ? "Masukkan PIN Keamanan (4–6 digit)"
                      : "Enter Safety PIN (4–6 digits)"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={checkInPin}
                      onChange={(e) =>
                        setCheckInPin(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="••••"
                      className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={checkInBusy || checkInPin.length < 4}
                      onClick={() => handleCompleteCheckIn(checkInPin)}
                      className="rounded-lg bg-teal-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-50"
                    >
                      {isId ? "Konfirmasi" : "Confirm"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCheckInPinPrompt(false);
                        setCheckInPin("");
                      }}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      {isId ? "Batal" : "Cancel"}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={checkInBusy}
                  onClick={() => handleCompleteCheckIn()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isId
                    ? "Saya Aman (Hentikan Timer)"
                    : "I Am Safe (Stop Timer)"}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {[5, 10, 15, 30].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurationMinutes(m)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      durationMinutes === m
                        ? "border-teal-800 bg-teal-800 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {m} {isId ? "menit" : "min"}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={checkInNote}
                onChange={(e) => setCheckInNote(e.target.value)}
                placeholder={
                  isId
                    ? "Catatan singkat tujuan (opsional, mis. Pulang lewat gerbang belakang)"
                    : "Optional brief note (e.g., Walking back via rear gate)"
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                disabled={checkInBusy}
                onClick={handleStartCheckIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Timer className="h-4 w-4" />
                {isId
                  ? `Mulai Timer ${durationMinutes} Menit`
                  : `Start ${durationMinutes}-Min Timer`}
              </button>
            </div>
          )}
        </div>

        {/* Layer 2 & 3: Camouflage 5-Tap + Shake-to-SOS + Honest Hardware Boundary */}
        <div className="g-card flex flex-col justify-between space-y-3.5 p-5">
          <div className="space-y-3">
            <div>
              <span className="g-eyebrow text-[10px] text-slate-600">
                {isId
                  ? "Lapis 2 & 3 — Pemicu Senyap & Perlindungan Paksaan"
                  : "Layers 2 & 3 — Discreet Triggers & Coercion Safety"}
              </span>
              <h3 className="mt-1 flex items-center gap-2 font-display text-lg font-semibold text-slate-950">
                <BookOpen className="h-5 w-5 text-teal-700" />
                {isId
                  ? "Mode Kamuflase, Goyang HP & PIN Paksaan"
                  : "Camouflage Mode, Shake-to-SOS & Duress PIN"}
              </h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              {isId
                ? "Buka layar samaran 'Catatan Belajar' saat merasa diawasi. Ketuk 5x cepat di mana saja pada layar samaran untuk mengirim SOS senyap tanpa perubahan tampilan dan tanpa suara."
                : "Open a neutral 'Study Notes' camouflage screen when feeling watched. Tap 5 times rapidly anywhere on it to fire a silent SOS with zero visual flash and zero audio."}
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCamouflageOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-900"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {isId
                  ? "Buka Mode Kamuflase (5x Ketuk)"
                  : "Open Camouflage Mode (5-Tap)"}
              </button>
              <button
                type="button"
                onClick={handleToggleShake}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  shakeEnabled
                    ? "border-amber-700 bg-amber-600 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Vibrate className="h-3.5 w-3.5" />
                {shakeEnabled
                  ? isId
                    ? "Shake-to-SOS: AKTIF"
                    : "Shake-to-SOS: ON"
                  : isId
                  ? "Aktifkan Shake-to-SOS"
                  : "Enable Shake-to-SOS"}
              </button>
              <Link
                href="/settings#safety-pin-settings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {hasSafePin
                  ? isId
                    ? "PIN Aman & Paksaan Aktif"
                    : "Safe & Duress PIN Active"
                  : isId
                  ? "Atur PIN Aman & Paksaan"
                  : "Set Safe & Duress PIN"}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <button
              type="button"
              onClick={() => setShowHonestTips((v) => !v)}
              className="flex w-full items-center justify-between text-left text-[11px] font-bold text-slate-700"
            >
              <span className="flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 text-teal-700" />
                {isId
                  ? "Catatan Jujur: Tombol Volume 5x & Tips SOS Bawaan HP"
                  : "Honest Note: Hardware Volume 5x & Built-In Phone SOS"}
              </span>
              <Info className="h-3.5 w-3.5 text-slate-500" />
            </button>
            {showHonestTips && (
              <div className="mt-2 space-y-1.5 border-t border-slate-200 pt-2 text-[11px] leading-relaxed text-slate-600">
                <p>
                  <strong>
                    {isId ? "Batasan Web Browser:" : "Web Browser Boundary:"}
                  </strong>{" "}
                  {isId
                    ? "Aplikasi web/PWA tidak diizinkan membaca tombol fisik Volume saat layar terkunci (hal ini masuk roadmap Native Android Companion GUARDIAN)."
                    : "Web/PWA apps cannot read hardware Volume buttons while the screen is locked (planned for GUARDIAN Native Android Companion)."}
                </p>
                <p>
                  <strong>
                    {isId ? "Rekomendasi Segera:" : "Immediate Tips:"}
                  </strong>{" "}
                  {isId
                    ? "1) Install GUARDIAN ke layar utama (Add to Home Screen) untuk pintasan Quick SOS 1 ketuk. 2) Aktifkan SOS Darurat bawaan HP (Android/iOS: tekan tombol Power 5x saat layar mati)."
                    : "1) Install GUARDIAN to your home screen (PWA) for the 1-tap Quick SOS shortcut. 2) Enable built-in Android/iOS Emergency SOS (5x Power button while locked)."}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full-screen Camouflage Study Notes Overlay (5x tap anywhere = silent SOS) */}
      {camouflageOpen && (
        <div
          onClick={handleCamouflageTap}
          className="fixed inset-0 z-[120] overflow-y-auto bg-[#faf9f6] p-6 text-slate-800 select-none sm:p-10"
          role="dialog"
          aria-label="Study Notes"
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  {isId ? "Ringkasan Kuliah — Bab 4" : "Lecture Notes — Chapter 4"}
                </p>
                <h2 className="mt-0.5 text-xl font-bold text-slate-900">
                  {isId
                    ? "Etika Pelayanan Publik & Komunikasi Komunitas"
                    : "Public Service Ethics & Community Communication"}
                </h2>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCamouflageOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
                {isId ? "Tutup" : "Close"}
              </button>
            </div>

            <article className="space-y-4 text-sm leading-7 text-slate-700">
              <p>
                {isId
                  ? "1. Prinsip transparansi dan akuntabilitas dalam layanan publik menuntut pencatatan yang rapi, perlindungan data pribadi, serta alur eskalasi yang jelas untuk setiap pengaduan warga."
                  : "1. Transparency and accountability in public services require careful documentation, personal data protection, and clear escalation pathways for every citizen report."}
              </p>
              <p>
                {isId
                  ? "2. Pendekatan berbasis komunitas menekankan kolaborasi antara pengelola lingkungan, relawan terlatih, dan lembaga layanan resmi agar respons berjalan cepat tanpa melampaui kewenangan."
                  : "2. Community-based approaches emphasize collaboration between local coordinators, trained volunteers, and official service institutions so responses remain timely and proportional."}
              </p>
              <p>
                {isId
                  ? "3. Dokumentasi berkala membantu mengidentifikasi pola kendala berulang di wilayah tertentu tanpa memublikasikan data sensitif milik individu pelapor."
                  : "3. Periodic documentation helps identify recurring service gaps across regions without publishing sensitive personal data of individual reporters."}
              </p>
              <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
                <p className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
                  {isId
                    ? "Catatan Pribadi: Ketuk layar 5x cepat dalam 2,5 detik untuk mengirim sinyal senyap."
                    : "Personal Note: Tap screen 5x rapidly within 2.5s to send a silent signal."}
                </p>
              </div>
            </article>
          </div>
        </div>
      )}
    </>
  );
}
