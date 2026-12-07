"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  HeartHandshake,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { usePreferences } from "./PreferencesProvider";

interface ResponderProfileView {
  id: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
  isAvailable: boolean;
  baseLat: number;
  baseLng: number;
  radiusKm: number;
  skillsNote: string;
  rejectionReason: string | null;
}

/**
 * Unified member dashboard card.
 * Membership and responder capability are shown as two separate layers so a
 * verified responder is still plainly a member who can request help.
 */
export function MemberResponderStatus() {
  const { user, loading, refreshUser } = useAuth();
  const { t, notify } = usePreferences();
  const [profile, setProfile] = useState<ResponderProfileView | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/responder/profile", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          profile: ResponderProfileView | null;
        };
        setProfile(data.profile);
      }
    } catch {
      // Keep the last known status; the dashboard remains usable.
    } finally {
      setLoaded(true);
    }
  }, [user]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  if (loading || !user) return null;

  const status = profile?.verificationStatus ?? null;
  const statusClass =
    status === "VERIFIED"
      ? "border-emerald-300/40 bg-emerald-300/15 text-emerald-100"
      : status === "PENDING"
      ? "border-amber-300/40 bg-amber-300/15 text-amber-100"
      : status === "REJECTED" || status === "SUSPENDED"
      ? "border-red-300/40 bg-red-300/15 text-red-100"
      : "border-white/20 bg-white/5 text-emerald-50/60";

  const statusLabel =
    status === "VERIFIED"
      ? t.memberDashboard.verified
      : status === "PENDING"
      ? t.memberDashboard.pending
      : status === "REJECTED"
      ? t.memberDashboard.rejected
      : status === "SUSPENDED"
      ? t.memberDashboard.suspended
      : t.memberDashboard.notApplied;

  const toggleAvailability = async () => {
    if (!profile || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/responder/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isAvailable: !profile.isAvailable,
          baseLat: profile.baseLat,
          baseLng: profile.baseLng,
          radiusKm: profile.radiusKm,
          skillsNote: profile.skillsNote,
        }),
      });
      const data = (await res.json()) as {
        profile?: ResponderProfileView;
        error?: string;
      };
      if (!res.ok) {
        notify(data.error ?? t.common.networkError, "error");
        return;
      }
      if (data.profile) setProfile(data.profile);
      await refreshUser();
      notify(
        data.profile?.isAvailable
          ? t.memberDashboard.savedOn
          : t.memberDashboard.savedOff,
        "success"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-white/15 bg-white/[0.035]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
        <span className="g-eyebrow text-[8px] text-emerald-100/45">
          {t.memberDashboard.membershipLabel}
        </span>
        <span className="g-eyebrow text-[8px] text-emerald-100/80">
          {t.memberDashboard.membershipValue}
        </span>
      </div>
      <p className="border-b border-white/10 px-3.5 py-2 text-[10px] leading-relaxed text-emerald-100/50">
        {t.memberDashboard.membershipDesc}
      </p>

      <div className="px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-emerald-100/55">
            <HeartHandshake className="h-3.5 w-3.5 text-teal-300" />
            {t.memberDashboard.responderLabel}
          </span>
          <span
            className={`rounded-sm border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] ${statusClass}`}
          >
            {loaded ? statusLabel : "..."}
          </span>
        </div>

        {!loaded ? (
          <p className="mt-2 text-[10px] text-emerald-100/40">
            {t.common.loading}
          </p>
        ) : status === null ? (
          <>
            <p className="mt-2 text-[10px] leading-relaxed text-emerald-100/55">
              {t.memberDashboard.notAppliedDesc}
            </p>
            <Link
              href="/responder"
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-sm border border-teal-300/40 bg-teal-300/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-teal-100 transition hover:bg-teal-300/20"
            >
              <Radio className="h-3.5 w-3.5" />
              {t.memberDashboard.applyCta}
              <ArrowRight className="h-3 w-3" />
            </Link>
          </>
        ) : status === "PENDING" ? (
          <>
            <p className="mt-2 text-[10px] leading-relaxed text-emerald-100/55">
              {t.memberDashboard.pendingDesc}
            </p>
            <Link
              href="/responder"
              className="mt-2.5 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-teal-200 hover:text-white"
            >
              <Clock3 className="h-3 w-3" />
              {t.memberDashboard.viewApplication}
              <ArrowRight className="h-3 w-3" />
            </Link>
          </>
        ) : status === "VERIFIED" ? (
          <>
            <p className="mt-2 text-[10px] leading-relaxed text-emerald-100/55">
              {t.memberDashboard.verifiedDesc}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void toggleAvailability()}
                className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.1em] transition active:scale-[0.98] disabled:opacity-60 ${
                  profile?.isAvailable
                    ? "border-emerald-300/50 bg-emerald-300/15 text-emerald-100"
                    : "border-white/20 bg-white/5 text-emerald-100/50"
                }`}
              >
                <BadgeCheck className="h-3.5 w-3.5" />
                {profile?.isAvailable
                  ? t.memberDashboard.available
                  : t.memberDashboard.offDuty}
              </button>
              <Link
                href="/responder"
                className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-teal-200 hover:text-white"
              >
                <ShieldCheck className="h-3 w-3" />
                {t.memberDashboard.openConsole}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <p className="mt-1.5 text-[9px] leading-relaxed text-emerald-100/35">
              {t.memberDashboard.dutyHint}
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-[10px] leading-relaxed text-emerald-100/55">
              {profile?.rejectionReason
                ? `${t.memberDashboard.rejectedReason}: ${profile.rejectionReason}`
                : status === "SUSPENDED"
                ? t.memberDashboard.suspendedDesc
                : t.memberDashboard.rejectedDesc}
            </p>
            <Link
              href="/responder"
              className="mt-2.5 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-teal-200 hover:text-white"
            >
              {t.memberDashboard.reapplyCta}
              <ArrowRight className="h-3 w-3" />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
