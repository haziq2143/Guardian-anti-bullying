"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileWarning,
  HeartHandshake,
  Lock,
  Radio,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { DemoQuickLogin } from "@/components/DemoQuickLogin";
import { MemberResponderStatus } from "@/components/MemberResponderStatus";
import {
  AnimatedNumber,
  ExpandableSection,
  PageTransition,
} from "@/components/MotionPrimitives";

interface HomeStats {
  reportsCount: number | null;
  syntheticDemoCount: number | null;
  liveSubmittedCount: number | null;
  verifiedRespondersCount: number | null;
  sosSessionsCount: number | null;
}

interface HomeTransparency {
  reportCountBand: string;
  sosSessionCountBand: string;
}

const PILLAR_ICONS = [
  AlertTriangle,
  FileWarning,
  HeartHandshake,
  BookOpen,
  BarChart3,
];

const SITUATION_ACCENTS = [
  "text-red-700",
  "text-amber-700",
  "text-teal-700",
  "text-slate-600",
] as const;

export default function HomePage() {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [stats, setStats] = useState<HomeStats | null>(null);
  const [transparency, setTransparency] = useState<HomeTransparency | null>(null);
  const [showPrivacyDetails, setShowPrivacyDetails] = useState(false);

  useEffect(() => {
    fetch("/api/insights", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            totals?: HomeStats;
            transparencyReport?: HomeTransparency;
          } | null
        ) => {
          if (data?.totals) setStats(data.totals);
          if (data?.transparencyReport) setTransparency(data.transparencyReport);
        }
      )
      .catch(() => {});
  }, []);

  const renderStat = (value: number | null | undefined, fallbackBand?: string) => {
    if (!stats) return "—";
    if (typeof value === "number") return <AnimatedNumber value={value} />;
    return (
      <span
        className="text-xl font-semibold tracking-tight sm:text-2xl"
        title={t.insights.publicThresholdNotice}
      >
        {fallbackBand ?? "<5"}
      </span>
    );
  };

  const canOpenCaseTriage = user?.role === "CASE_HANDLER";
  const isAdmin =
    user?.role === "COMMUNITY_LEADER" || user?.role === "SUPER_ADMIN";

  return (
    <PageTransition>
      {/* Hero: editorial statement on the left, live operating panel on the right. */}
      <section className="relative mx-3 mt-4 overflow-hidden rounded-2xl bg-[#B9DCEB] text-[#426477] shadow-sm sm:mx-6 sm:mt-6 xl:mx-auto xl:max-w-7xl">
        <div aria-hidden="true" className="g-grid-reveal absolute inset-0 opacity-70" />
        <div
          aria-hidden="true"
          className="g-radar pointer-events-none absolute -right-40 top-1/2 h-[760px] w-[760px] -translate-y-1/2 opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#426477]/30 to-transparent"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3">
                <span className="h-px w-10 bg-[#426477]/50" />
                <span className="g-eyebrow text-[10px] text-[#426477]">
                  {t.home.badge}
                </span>
              </div>

              <h1 className="g-display mt-6 max-w-3xl text-[2.25rem] text-[#344e5b] sm:text-5xl lg:text-[4.3rem]">
                {t.home.heroTitle}
              </h1>

              <p className="mt-4 text-sm font-bold text-[#426477]">
                {t.home.brandTagline}
              </p>

              <p className="mt-6 max-w-xl text-sm leading-7 text-[#426477]/90">
                {t.home.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap gap-2.5">
                <Link
                  href="/sos"
                  className="group inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-white transition hover:bg-red-700 active:scale-[0.99]"
                >
                  <AlertTriangle className="h-4 w-4" />
                  {t.home.ctaSos}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/report"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#426477]/20 bg-white px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#426477] transition hover:border-[#426477]/40 hover:bg-[#fff9f0]"
                >
                  <FileWarning className="h-4 w-4" />
                  {t.home.ctaReport}
                </Link>
                <Link
                  href="/support"
                  className="inline-flex items-center gap-2 px-3 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#426477]/80 transition hover:text-[#344e5b]"
                >
                  {t.home.ctaSupport}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-10 grid max-w-2xl grid-cols-3 gap-4 border-t border-[#426477]/20 pt-5">
                <div>
                  <p className="g-eyebrow text-[9px] text-slate-700">
                    {t.home.statResponders}
                  </p>
                  <p className="mt-1 font-display text-3xl font-semibold leading-none text-[#344e5b]">
                    {renderStat(stats?.verifiedRespondersCount)}
                  </p>
                </div>
                <div>
                  <p className="g-eyebrow text-[9px] text-slate-700">
                    {t.home.statReports}
                  </p>
                  <p className="mt-1 font-display text-3xl font-semibold leading-none text-[#344e5b]">
                    {renderStat(stats?.reportsCount, transparency?.reportCountBand)}
                  </p>
                </div>
                <div>
                  <p className="g-eyebrow text-[9px] text-slate-700">
                    {t.home.statSos}
                  </p>
                  <p className="mt-1 font-display text-3xl font-semibold leading-none text-[#344e5b]">
                    {renderStat(stats?.sosSessionsCount, transparency?.sosSessionCountBand)}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-2xl border border-white bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-600 opacity-25" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
                    </span>
                    <span className="g-eyebrow text-[9px] text-slate-700">
                      {user ? t.home.roleWorkspaceLabel : t.home.tieringTitle}
                    </span>
                  </div>
                  <span className="g-eyebrow text-[9px] text-emerald-700">
                    LIVE
                  </span>
                </div>

                {user ? (
                  <div className="space-y-4">
                    <div>
                      <p className="g-eyebrow text-[9px] text-slate-500">
                        {t.enums.roles[user.role]}
                      </p>
                      <p className="mt-1 font-display text-2xl font-semibold text-[#344e5b]">
                        {t.home.welcomeBack} {user.name}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                        {t.home.memberWelcomeHint}
                      </p>
                    </div>

                    {canOpenCaseTriage && (
                      <Link
                        href="/cases"
                        className="group flex items-center justify-between rounded-xl bg-teal-800 px-4 py-3 text-xs font-bold uppercase tracking-[0.08em] text-white shadow-sm transition hover:bg-teal-900"
                      >
                        <span className="flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4" />
                          {locale === "id"
                            ? "Buka Dashboard Penangan Kasus"
                            : "Open Case Handler Dashboard"}
                        </span>
                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                      </Link>
                    )}

                    {isAdmin && (
                      <Link
                        href={
                          user.role === "COMMUNITY_LEADER"
                            ? "/admin/community"
                            : "/admin"
                        }
                        className="group flex items-center justify-between rounded-xl bg-[#426477] px-4 py-3 text-xs font-bold uppercase tracking-[0.08em] text-white shadow-sm transition hover:bg-[#344e5b]"
                      >
                        <span className="flex items-center gap-2">
                          <UserCheck className="h-4 w-4" />
                          {user.role === "COMMUNITY_LEADER"
                            ? locale === "id"
                              ? "Buka Dashboard Komunitas"
                              : "Open Community Dashboard"
                            : locale === "id"
                              ? "Buka Dashboard Super Admin"
                              : "Open Super Admin Dashboard"}
                        </span>
                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                      </Link>
                    )}

                    <MemberResponderStatus />

                    <div className="grid gap-1.5 border-t border-slate-200 pt-3">
                      <Link
                        href="/sos"
                        className="group flex items-center justify-between rounded-lg border-l-2 border-red-600 px-3 py-3 text-xs font-bold uppercase tracking-[0.08em] text-red-800 transition hover:bg-red-50"
                      >
                        {t.home.goSosConsole}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/report"
                        className="group flex items-center justify-between rounded-lg px-3 py-3 text-xs font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-slate-900"
                      >
                        {t.home.goMyReports}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      {user.responderVerificationStatus != null && (
                        <Link
                          href="/responder"
                          className="group flex items-center justify-between rounded-lg px-3 py-3 text-xs font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-slate-900"
                        >
                          <span className="flex items-center gap-2">
                            <Radio className="h-3.5 w-3.5 text-teal-300" />
                            {t.home.goResponderQueue}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      {canOpenCaseTriage && (
                        <Link
                          href="/cases"
                          className="group flex items-center justify-between rounded-lg px-3 py-3 text-xs font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-slate-900"
                        >
                          <span className="flex items-center gap-2">
                            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
                            {locale === "id"
                              ? "Dashboard Penangan Kasus"
                              : "Case Handler dashboard"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      {isAdmin && (
                        <Link
                          href={user.role === "COMMUNITY_LEADER" ? "/admin/community" : "/admin"}
                          className="group flex items-center justify-between rounded-lg px-3 py-3 text-xs font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-slate-900"
                        >
                          <span className="flex items-center gap-2">
                            <UserCheck className="h-3.5 w-3.5 text-teal-300" />
                            {user.role === "COMMUNITY_LEADER"
                              ? locale === "id" ? "Dashboard komunitas" : "Community dashboard"
                              : locale === "id" ? "Dashboard Super Admin" : "Super Admin dashboard"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      <Link
                        href="/settings"
                        className="group flex items-center justify-between rounded-lg px-3 py-3 text-xs font-semibold text-slate-500 transition hover:bg-sky-50 hover:text-slate-900"
                      >
                        <span className="flex items-center gap-2">
                          <Settings className="h-3.5 w-3.5" />
                          {t.home.goSettings}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-r-xl border border-red-200 border-l-4 border-l-red-600 bg-red-50 px-3.5 py-3">
                      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-red-900">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {t.home.sosNowTitle}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-red-900">
                        {t.home.sosNowDesc}
                      </p>
                    </div>
                    <div className="rounded-r-xl border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 px-3.5 py-3">
                      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-amber-950">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {t.home.helpAlertTitle}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-amber-950">
                        {t.home.helpAlertDesc}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <Link
                        href="/login"
                        className="rounded-xl bg-[#426477] py-3 text-center text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:bg-[#344e5b]"
                      >
                        {t.nav.signIn}
                      </Link>
                      <Link
                        href="/register"
                        className="rounded-xl border border-slate-300 py-3 text-center text-xs font-bold uppercase tracking-[0.08em] text-slate-700 transition hover:bg-slate-50"
                      >
                        {t.nav.createAccount}
                      </Link>
                    </div>
                    <p className="flex items-center gap-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      <HeartHandshake className="h-3 w-3" />
                      {t.home.privacyHeading}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Situation triage: four clear routes into the most common safety flows. */}
      <section className="border-b border-slate-200 bg-transparent">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="mb-4 flex items-center gap-2">
            <Compass className="h-3.5 w-3.5 text-teal-700" />
            <span className="g-eyebrow text-[9px] text-slate-500">
              {t.home.triageHeading}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {t.home.situations.map((s, idx) => (
              <Link
                key={s.title}
                href={s.href}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/80 px-4 py-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:bg-white hover:shadow-md sm:px-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="g-eyebrow text-[9px] text-slate-400">
                      0{idx + 1}
                    </span>
                    <span
                      className={`g-eyebrow text-[8px] ${SITUATION_ACCENTS[idx] ?? "text-slate-500"}`}
                    >
                      {s.badge}
                    </span>
                  </div>
                  <h2 className="mt-4 max-w-[15rem] font-display text-xl font-semibold leading-tight text-slate-950">
                    {s.title}
                  </h2>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                    {s.desc}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-900">
                  {s.action}
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Community snapshot as a data band. */}
      <section className="border-b border-slate-200 bg-[#f7f0e5]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="g-eyebrow text-[9px] text-slate-500">
              {t.home.statsTitle}
            </h2>
            <Link
              href="/insights"
              className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-teal-800 hover:text-teal-950"
            >
              {t.nav.insights} <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 divide-x divide-slate-300 border-y border-slate-300 lg:grid-cols-4">
            <div className="px-4 py-4 sm:px-5">
              <p className="g-eyebrow text-[8px] text-slate-500">
                {t.home.statReports}
              </p>
              <p className="mt-1 font-display text-4xl font-semibold leading-none text-slate-950 sm:text-5xl">
                {renderStat(stats?.reportsCount, transparency?.reportCountBand)}
              </p>
            </div>
            <div className="px-4 py-4 sm:px-5">
              <p className="g-eyebrow text-[8px] text-slate-500">
                {t.home.statResponders}
              </p>
              <p className="mt-1 font-display text-4xl font-semibold leading-none text-teal-800 sm:text-5xl">
                {renderStat(stats?.verifiedRespondersCount)}
              </p>
            </div>
            <div className="border-t border-slate-300 px-4 py-4 sm:px-5 lg:border-t-0">
              <p className="g-eyebrow text-[8px] text-slate-500">
                {t.home.statSos}
              </p>
              <p className="mt-1 font-display text-4xl font-semibold leading-none text-slate-950 sm:text-5xl">
                {renderStat(stats?.sosSessionsCount, transparency?.sosSessionCountBand)}
              </p>
            </div>
            <div className="border-t border-slate-300 px-4 py-4 sm:px-5 lg:border-t-0">
              <p className="g-eyebrow text-[8px] text-slate-500">
                {t.home.statLiveDemo}
              </p>
              <p className="mt-1 font-display text-4xl font-semibold leading-none text-slate-950 sm:text-5xl">
                {!stats ? (
                  "—"
                ) : typeof stats.syntheticDemoCount === "number" &&
                  typeof stats.liveSubmittedCount === "number" ? (
                  <>
                    <AnimatedNumber value={stats.syntheticDemoCount} />
                    <span className="mx-1 text-slate-400">/</span>
                    <span className="text-teal-800">
                      <AnimatedNumber value={stats.liveSubmittedCount} />
                    </span>
                  </>
                ) : (
                  <span
                    className="text-lg font-semibold text-slate-600 sm:text-xl"
                    title={t.insights.publicThresholdNotice}
                  >
                    {t.insights.restricted}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Protocol band. */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2">
              <span className="h-px w-8 bg-red-600" />
              <span className="g-eyebrow text-[9px] text-slate-500">
                {t.home.protocolEyebrow}
              </span>
            </div>
            <h2 className="g-display mt-4 text-4xl text-slate-950 sm:text-[2.8rem]">
              {t.home.protocolHeading}
            </h2>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-600">
              {t.home.pillarsSubtitle}
            </p>
            <div className="mt-6 border-l-2 border-teal-700 pl-4">
              <p className="text-[11px] font-semibold leading-relaxed text-slate-700">
                {t.home.modelSteps[0].desc}
              </p>
            </div>
          </div>

          <div className="grid gap-px bg-slate-300 lg:col-span-8 lg:grid-cols-3">
            {t.home.modelSteps.map((step) => (
              <div
                key={step.num}
                className="flex flex-col justify-between bg-[#fff9f0] p-5"
              >
                <span className="font-display text-5xl font-semibold leading-none text-slate-300">
                  {step.num.padStart(2, "0")}
                </span>
                <div className="mt-8">
                  <p className="text-xs font-bold leading-snug text-slate-950">
                    {step.title}
                  </p>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pillars as an editorial index. */}
      <section className="border-y border-slate-300 bg-white/35">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-300 pb-4">
            <div>
              <span className="g-eyebrow text-[9px] text-slate-500">
                {t.home.pillarsSubtitle}
              </span>
              <h2 className="mt-2 font-display text-3xl font-semibold text-slate-950">
                {t.home.pillarsHeading}
              </h2>
            </div>
            <span className="g-eyebrow text-[9px] text-slate-400">05 MODULES</span>
          </div>

          <div>
            {t.home.pillars.map((p, idx) => {
              const Icon = PILLAR_ICONS[idx] ?? Shield;
              return (
                <Link
                  key={p.href}
                  href={p.href}
                  className="group grid grid-cols-[auto_1fr_auto] items-start gap-4 border-b border-slate-200 py-5 transition hover:bg-white/50 sm:gap-6"
                >
                  <span className="g-eyebrow pt-1.5 text-[9px] text-slate-400">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <Icon className="h-4 w-4 text-teal-700" strokeWidth={1.8} />
                      <h3 className="font-display text-2xl font-semibold leading-none text-slate-950">
                        {p.title}
                      </h3>
                      <span className="g-eyebrow text-[8px] text-red-700">
                        {p.badge}
                      </span>
                    </div>
                    <p className="mt-2 max-w-2xl text-[11px] leading-relaxed text-slate-600">
                      {p.description}
                    </p>
                  </div>
                  <ArrowUpRight className="mt-1 h-4 w-4 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-900" />
                </Link>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="g-eyebrow text-[9px] text-slate-500">
                {locale === "id" ? "LAYANAN LAINNYA:" : "MORE SERVICES:"}
              </span>
              {[
                { href: "/safe-zone", label: t.nav.safeZone },
                { href: "/recovery", label: t.nav.recovery },
                { href: "/community", label: t.nav.community },
                { href: "/communities", label: t.nav.supportCommunities },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-700 transition hover:border-teal-400 hover:text-teal-900"
                >
                  {item.label}
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              ))}
            </div>
            <Link
              href="/insights"
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-teal-800 hover:text-teal-950"
            >
              {t.nav.insights}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Privacy manifesto. */}
      <section className="bg-[#B8D4BE] text-[#426477]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <button
            type="button"
            onClick={() => setShowPrivacyDetails((v) => !v)}
            className="grid w-full grid-cols-[auto_1fr_auto] items-start gap-4 text-left sm:gap-6"
            aria-expanded={showPrivacyDetails}
          >
            <span className="mt-1 flex h-9 w-9 items-center justify-center rounded-full border border-[#426477]/20 bg-white/40">
              <Lock className="h-4 w-4 text-[#426477]" />
            </span>
            <div>
              <span className="g-eyebrow text-[9px] text-slate-700">
                {t.footer.privacyTitle}
              </span>
              <h2 className="mt-2 max-w-2xl font-display text-3xl font-semibold leading-tight text-[#344e5b] sm:text-4xl">
                {t.home.privacyHeading}
              </h2>
            </div>
            <ChevronDown
              className={`mt-1 h-5 w-5 shrink-0 text-[#426477]/80 transition ${
                showPrivacyDetails ? "rotate-180" : ""
              }`}
            />
          </button>
          <ExpandableSection open={showPrivacyDetails}>
            <p className="mt-5 max-w-3xl border-t border-[#426477]/20 pt-5 text-sm leading-relaxed text-slate-700">
              {t.home.privacyBody}
            </p>
          </ExpandableSection>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#426477]/20 pt-4 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-700">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              {t.home.modelSteps[2].title}
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              {t.home.modelSteps[1].title}
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <DemoQuickLogin />
      </section>
    </PageTransition>
  );
}
