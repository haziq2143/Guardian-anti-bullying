"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CheckCircle2, Info, X, AlertCircle } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { en } from "@/lib/i18n/en";
import { normalizeLocale } from "@/lib/i18n/utils";
import type { Locale, TranslationDict } from "@/lib/i18n/types";

export interface PreferencePatch {
  preferredLanguage?: Locale;
  reducedMotion?: boolean;
  soundAlertsEnabled?: boolean;
  browserNotificationsEnabled?: boolean;
}

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
}

interface PreferencesContextValue {
  locale: Locale;
  t: TranslationDict;
  reducedMotion: boolean;
  soundAlertsEnabled: boolean;
  browserNotificationsEnabled: boolean;
  updatePreferences: (
    patch: PreferencePatch
  ) => Promise<{ ok: boolean; savedTo: "database" | "local" }>;
  notify: (message: string, tone?: "success" | "error" | "info") => void;
}

const STORAGE_KEYS = {
  lang: "guardian_lang",
  reducedMotion: "guardian_reduced_motion",
  sound: "guardian_sound_alerts",
  browserNotif: "guardian_browser_notif",
} as const;

const PreferencesContext = createContext<PreferencesContextValue>({
  locale: "en",
  t: en,
  reducedMotion: false,
  soundAlertsEnabled: true,
  browserNotificationsEnabled: false,
  updatePreferences: async () => ({ ok: true, savedTo: "local" }),
  notify: () => {},
});

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, setUser } = useAuth();
  const [locale, setLocale] = useState<Locale>("en");
  const [dictionary, setDictionary] = useState<TranslationDict>(en);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState(true);
  const [browserNotificationsEnabled, setBrowserNotificationsEnabled] =
    useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Initial guest hydrate from localStorage
  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(STORAGE_KEYS.lang);
      if (savedLang === "id" || savedLang === "en") {
        setLocale(savedLang);
      }
      const savedMotion = window.localStorage.getItem(
        STORAGE_KEYS.reducedMotion
      );
      if (savedMotion === "true" || savedMotion === "false") {
        setReducedMotion(savedMotion === "true");
      }
      const savedSound = window.localStorage.getItem(STORAGE_KEYS.sound);
      if (savedSound === "true" || savedSound === "false") {
        setSoundAlertsEnabled(savedSound === "true");
      }
      const savedNotif = window.localStorage.getItem(STORAGE_KEYS.browserNotif);
      if (savedNotif === "true" || savedNotif === "false") {
        setBrowserNotificationsEnabled(savedNotif === "true");
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Restore saved preferences when authenticated user loads / changes
  useEffect(() => {
    if (!user) return;
    const nextLang = normalizeLocale(user.preferredLanguage);
    setLocale(nextLang);
    setReducedMotion(Boolean(user.reducedMotion));
    setSoundAlertsEnabled(Boolean(user.soundAlertsEnabled));
    setBrowserNotificationsEnabled(Boolean(user.browserNotificationsEnabled));
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, nextLang);
      window.localStorage.setItem(
        STORAGE_KEYS.reducedMotion,
        String(Boolean(user.reducedMotion))
      );
      window.localStorage.setItem(
        STORAGE_KEYS.sound,
        String(Boolean(user.soundAlertsEnabled))
      );
      window.localStorage.setItem(
        STORAGE_KEYS.browserNotif,
        String(Boolean(user.browserNotificationsEnabled))
      );
    } catch {}
  }, [user]);

  // Sync document lang attribute cleanly
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  // Only the active dictionary ships in the initial bundle; the Indonesian
  // dictionary is fetched as a separate chunk when the user switches.
  useEffect(() => {
    let cancelled = false;
    if (locale === "en") {
      setDictionary(en);
      return;
    }
    import("@/lib/i18n/id")
      .then((mod) => {
        if (!cancelled) setDictionary(mod.id);
      })
      .catch(() => {
        if (!cancelled) setDictionary(en);
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const notify = useCallback(
    (message: string, tone: "success" | "error" | "info" = "info") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4000);
    },
    []
  );

  const updatePreferences = useCallback(
    async (
      patch: PreferencePatch
    ): Promise<{ ok: boolean; savedTo: "database" | "local" }> => {
      if (patch.preferredLanguage !== undefined) {
        setLocale(patch.preferredLanguage);
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.lang,
            patch.preferredLanguage
          );
        } catch {}
      }
      if (patch.reducedMotion !== undefined) {
        setReducedMotion(patch.reducedMotion);
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.reducedMotion,
            String(patch.reducedMotion)
          );
        } catch {}
      }
      if (patch.soundAlertsEnabled !== undefined) {
        setSoundAlertsEnabled(patch.soundAlertsEnabled);
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.sound,
            String(patch.soundAlertsEnabled)
          );
        } catch {}
      }
      if (patch.browserNotificationsEnabled !== undefined) {
        setBrowserNotificationsEnabled(patch.browserNotificationsEnabled);
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.browserNotif,
            String(patch.browserNotificationsEnabled)
          );
        } catch {}
      }

      if (!user) {
        return { ok: true, savedTo: "local" };
      }

      try {
        const res = await fetch("/api/user/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          return { ok: false, savedTo: "local" };
        }
        const data = (await res.json()) as {
          preferences: {
            preferredLanguage: Locale;
            reducedMotion: boolean;
            soundAlertsEnabled: boolean;
            browserNotificationsEnabled: boolean;
          };
        };
        setUser((prev) =>
          prev
            ? {
                ...prev,
                ...data.preferences,
              }
            : prev
        );
        return { ok: true, savedTo: "database" };
      } catch {
        return { ok: false, savedTo: "local" };
      }
    },
    [user, setUser]
  );

  const t = dictionary;

  return (
    <PreferencesContext.Provider
      value={{
        locale,
        t,
        reducedMotion,
        soundAlertsEnabled,
        browserNotificationsEnabled,
        updatePreferences,
        notify,
      }}
    >
      <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
        {children}

        {/* Accessible Live Toast Container (positioned clear of DiscreetSafetyControls) */}
        <div
          aria-live="polite"
          className="pointer-events-none fixed right-4 bottom-36 z-[65] flex w-full max-w-sm flex-col gap-2 sm:bottom-20"
        >
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={`pointer-events-auto flex items-start justify-between gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-md ${
                  toast.tone === "success"
                    ? "border-teal-200 bg-white text-teal-950"
                    : toast.tone === "error"
                    ? "border-red-200 bg-red-50 text-red-900"
                    : "border-slate-200 bg-white text-slate-800"
                }`}
              >
                <span className="flex items-start gap-2">
                  {toast.tone === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  ) : toast.tone === "error" ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
                  )}
                  <span>{toast.message}</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setToasts((prev) => prev.filter((i) => i.id !== toast.id))
                  }
                  className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                  aria-label={t.common.close}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </MotionConfig>
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
