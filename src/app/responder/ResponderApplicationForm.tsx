"use client";

import type React from "react";
import { ClipboardCheck, UserPlus } from "lucide-react";
import type { TranslationDict } from "@/lib/i18n/types";

interface ResponderApplicationFormProps {
  t: TranslationDict;
  mode: "APPLY" | "REAPPLY";
  busy: boolean;
  ethicsAccepted: boolean;
  safetyProtocolAccepted: boolean;
  baseLat: string;
  baseLng: string;
  radiusKm: string;
  skillsNote: string;
  onBaseLatChange: (value: string) => void;
  onBaseLngChange: (value: string) => void;
  onRadiusChange: (value: string) => void;
  onSkillsNoteChange: (value: string) => void;
  onEthicsChange: (checked: boolean) => void;
  onSafetyChange: (checked: boolean) => void;
  onSubmit: (event: React.FormEvent) => void;
}

export function ResponderApplicationForm({
  t,
  mode,
  busy,
  ethicsAccepted,
  safetyProtocolAccepted,
  baseLat,
  baseLng,
  radiusKm,
  skillsNote,
  onBaseLatChange,
  onBaseLngChange,
  onRadiusChange,
  onSkillsNoteChange,
  onEthicsChange,
  onSafetyChange,
  onSubmit,
}: ResponderApplicationFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className={`space-y-4 rounded-3xl border bg-white p-6 shadow-sm ${
        mode === "APPLY" ? "border-teal-200" : "border-slate-200"
      }`}
    >
      {mode === "APPLY" ? (
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-800 text-white">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {t.responder.applyTitle}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              {t.responder.applyDesc}
            </p>
          </div>
        </div>
      ) : (
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <UserPlus className="h-4 w-4 text-teal-700" />
          {t.responder.reapplyBtn}
        </h2>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            {t.auth.baseLat}
          </label>
          <input
            type="number"
            step="0.0001"
            required
            value={baseLat}
            onChange={(e) => onBaseLatChange(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            {t.auth.baseLng}
          </label>
          <input
            type="number"
            step="0.0001"
            required
            value={baseLng}
            onChange={(e) => onBaseLngChange(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            {t.auth.radiusKm}
          </label>
          <input
            type="number"
            step="0.5"
            min="0.5"
            max="50"
            required
            value={radiusKm}
            onChange={(e) => onRadiusChange(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
      </div>

      {mode === "APPLY" && (
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            {t.responder.skillsNoteLabel}
          </label>
          <textarea
            rows={2}
            value={skillsNote}
            onChange={(e) => onSkillsNoteChange(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
        <input
          type="checkbox"
          checked={ethicsAccepted}
          onChange={(e) => onEthicsChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-teal-700"
        />
        <span>{t.responder.ethicsLabel}</span>
      </label>
      <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
        <input
          type="checkbox"
          checked={safetyProtocolAccepted}
          onChange={(e) => onSafetyChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-teal-700"
        />
        <span>{t.responder.safetyLabel}</span>
      </label>

      <button
        type="submit"
        disabled={busy}
        className={`inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60 ${
          mode === "APPLY"
            ? "transition hover:bg-teal-900 active:scale-[0.99]"
            : ""
        }`}
      >
        <ClipboardCheck className="h-4 w-4" />
        {busy ? t.responder.applyingBtn : t.responder.applyBtn}
      </button>
    </form>
  );
}
