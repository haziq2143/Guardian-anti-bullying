"use client";

import { Radio } from "lucide-react";
import type { TranslationDict } from "@/lib/i18n/types";
import type { ResponderProfile } from "./responder-types";

export function ResponderHeader({
  t,
  profile,
  profileLoaded,
  busy,
  sseConnected,
  onToggleAvailability,
}: {
  t: TranslationDict;
  profile: ResponderProfile | null;
  profileLoaded: boolean;
  busy: boolean;
  sseConnected: boolean;
  onToggleAvailability: () => void;
}) {
  return (
    <div className="g-page-head">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <Radio className="h-5 w-5 text-teal-700" />
            {t.responder.title}
          </h1>
          <p className="text-xs text-slate-600">{t.responder.subtitle}</p>
        </div>

        {profile && (
          <div className="flex flex-wrap items-center gap-2">
            {profile.verificationStatus === "VERIFIED" && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onToggleAvailability}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-[0.98] ${
                    profile.isAvailable
                      ? "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {profile.isAvailable
                    ? t.responder.dutyAvailable
                    : t.responder.dutyOff}
                </button>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                    sseConnected
                      ? "bg-teal-50 text-teal-900 ring-1 ring-teal-200"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      sseConnected ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  {sseConnected
                    ? t.responder.streamLive
                    : t.responder.streamReconnecting}
                </span>
              </>
            )}
            <span
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                profile.verificationStatus === "VERIFIED"
                  ? "bg-teal-100 text-teal-950"
                  : profile.verificationStatus === "PENDING"
                  ? "bg-amber-100 text-amber-900"
                  : "bg-red-100 text-red-900"
              }`}
            >
              {t.responder.verifPrefix}{" "}
              {t.enums.verification[profile.verificationStatus]}
            </span>
          </div>
        )}
        {!profile && profileLoaded && (
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
            {t.responder.notAppliedBadge}
          </span>
        )}
      </div>

      {/* 3-Point Safety Protocol */}
      <div className="mt-4 grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] text-slate-700 sm:grid-cols-3">
        {t.responder.safetyRules.map((rule) => (
          <p key={rule.title}>
            <strong>{rule.title}</strong> {rule.body}
          </p>
        ))}
      </div>
    </div>
  );
}
