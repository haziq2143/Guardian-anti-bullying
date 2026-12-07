"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Accessibility,
  Bell,
  CheckCircle2,
  Globe,
  LogOut,
  Settings,
  UserCheck,
  Volume2,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageTransition } from "@/components/MotionPrimitives";
import { playSubtleAlertChime } from "@/lib/alerts-feedback";
import type { Locale } from "@/lib/i18n";

export default function SettingsPage() {
  const { user, logout } = useAuth();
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

  const permLabel =
    notifPerm === "unsupported"
      ? t.settings.notifStatusUnsupported
      : notifPerm === "granted"
      ? t.settings.notifStatusGranted
      : notifPerm === "denied"
      ? t.settings.notifStatusDenied
      : t.settings.notifStatusDefault;

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="g-page-head">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900">
          <Settings className="h-3.5 w-3.5" />
          {t.settings.badge}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
          {t.settings.subtitle}
        </p>

        {saveBanner && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-950">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
            <span>{saveBanner}</span>
          </div>
        )}
      </div>

      {/* Language Selection */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">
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
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Accessibility className="h-5 w-5 text-teal-700" />
          <h2 className="text-base font-bold text-slate-900">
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
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-teal-700" />
          <h2 className="text-base font-bold text-slate-900">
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

      {/* Account & Session Control */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-teal-700" />
          <h2 className="text-base font-bold text-slate-900">
            {t.settings.accountSectionTitle}
          </h2>
        </div>

        {user ? (
          <div className="space-y-4">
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
    </PageTransition>
  );
}
