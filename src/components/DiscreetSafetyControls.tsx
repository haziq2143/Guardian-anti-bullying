"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EyeOff, LogOut } from "lucide-react";
import { usePreferences } from "./PreferencesProvider";

export function DiscreetSafetyControls() {
  const { locale } = usePreferences();
  const [hidden, setHidden] = useState(false);
  const previousTitle = useRef("");

  const hideScreen = useCallback(() => {
    setHidden(true);
    document.title = locale === "id" ? "Berita" : "News";
  }, [locale]);

  useEffect(() => {
    previousTitle.current = document.title;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") hideScreen();
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [hideScreen]);

  const quickExit = () => {
    window.history.replaceState(null, "", "/");
    window.location.replace("https://www.google.com");
  };

  if (hidden) {
    return (
      <button
        type="button"
        aria-label={locale === "id" ? "Tampilkan kembali GUARDIAN" : "Restore GUARDIAN"}
        onClick={() => {
          setHidden(false);
          document.title = previousTitle.current;
        }}
        className="fixed inset-0 z-[90] cursor-pointer bg-slate-950"
      />
    );
  }

  return (
    <div className="fixed bottom-20 right-3 z-[60] flex items-center gap-2 sm:bottom-3">
      <button
        type="button"
        onClick={hideScreen}
        title={locale === "id" ? "Sembunyikan layar (Esc)" : "Hide screen (Esc)"}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-300 bg-white/95 px-3 text-xs font-bold text-slate-700 shadow-md"
      >
        <EyeOff className="h-4 w-4" />
        <span className="hidden sm:inline">{locale === "id" ? "Sembunyikan" : "Hide"}</span>
      </button>
      <button
        type="button"
        onClick={quickExit}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-slate-900 px-3.5 text-xs font-bold text-white shadow-md"
      >
        <LogOut className="h-4 w-4" />
        {locale === "id" ? "Keluar cepat" : "Quick Exit"}
      </button>
    </div>
  );
}
