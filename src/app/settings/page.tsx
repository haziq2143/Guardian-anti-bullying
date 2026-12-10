"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Accessibility,
  Bell,
  CheckCircle2,
  Globe,
  KeyRound,
  LocateFixed,
  LogOut,
  Radio,
  Save,
  Settings,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageTransition } from "@/components/MotionPrimitives";
import { playSubtleAlertChime } from "@/lib/alerts-feedback";
import type { Locale } from "@/lib/i18n/types";

export default function SettingsPage() {
  const { user, logout, refreshUser } = useAuth();
  const {
    locale,
    t,
    reducedMotion,
    soundAlertsEnabled,
    browserNotificationsEnabled,
    updatePreferences,
    notify,
  } = usePreferences();
  const router = useRouter();

  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>("default");
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [profileName, setProfileName] = useState(user?.name ?? "");
  const [profileError, setProfileError] = useState("");
  const isId = locale === "id";

  // Personal anti-coercion PINs, Trusted Contacts, & Nearby Community Alert state
  const [hasSafePin, setHasSafePin] = useState(false);
  const [hasDuressPin, setHasDuressPin] = useState(false);
  const [currentSafePin, setCurrentSafePin] = useState("");
  const [safePinInput, setSafePinInput] = useState("");
  const [duressPinInput, setDuressPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const [nearbyAlertsEnabled, setNearbyAlertsEnabled] = useState(false);
  const [nearbyBaseLat, setNearbyBaseLat] = useState("-6.2000");
  const [nearbyBaseLng, setNearbyBaseLng] = useState("106.8167");
  const [nearbyRadiusKm, setNearbyRadiusKm] = useState("5");
  const [nearbyError, setNearbyError] = useState("");

  const [trustedContacts, setTrustedContacts] = useState<
    {
      id: string;
      relationship: string;
      contactUser: { id: string; name: string; email: string };
    }[]
  >([]);
  const [trustedBy, setTrustedBy] = useState<
    {
      id: string;
      relationship: string;
      owner: { id: string; name: string; email: string };
    }[]
  >([]);
  const [contactEmail, setContactEmail] = useState("");
  const [contactRelationship, setContactRelationship] = useState<
    "FAMILY" | "LOCAL_FRIEND" | "PARTNER" | "OTHER"
  >("FAMILY");
  const [contactError, setContactError] = useState("");

  useEffect(() => {
    setProfileName(user?.name ?? "");
  }, [user?.name]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      fetch("/api/user/safety", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/user/trusted-contacts", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([safetyPayload, contactsPayload]) => {
        if (!active) return;
        if (safetyPayload?.safety) {
          setHasSafePin(Boolean(safetyPayload.safety.hasSafePin));
          setHasDuressPin(Boolean(safetyPayload.safety.hasDuressPin));
          setNearbyAlertsEnabled(Boolean(safetyPayload.safety.nearbyAlertsEnabled));
          if (typeof safetyPayload.safety.nearbyBaseLat === "number") {
            setNearbyBaseLat(String(safetyPayload.safety.nearbyBaseLat));
          }
          if (typeof safetyPayload.safety.nearbyBaseLng === "number") {
            setNearbyBaseLng(String(safetyPayload.safety.nearbyBaseLng));
          }
          if (typeof safetyPayload.safety.nearbyRadiusKm === "number") {
            setNearbyRadiusKm(String(safetyPayload.safety.nearbyRadiusKm));
          }
        }
        if (contactsPayload) {
          setTrustedContacts(contactsPayload.contacts ?? []);
          setTrustedBy(contactsPayload.trustedBy ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifPerm("unsupported");
      return;
    }
    setNotifPerm(Notification.permission);
  }, []);

  const handleLanguageChange = async (nextLocale: Locale) => {
    setSavingKey("lang");
    const result = await updatePreferences({ preferredLanguage: nextLocale });
    setSavingKey(null);
    const nextDict =
      nextLocale === "id"
        ? (await import("@/lib/i18n/id")).id
        : (await import("@/lib/i18n/en")).en;
    const msg =
      result.savedTo === "database"
        ? nextDict.settings.savedDb
        : nextDict.settings.savedGuest;
    setSaveBanner(msg);
    notify(msg, result.ok ? "success" : "error");
  };

  const handleToggle = async (
    key: "reducedMotion" | "soundAlertsEnabled" | "browserNotificationsEnabled",
    value: boolean
  ) => {
    setSavingKey(key);
    const result = await updatePreferences({ [key]: value });
    setSavingKey(null);
    const msg =
      result.savedTo === "database"
        ? t.settings.savedDb
        : t.settings.savedGuest;
    setSaveBanner(msg);
    notify(msg, result.ok ? "success" : "error");
  };

  const handleRequestBrowserNotif = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifPerm("unsupported");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === "granted") {
      await handleToggle("browserNotificationsEnabled", true);
    }
  };

  const handleTestSound = () => {
    playSubtleAlertChime();
    notify(t.settings.soundPlayedToast, "info");
  };

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingKey("profile");
    setProfileError("");
    try {
      const response = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: profileName }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setProfileError(payload.error ?? t.settings.profileError);
        return;
      }
      await refreshUser();
      setSaveBanner(t.settings.profileSaved);
      notify(t.settings.profileSaved, "success");
    } catch {
      setProfileError(t.settings.profileError);
      notify(t.settings.profileError, "error");
    } finally {
      setSavingKey(null);
    }
  };

  const handleSavePins = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPinError("");
    setSavingKey("pins");
    try {
      const res = await fetch("/api/user/safety", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          safePin: safePinInput || undefined,
          duressPin: duressPinInput || undefined,
          currentSafePin: currentSafePin || undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        safety?: { hasSafePin: boolean; hasDuressPin: boolean };
      } | null;
      if (!res.ok || !data?.safety) {
        setPinError(
          data?.error ??
            (isId ? "Gagal menyimpan PIN keselamatan." : "Could not save safety PINs.")
        );
        return;
      }
      setHasSafePin(data.safety.hasSafePin);
      setHasDuressPin(data.safety.hasDuressPin);
      setSafePinInput("");
      setDuressPinInput("");
      setCurrentSafePin("");
      await refreshUser();
      const msg = isId
        ? "Safe PIN & Duress PIN berhasil disimpan (terenkripsi scrypt)."
        : "Safe PIN & Duress PIN saved (scrypt hashed).";
      setSaveBanner(msg);
      notify(msg, "success");
    } finally {
      setSavingKey(null);
    }
  };

  const handleClearPins = async () => {
    setPinError("");
    setSavingKey("clear-pins");
    try {
      const res = await fetch("/api/user/safety", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearPins: true, currentSafePin }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setPinError(
          data?.error ??
            (isId ? "Masukkan Safe PIN saat ini untuk menghapus PIN." : "Enter current Safe PIN to clear PINs.")
        );
        return;
      }
      setHasSafePin(false);
      setHasDuressPin(false);
      setCurrentSafePin("");
      await refreshUser();
      const msg = isId ? "PIN keselamatan dihapus." : "Safety PINs cleared.";
      setSaveBanner(msg);
      notify(msg, "success");
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveNearby = async (nextEnabled?: boolean) => {
    setNearbyError("");
    setSavingKey("nearby");
    const enabled = nextEnabled ?? nearbyAlertsEnabled;
    try {
      const lat = Number(nearbyBaseLat);
      const lng = Number(nearbyBaseLng);
      const radius = Number(nearbyRadiusKm);
      const res = await fetch("/api/user/safety", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nearbyAlertsEnabled: enabled,
          nearbyBaseLat: Number.isFinite(lat) ? lat : null,
          nearbyBaseLng: Number.isFinite(lng) ? lng : null,
          nearbyRadiusKm: Number.isFinite(radius) ? radius : 5,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        safety?: { nearbyAlertsEnabled: boolean };
      } | null;
      if (!res.ok || !data?.safety) {
        setNearbyError(
          data?.error ??
            (isId ? "Gagal menyimpan pengaturan Siaga Sekitar." : "Could not save Nearby Alerts.")
        );
        return;
      }
      setNearbyAlertsEnabled(data.safety.nearbyAlertsEnabled);
      await refreshUser();
      const msg = data.safety.nearbyAlertsEnabled
        ? isId
          ? "Mode Siaga Sekitar aktif. Kamu akan menerima peringatan komunitas terdekat."
          : "Nearby Community Alerts enabled."
        : isId
          ? "Mode Siaga Sekitar dinonaktifkan."
          : "Nearby Community Alerts disabled.";
      setSaveBanner(msg);
      notify(msg, "success");
    } finally {
      setSavingKey(null);
    }
  };

  const captureNearbyGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNearbyBaseLat(pos.coords.latitude.toFixed(5));
        setNearbyBaseLng(pos.coords.longitude.toFixed(5));
        notify(
          isId ? "Koordinat GPS sekitar terisi." : "Nearby GPS coordinates captured.",
          "info"
        );
      },
      () => {
        setNearbyError(
          isId
            ? "GPS browser ditolak. Kamu dapat mengisi koordinat perkiraan secara manual."
            : "Browser GPS unavailable. You can enter approximate coordinates manually."
        );
      },
      { timeout: 4000 }
    );
  };

  const handleAddTrustedContact = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setContactError("");
    setSavingKey("add-contact");
    try {
      const res = await fetch("/api/user/trusted-contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: contactEmail,
          relationship: contactRelationship,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        contact?: {
          id: string;
          relationship: string;
          contactUser: { id: string; name: string; email: string };
        };
      } | null;
      if (!res.ok || !data?.contact) {
        setContactError(
          data?.error ??
            (isId ? "Gagal menambahkan Kontak Tepercaya." : "Unable to add trusted contact.")
        );
        return;
      }
      setTrustedContacts((prev) => [
        ...prev.filter((c) => c.id !== data.contact!.id),
        data.contact!,
      ]);
      setContactEmail("");
      const msg = isId
        ? "Kontak Tepercaya berhasil ditambahkan."
        : "Trusted contact added.";
      setSaveBanner(msg);
      notify(msg, "success");
    } finally {
      setSavingKey(null);
    }
  };

  const handleRemoveTrustedContact = async (id: string, isOptOut = false) => {
    setSavingKey(`del-${id}`);
    try {
      const res = await fetch("/api/user/trusted-contacts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) return;
      if (isOptOut) {
        setTrustedBy((prev) => prev.filter((item) => item.id !== id));
      } else {
        setTrustedContacts((prev) => prev.filter((item) => item.id !== id));
      }
      notify(
        isId ? "Tautan Kontak Tepercaya dihapus." : "Trusted contact removed.",
        "success"
      );
    } finally {
      setSavingKey(null);
    }
  };

  const permLabel =
    notifPerm === "unsupported"
      ? t.settings.notifStatusUnsupported
      : notifPerm === "granted"
      ? t.settings.notifStatusGranted
      : notifPerm === "denied"
      ? t.settings.notifStatusDenied
      : t.settings.notifStatusDefault;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="relative overflow-hidden rounded-2xl bg-[#B9DCEB] px-6 py-7 text-[#426477] shadow-sm sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-[#426477]/10"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#426477]/15 bg-white/55 px-3 py-1.5 text-xs font-semibold text-[#426477]">
              <Settings className="h-4 w-4" />
              {t.settings.badge}
            </div>
            <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {t.settings.title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-700">
              {t.settings.subtitle}
            </p>
          </div>
          <div className="hidden h-16 w-16 items-center justify-center rounded-2xl border border-[#426477]/15 bg-white/55 sm:flex">
            <Settings className="h-7 w-7 text-[#426477]" strokeWidth={1.5} />
          </div>
        </div>

        {saveBanner && (
          <div
            role="status"
            className="relative mt-6 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{saveBanner}</span>
          </div>
        )}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="g-card p-3 lg:sticky lg:top-36">
          <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
            {t.settings.title}
          </p>
          <nav aria-label={t.settings.title} className="grid gap-1">
            {[
              { href: "#language-settings", label: t.settings.langSectionTitle, Icon: Globe },
              { href: "#accessibility-settings", label: t.settings.a11ySectionTitle, Icon: Accessibility },
              { href: "#alert-settings", label: t.settings.notifSectionTitle, Icon: Bell },
              ...(user
                ? [
                    {
                      href: "#safety-pin-settings",
                      label: isId ? "Safe & Duress PIN" : "Safe & Duress PIN",
                      Icon: KeyRound,
                    },
                    {
                      href: "#trusted-contacts-settings",
                      label: isId ? "Kontak Tepercaya & Siaga" : "Trusted Contacts & Nearby",
                      Icon: Users,
                    },
                  ]
                : []),
              { href: "#account-settings", label: t.settings.accountSectionTitle, Icon: UserCheck },
            ].map(({ href, label, Icon }) => (
              <a
                key={href}
                href={href}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-900 focus-visible:bg-teal-50"
              >
                <Icon className="h-4 w-4 shrink-0 text-teal-700" />
                <span>{label}</span>
              </a>
            ))}
          </nav>
          <div className="mt-3 border-t border-slate-200 px-3 pt-3 text-xs leading-relaxed text-slate-500">
            {user ? user.name : t.settings.guestAccountDesc}
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
      <section id="language-settings" className="g-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-teal-700" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {t.settings.langSectionTitle}
            </h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
            {t.settings.currentLangLabel}{" "}
            <span className="text-teal-800">{t.localeNativeName}</span>
          </span>
        </div>

        <p className="text-xs leading-relaxed text-slate-600">
          {t.settings.langSectionDesc}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={savingKey === "lang"}
            onClick={() => void handleLanguageChange("en")}
            className={`rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
              locale === "en"
                ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-200"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                {t.settings.enLabel}
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 ring-1 ring-slate-200">
                EN
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {t.settings.enDesc}
            </p>
          </button>

          <button
            type="button"
            disabled={savingKey === "lang"}
            onClick={() => void handleLanguageChange("id")}
            className={`rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
              locale === "id"
                ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-200"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                {t.settings.idLabel}
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 ring-1 ring-slate-200">
                ID
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {t.settings.idDesc}
            </p>
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          <p className="font-bold text-slate-900">
            {t.settings.previewBannerTitle}
          </p>
          <p className="mt-0.5">{t.settings.previewBannerBody}</p>
        </div>
      </section>

      {/* Accessibility / Reduced Motion */}
      <section id="accessibility-settings" className="g-card space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Accessibility className="h-5 w-5 text-teal-700" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {t.settings.a11ySectionTitle}
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-600">
          {t.settings.a11ySectionDesc}
        </p>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
          <div>
            <span className="block text-xs font-bold text-slate-900">
              {t.settings.reducedMotionLabel}
            </span>
            <span className="mt-0.5 block text-xs text-slate-600">
              {t.settings.reducedMotionDesc}
            </span>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            disabled={savingKey === "reducedMotion"}
            onChange={(e) =>
              void handleToggle("reducedMotion", e.target.checked)
            }
            className="h-5 w-5 shrink-0 accent-teal-700"
          />
        </label>
      </section>

      {/* Alert Notifications (Wired to live SSE & Web Audio) */}
      <section id="alert-settings" className="g-card space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-teal-700" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {t.settings.notifSectionTitle}
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-600">
          {t.settings.notifSectionDesc}
        </p>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <label className="flex flex-1 cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={soundAlertsEnabled}
                onChange={(e) =>
                  void handleToggle("soundAlertsEnabled", e.target.checked)
                }
                className="mt-0.5 h-5 w-5 shrink-0 accent-teal-700"
              />
              <div>
                <span className="block text-xs font-bold text-slate-900">
                  {t.settings.soundAlertsLabel}
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">
                  {t.settings.soundAlertsDesc}
                </span>
              </div>
            </label>
            <button
              type="button"
              onClick={handleTestSound}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Volume2 className="h-3.5 w-3.5 text-teal-700" />
              {t.settings.btnTestSound}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <label className="flex flex-1 cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={browserNotificationsEnabled}
                disabled={notifPerm === "denied" || notifPerm === "unsupported"}
                onChange={(e) =>
                  void handleToggle(
                    "browserNotificationsEnabled",
                    e.target.checked
                  )
                }
                className="mt-0.5 h-5 w-5 shrink-0 accent-teal-700"
              />
              <div>
                <span className="block text-xs font-bold text-slate-900">
                  {t.settings.browserNotifLabel}
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">
                  {t.settings.browserNotifDesc}
                </span>
                <span className="mt-1 block text-[11px] font-semibold text-teal-800">
                  {t.settings.browserNotifStatusLabel} {permLabel}
                </span>
              </div>
            </label>
            {notifPerm === "default" && (
              <button
                type="button"
                onClick={() => void handleRequestBrowserNotif()}
                className="rounded-xl bg-teal-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-900"
              >
                {t.settings.btnRequestNotifPerm}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Personal Anti-Coercion PINs (Safe PIN + Duress PIN) */}
      {user && (
        <section id="safety-pin-settings" className="g-card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-teal-700" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {isId
                  ? "Safe PIN & Duress PIN (Anti-Paksaan)"
                  : "Safe PIN & Duress PIN (Anti-Coercion)"}
              </h2>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                hasSafePin && hasDuressPin
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {hasSafePin && hasDuressPin
                ? isId
                  ? "PIN Aktif"
                  : "PINs Active"
                : isId
                  ? "Belum Diatur (Opsional)"
                  : "Not Set (Optional)"}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            {isId
              ? "Safe PIN digunakan untuk benar-benar membatalkan SOS atau menghentikan Timer Cek Aman. Jika pelaku memaksamu membatalkan SOS, masukkan Duress PIN: layar HP-mu dan alert komunitas sekitar akan tampak seperti dibatalkan, sementara Kontak Tepercaya & Pendamping Terverifikasi diam-diam menerima eskalasi DARURAT PAKSAAN (DURESS)."
              : "Safe PIN genuinely cancels an SOS or Safety Check-In Timer. If coerced to cancel, entering your Duress PIN displays a convincing Cancelled state on your phone and clears nearby community alerts while silently escalating DURESS to your Trusted Contacts and Verified Responders."}
          </p>

          <form onSubmit={handleSavePins} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            {hasSafePin && (
              <label className="block text-xs font-bold text-slate-700">
                {isId ? "Safe PIN saat ini (wajib untuk ubah/hapus)" : "Current Safe PIN (required to change/clear)"}
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={currentSafePin}
                  onChange={(e) => setCurrentSafePin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono tracking-widest"
                />
              </label>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-700">
                {isId ? "Safe PIN baru (4–6 angka)" : "New Safe PIN (4–6 digits)"}
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={safePinInput}
                  onChange={(e) => setSafePinInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="1234"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono tracking-widest"
                />
              </label>
              <label className="block text-xs font-bold text-red-900">
                {isId ? "Duress PIN baru (4–6 angka, harus beda)" : "New Duress PIN (4–6 digits, must differ)"}
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={duressPinInput}
                  onChange={(e) => setDuressPinInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="9999"
                  className="mt-1.5 w-full rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-mono tracking-widest"
                />
              </label>
            </div>
            {pinError && (
              <p role="alert" className="text-xs font-semibold text-red-800">
                {pinError}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={savingKey === "pins"}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {isId ? "Simpan Safe & Duress PIN" : "Save Safe & Duress PINs"}
              </button>
              {hasSafePin && (
                <button
                  type="button"
                  disabled={savingKey === "clear-pins"}
                  onClick={() => void handleClearPins()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isId ? "Hapus PIN" : "Clear PINs"}
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Trusted Contacts & Nearby Community Alerts Opt-In */}
      {user && (
        <section id="trusted-contacts-settings" className="g-card space-y-5 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-teal-700" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {isId
                ? "Kontak Tepercaya & Siaga Sekitar"
                : "Trusted Contacts & Nearby Community Alerts"}
            </h2>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <p className="text-xs font-bold text-slate-900">
                {isId
                  ? `Kontak Tepercaya (${trustedContacts.length}/3)`
                  : `Trusted Contacts (${trustedContacts.length}/3)`}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {isId
                  ? "Tambahkan keluarga atau teman kos/kampus (maks. 3 akun GUARDIAN). Mereka langsung menerima lokasi GPS presisi live, status Duress, dan Kartu Eskalasi Jarak Jauh 110/112 saat kamu SOS."
                  : "Add family or local friends/roommates (up to 3 GUARDIAN accounts). They immediately receive your live GPS location, Duress status, and Remote Rescue 110/112 card during an SOS."}
              </p>
            </div>

            {trustedContacts.length > 0 && (
              <ul className="space-y-2">
                {trustedContacts.map((c) => (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{c.contactUser.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {c.contactUser.email} · {c.relationship}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={savingKey === `del-${c.id}`}
                      onClick={() => void handleRemoveTrustedContact(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-800 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {isId ? "Hapus" : "Remove"}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {trustedContacts.length < 3 && (
              <form onSubmit={handleAddTrustedContact} className="grid gap-2.5 sm:grid-cols-[1fr_auto_auto]">
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={
                    isId ? "Email akun GUARDIAN keluarga/teman..." : "Trusted person's GUARDIAN email..."
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={contactRelationship}
                  onChange={(e) =>
                    setContactRelationship(
                      e.target.value as "FAMILY" | "LOCAL_FRIEND" | "PARTNER" | "OTHER"
                    )
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="FAMILY">{isId ? "Keluarga" : "Family"}</option>
                  <option value="LOCAL_FRIEND">
                    {isId ? "Teman lokal / kos" : "Local friend / roommate"}
                  </option>
                  <option value="PARTNER">{isId ? "Pasangan / wali" : "Partner / guardian"}</option>
                  <option value="OTHER">{isId ? "Lainnya" : "Other"}</option>
                </select>
                <button
                  type="submit"
                  disabled={savingKey === "add-contact"}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-60"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {isId ? "Tambah" : "Add"}
                </button>
              </form>
            )}
            {contactError && (
              <p role="alert" className="text-xs font-semibold text-red-800">
                {contactError}
              </p>
            )}

            {trustedBy.length > 0 && (
              <div className="border-t border-slate-200 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {isId
                    ? "Orang yang menunjukmu sebagai Kontak Tepercaya"
                    : "People who trust you as their emergency contact"}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {trustedBy.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/50 px-3 py-2 text-xs"
                    >
                      <span>
                        <strong>{item.owner.name}</strong> ({item.owner.email})
                      </span>
                      <button
                        type="button"
                        disabled={savingKey === `del-${item.id}`}
                        onClick={() => void handleRemoveTrustedContact(item.id, true)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        {isId ? "Lepas" : "Opt out"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Nearby Community Alert Opt-In for EVERY Member */}
          <div className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Radio className="mt-0.5 h-4 w-4 shrink-0 text-teal-800" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {isId
                      ? "Mode Siaga Sekitar (Untuk Semua Anggota)"
                      : "Nearby Community Alerts (Open to All Members)"}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {isId
                      ? "Tanpa perlu role khusus. Terima peringatan area kasar + jarak perkiraan bila ada SOS di radiusmu untuk membantu memantau ruang terbuka dan menghubungi 112/110."
                      : "No special role required. Receive coarse area + approximate distance alerts when an SOS happens in your radius so you can offer safe presence or call 112/110."}
                  </p>
                </div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-teal-950">
                <input
                  type="checkbox"
                  checked={nearbyAlertsEnabled}
                  disabled={savingKey === "nearby"}
                  onChange={(e) => void handleSaveNearby(e.target.checked)}
                  className="h-5 w-5 accent-teal-700"
                />
                {nearbyAlertsEnabled
                  ? isId
                    ? "Aktif"
                    : "Active"
                  : isId
                    ? "Nonaktif"
                    : "Off"}
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-[11px] font-semibold text-slate-700">
                Latitude
                <input
                  type="number"
                  step="0.0001"
                  value={nearbyBaseLat}
                  onChange={(e) => setNearbyBaseLat(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-700">
                Longitude
                <input
                  type="number"
                  step="0.0001"
                  value={nearbyBaseLng}
                  onChange={(e) => setNearbyBaseLng(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-700">
                {isId ? "Radius (km, maks 15)" : "Radius (km, max 15)"}
                <input
                  type="number"
                  min={0.5}
                  max={15}
                  step={0.5}
                  value={nearbyRadiusKm}
                  onChange={(e) => setNearbyRadiusKm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
              </label>
            </div>
            {nearbyError && (
              <p role="alert" className="text-xs font-semibold text-red-800">
                {nearbyError}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={captureNearbyGps}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3 py-2 text-xs font-bold text-teal-900 hover:bg-teal-50"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {isId ? "Gunakan GPS Saat Ini" : "Use Current GPS"}
              </button>
              <button
                type="button"
                disabled={savingKey === "nearby"}
                onClick={() => void handleSaveNearby()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {isId ? "Simpan Area Siaga" : "Save Nearby Area"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Account & Session Control */}
      <section id="account-settings" className="g-card space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-teal-700" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {t.settings.accountSectionTitle}
          </h2>
        </div>

        {user ? (
          <div className="space-y-4">
            <form onSubmit={handleSaveProfile} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="flex-1 text-xs font-bold text-slate-700">
                  {t.settings.profileNameLabel}
                  <input required minLength={2} maxLength={80} value={profileName} onChange={(event) => setProfileName(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium" />
                </label>
                <button type="submit" disabled={savingKey === "profile" || profileName.trim() === user.name} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50">
                  <Save className="h-4 w-4" /> {savingKey === "profile" ? t.common.saving : t.settings.profileSave}
                </button>
              </div>
              {profileError && <p role="alert" className="text-sm text-red-800">{profileError}</p>}
            </form>
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-[11px] font-semibold text-slate-500">
                  {t.settings.signedInAs}
                </span>
                <p className="mt-0.5 font-bold text-slate-900">{user.name}</p>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500">
                  {t.settings.emailLabel}
                </span>
                <p className="mt-0.5 font-mono text-slate-800">{user.email}</p>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500">
                  {t.settings.roleLabel}
                </span>
                <p className="mt-0.5 font-semibold text-teal-800">
                  {t.enums.roles[user.role]}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500">
                  {t.settings.responderCapabilityLabel}
                </span>
                <p className="mt-0.5 font-semibold text-teal-800">
                  {user.responderVerificationStatus
                    ? t.enums.verification[
                        user.responderVerificationStatus as keyof typeof t.enums.verification
                      ] ?? user.responderVerificationStatus
                    : t.settings.responderCapabilityNotApplied}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
              {t.settings.btnSignOut}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-600">
              {t.settings.guestAccountDesc}
            </p>
            <Link
              href="/login"
              className="inline-block rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-900"
            >
              {t.settings.btnGoLogin}
            </Link>
          </div>
        )}
      </section>
        </div>
      </div>
    </PageTransition>
  );
}
