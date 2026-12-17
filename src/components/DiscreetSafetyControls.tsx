"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EyeOff, LogOut } from "lucide-react";
import { usePreferences } from "./PreferencesProvider";

export function DiscreetSafetyControls() {
  const { locale } = usePreferences();
  const [hidden, setHidden] = useState(false);
  const previousTitle = useRef("");
  const lastEscTimeRef = useRef(0);

  const hideScreen = useCallback(() => {
    if (!hidden) {
      previousTitle.current = document.title;
    }
    setHidden(true);
    document.title = locale === "id" ? "Catatan Belajar" : "Study Notes";
  }, [hidden, locale]);

  const restoreScreen = useCallback(() => {
    setHidden(false);
    if (previousTitle.current) {
      document.title = previousTitle.current;
    }
  }, []);

  useEffect(() => {
    previousTitle.current = document.title;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      if (hidden) {
        restoreScreen();
        return;
      }

      // Shift+Esc hides immediately; otherwise require a rapid double-Esc
      // outside form controls and open native dialogs so closing dropdowns
      // or modals never blanks the UI unexpectedly.
      if (event.shiftKey) {
        hideScreen();
        return;
      }

      if (document.querySelector("dialog[open]")) {
        lastEscTimeRef.current = 0;
        return;
      }

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") {
        return;
      }

      const now = Date.now();
      if (now - lastEscTimeRef.current <= 600) {
        lastEscTimeRef.current = 0;
        hideScreen();
      } else {
        lastEscTimeRef.current = now;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hidden, hideScreen, restoreScreen]);

  const quickExit = () => {
    window.history.replaceState(null, "", "/");
    window.location.replace("https://www.google.com");
  };

  if (hidden) {
    return (
      <button
        type="button"
        aria-label={locale === "id" ? "Tampilkan kembali GUARDIAN" : "Restore GUARDIAN"}
        onClick={restoreScreen}
        className="fixed inset-0 z-[90] flex cursor-pointer flex-col items-center justify-between bg-[#f8f9fa] p-8 text-left text-slate-500"
      >
        <div className="w-full max-w-2xl space-y-3 pt-12">
          <div className="h-4 w-40 rounded bg-slate-200/80" />
          <div className="h-3 w-full rounded bg-slate-200/60" />
          <div className="h-3 w-5/6 rounded bg-slate-200/60" />
          <div className="h-3 w-2/3 rounded bg-slate-200/60" />
        </div>
        <span className="text-[11px] font-medium text-slate-400">
          {locale === "id"
            ? "Klik di mana saja atau tekan Esc untuk kembali"
            : "Click anywhere or press Esc to return"}
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-20 right-3 z-[60] flex items-center gap-2 sm:bottom-3">
      <button
        type="button"
        onClick={hideScreen}
        title={
          locale === "id"
            ? "Sembunyikan layar (Shift+Esc atau Esc 2x)"
            : "Hide screen (Shift+Esc or double Esc)"
        }
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-300 bg-white/95 px-3 text-xs font-bold text-slate-700 shadow-md transition hover:bg-slate-50"
      >
        <EyeOff className="h-4 w-4" />
        <span className="hidden sm:inline">{locale === "id" ? "Sembunyikan" : "Hide"}</span>
      </button>
      <button
        type="button"
        onClick={quickExit}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-slate-900 px-3.5 text-xs font-bold text-white shadow-md transition hover:bg-slate-800"
      >
        <LogOut className="h-4 w-4" />
        {locale === "id" ? "Keluar cepat" : "Quick Exit"}
      </button>
    </div>
  );
}
