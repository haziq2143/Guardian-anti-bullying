"use client";

import type React from "react";
import { MapPin } from "lucide-react";
import type { TranslationDict } from "@/lib/i18n/types";
import type { ResponderProfile } from "./responder-types";

interface CoverageSettingsFormProps {
  t: TranslationDict;
  profile: ResponderProfile;
  busy: boolean;
  onSubmit: (event: React.FormEvent) => void;
  onChange: (patch: Partial<ResponderProfile>) => void;
}

export function CoverageSettingsForm({
  t,
  profile,
  busy,
  onSubmit,
  onChange,
}: CoverageSettingsFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
        <MapPin className="h-4 w-4 text-teal-700" />
        {t.responder.settingsTitle}
      </h2>
      <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold">
        <span>{t.responder.availableToggleLabel}</span>
        <input
          type="checkbox"
          checked={profile.isAvailable}
          onChange={(e) => onChange({ isAvailable: e.target.checked })}
          className="h-4 w-4 accent-teal-700"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            {t.auth.baseLat}
          </label>
          <input
            type="number"
            step="0.0001"
            value={profile.baseLat}
            onChange={(e) => onChange({ baseLat: Number(e.target.value) })}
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
            value={profile.baseLng}
            onChange={(e) => onChange({ baseLng: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
      </div>
      <div>
        <label className="block text-[11px] font-semibold text-slate-600">
          {t.auth.radiusKm}: {profile.radiusKm} km
        </label>
        <input
          type="number"
          step="0.5"
          min="0.5"
          max="50"
          value={profile.radiusKm}
          onChange={(e) => onChange({ radiusKm: Number(e.target.value) })}
          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
        />
      </div>
      <div>
        <label className="block text-[11px] font-semibold text-slate-600">
          {t.responder.skillsNoteLabel}
        </label>
        <textarea
          rows={2}
          value={profile.skillsNote}
          onChange={(e) => onChange({ skillsNote: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-teal-800 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-900 active:scale-[0.99]"
      >
        {t.responder.savePrefsBtn}
      </button>
    </form>
  );
}
