"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  FileWarning,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Radio,
  Settings,
  Shield,
  ShieldCheck,
  Users,
  X,
  Heart,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { usePreferences } from "./PreferencesProvider";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t, locale, updatePreferences } = usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Every signed-in account remains eligible to apply for responder capability.
  const canOpenResponder = Boolean(user);

  const publicItems = [
    { href: "/", label: t.nav.overview, icon: LayoutDashboard },
    { href: "/report", label: t.nav.report, icon: FileWarning },
    { href: "/support", label: t.nav.support, icon: HeartHandshake },
    { href: "/learn", label: t.nav.learn, icon: BookOpen },
    { href: "/insights", label: t.nav.insights, icon: BarChart3 },
    { href: "/communities", label: t.nav.supportCommunities, icon: HeartHandshake },
  ];

  const resourceItems = [
    { href: "/safe-zone", label: t.nav.safeZone, icon: MapPin },
    { href: "/recovery", label: t.nav.recovery, icon: Heart },
    { href: "/community", label: t.nav.community, icon: Users },
    {
      href: "/safeguarding",
      label: locale === "id" ? "Protokol Perlindungan" : "Safeguarding",
      icon: ShieldCheck,
    },
  ];

  const primaryWorkspaceLink =
    user?.role === "CASE_HANDLER"
      ? {
          href: "/cases",
          label: locale === "id" ? "Dashboard Kasus" : "Case Dashboard",
          icon: ShieldCheck,
        }
      : user?.role === "SUPER_ADMIN"
        ? {
            href: "/admin",
            label: locale === "id" ? "Dashboard Admin" : "Admin Dashboard",
            icon: LayoutDashboard,
          }
        : user?.role === "COMMUNITY_LEADER"
          ? {
              href: "/admin/community",
              label: locale === "id" ? "Dashboard Komunitas" : "Community Dashboard",
              icon: LayoutDashboard,
            }
          : null;

  const roleItems = [
    ...(canOpenResponder
      ? [{ href: "/responder", label: t.nav.responderConsole, icon: Radio }]
      : []),
    ...(user?.role === "CASE_HANDLER"
      ? [{
          href: "/cases",
          label: locale === "id" ? "Dashboard Penangan Kasus" : "Case Handler dashboard",
          icon: ShieldCheck,
        }]
      : []),
    ...(user?.role === "SUPER_ADMIN"
      ? [{
          href: "/admin",
          label: locale === "id" ? "Dashboard Super Admin" : "Platform dashboard",
          icon: LayoutDashboard,
        }]
      : []),
    ...(user?.role === "COMMUNITY_LEADER"
      ? [{
          href: "/admin/community",
          label: locale === "id" ? "Dashboard komunitas" : "Community dashboard",
          icon: LayoutDashboard,
        }]
      : []),
  ];
  const mobileNavigationGroups = [
    {
      label: locale === "id" ? "NAVIGASI UTAMA" : "MAIN NAVIGATION",
      items: publicItems,
    },
    {
      label: locale === "id" ? "LAYANAN KOMUNITAS" : "COMMUNITY SERVICES",
      items: resourceItems,
    },
    ...(roleItems.length > 0
      ? [{ label: t.nav.roleWorkspace, items: roleItems }]
      : []),
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/login");
  };

  const toggleLocaleQuick = () => {
    void updatePreferences({
      preferredLanguage: locale === "en" ? "id" : "en",
    });
  };

  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/cases" ||
    pathname.startsWith("/cases/")
  ) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-40 shadow-[0_8px_24px_-22px_rgba(66,100,119,0.35)]">
        {/* Utility rail: network context and the number people should call first. */}
        <div className="hidden border-b border-sky-200 bg-sky-100 text-slate-700 lg:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-700" />
              </span>
              <span className="g-eyebrow text-[9px] text-slate-700">
                {t.nav.networkLabel}
              </span>
              <span className="h-3 w-px bg-slate-300" />
              <span className="text-[10px] font-medium text-slate-600">
                {t.nav.brandSubtitle}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="g-eyebrow text-[9px] text-red-700">
                {t.nav.emergencyLine}
              </span>
              <span className="g-eyebrow text-[9px] text-slate-500">
                GUARDIAN / 2026
              </span>
            </div>
          </div>
        </div>

        <div className="border-b border-slate-200/90 bg-[#fff9f0]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <Link
                href="/"
                className="group flex shrink-0 items-center gap-3 text-slate-950"
              >
                <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-sky-300 bg-[#426477] text-white shadow-sm transition group-hover:border-teal-600">
                  <Shield className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  <span className="absolute inset-[3px] rounded-full border border-white/15" />
                </span>
                <span className="leading-none">
                  <span className="block font-display text-[1.35rem] font-semibold tracking-[-0.035em]">
                    GUARDIAN
                  </span>
                  <span className="g-eyebrow mt-1 block text-[8px] text-slate-500">
                    {t.nav.brandSubtitle}
                  </span>
                </span>
              </Link>

              <nav
                aria-label={t.nav.primaryNavAria}
                className="hidden items-center gap-0 xl:flex"
              >
                {publicItems.map((item) => {
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative whitespace-nowrap rounded-lg px-1 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition ${
                        active
                          ? "bg-white/75 text-slate-950"
                          : "text-slate-600 hover:bg-white/60 hover:text-slate-950"
                      }`}
                    >
                      {item.label}
                      {active && (
                        <motion.span
                          layoutId="nav-active-rule"
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-red-600"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {primaryWorkspaceLink && (
                <Link
                  href={primaryWorkspaceLink.href}
                  className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#426477] px-2.5 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-sm transition hover:bg-[#344e5b] sm:inline-flex"
                >
                  <primaryWorkspaceLink.icon className="h-3.5 w-3.5 shrink-0" />
                  {primaryWorkspaceLink.label}
                </Link>
              )}
              <Link
                href="/sos"
                className={`group hidden items-center gap-2 rounded-lg px-2.5 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] shadow-sm transition active:scale-[0.98] sm:inline-flex 2xl:px-3.5 ${
                  pathname === "/sos"
                    ? "bg-red-700 text-white ring-2 ring-red-200"
                    : "bg-red-600 text-white hover:bg-red-700"
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {t.nav.sosNearby}
              </Link>

              <button
                type="button"
                onClick={toggleLocaleQuick}
                aria-label={`${t.settings.langSectionTitle}: ${locale.toUpperCase()}`}
                title={`${t.settings.langSectionTitle} (${locale.toUpperCase()})`}
                className="hidden h-9 shrink-0 items-center rounded-lg border border-slate-300 bg-transparent px-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600 transition hover:border-slate-500 hover:text-slate-950 sm:inline-flex"
              >
                {locale === "en" ? "EN" : "ID"}
              </button>

              <Link
                href="/settings"
                aria-label={t.nav.settings}
                title={t.nav.settings}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                  pathname === "/settings"
                    ? "border-teal-700 bg-teal-50 text-teal-900"
                    : "border-slate-300 bg-transparent text-slate-600 hover:border-slate-500 hover:text-slate-950"
                }`}
              >
                <Settings className="h-4 w-4" />
              </Link>

              {user ? (
                <div className="hidden shrink-0 items-center gap-2 sm:flex">
                  <div className="max-w-[168px] border-l border-slate-300 pl-3 text-left">
                    <p className="truncate text-xs font-bold leading-tight text-slate-950">
                      {user.name}
                    </p>
                    <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-teal-700">
                      {t.enums.roles[user.role]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-600 transition hover:border-slate-500 hover:text-slate-950"
                    title={t.nav.signOut}
                  >
                    <LogOut className="h-3.5 w-3.5 shrink-0" />
                    <span className="sr-only lg:not-sr-only">{t.nav.signOut}</span>
                  </button>
                </div>
              ) : (
                <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                  <Link
                    href="/login"
                    className="whitespace-nowrap px-2 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600 transition hover:text-slate-950"
                  >
                    {t.nav.signIn}
                  </Link>
                  <Link
                    href="/register"
                    className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#426477] px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#344e5b]"
                  >
                    {t.nav.createAccount}
                    <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 xl:hidden"
                aria-label={t.nav.toggleMenu}
                aria-expanded={mobileOpen}
                aria-controls="mobile-primary-navigation"
              >
                {mobileOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Secondary desktop rail: community services (always reachable) + role workspace. */}
        <div className="hidden border-b border-slate-200 bg-[#e5efe5]/80 lg:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 sm:px-6">
            <nav
              aria-label={
                locale === "id" ? "Layanan komunitas" : "Community services"
              }
              className="flex items-center gap-3"
            >
              <span className="g-eyebrow text-[9px] text-slate-500">
                {locale === "id" ? "LAYANAN" : "SERVICES"}
              </span>
              <div className="flex items-center gap-1">
                {resourceItems.map((item) => {
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] transition ${
                        active
                          ? "bg-[#426477] text-white"
                          : "text-slate-700 hover:bg-white/60 hover:text-slate-950"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </nav>

            {roleItems.length > 0 && (
              <div className="flex items-center gap-3">
                <span className="h-3.5 w-px bg-slate-300" />
                <span className="g-eyebrow text-[9px] text-slate-500">
                  {t.nav.roleWorkspace}
                </span>
                <div className="flex items-center gap-1">
                  {roleItems.map((item) => {
                    const active = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] transition ${
                          active
                            ? "bg-[#426477] text-white"
                            : "text-slate-600 hover:bg-white/60 hover:text-slate-950"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
                {user && (
                  <span className="hidden text-[10px] font-medium text-slate-500 2xl:inline">
                    {t.nav.membershipPrefix}{" "}
                    <span className="font-bold text-slate-800">
                      {t.enums.roles[user.role]}
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-slate-200 bg-[#fff9f0] xl:hidden"
              id="mobile-primary-navigation"
            >
              <div className="space-y-4 px-4 py-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <span className="g-eyebrow text-[9px] text-slate-500">
                    {t.nav.networkLabel}
                  </span>
                  <span className="g-eyebrow text-[9px] text-red-700">
                    {t.nav.emergencyLine}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <Link
                    href="/sos"
                    onClick={() => setMobileOpen(false)}
                    className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-white"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    {t.nav.sosNearby}
                  </Link>
                  {mobileNavigationGroups.map((group) => (
                    <section key={group.label} className="col-span-2 space-y-1.5">
                      <h2 className="g-eyebrow px-1 text-[9px] text-slate-500">
                        {group.label}
                      </h2>
                      <div className="grid grid-cols-2 gap-1.5">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active =
                            pathname === item.href ||
                            pathname.startsWith(`${item.href}/`);
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMobileOpen(false)}
                              className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
                                active
                                  ? "border-teal-700 bg-teal-50 text-teal-950"
                                  : "border-slate-200 bg-white/40 text-slate-700"
                              }`}
                            >
                              <Icon className="h-4 w-4 shrink-0" />
                              {item.label}
                            </Link>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                  <section className="col-span-2 space-y-1.5">
                    <h2 className="g-eyebrow px-1 text-[9px] text-slate-500">
                      {locale === "id" ? "PREFERENSI" : "PREFERENCES"}
                    </h2>
                    <Link
                      href="/settings"
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
                        pathname === "/settings"
                          ? "border-teal-700 bg-teal-50 text-teal-950"
                          : "border-slate-200 bg-white/40 text-slate-700"
                      }`}
                    >
                      <Settings className="h-4 w-4 shrink-0" />
                      {t.nav.settings}
                    </Link>
                  </section>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                  <button
                    type="button"
                    onClick={toggleLocaleQuick}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-700"
                  >
                    {locale === "en" ? "Bahasa: EN → ID" : "Bahasa: ID → EN"}
                  </button>
                  {user ? (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-700"
                    >
                      {t.nav.signOut}
                    </button>
                  ) : (
                    <div className="flex gap-1.5">
                      <Link
                        href="/login"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-700"
                      >
                        {t.nav.signIn}
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg bg-[#426477] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white"
                      >
                        {t.nav.createAccount}
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile safety dock: the three things that matter under stress. */}
      <nav
        aria-label={t.nav.mobileDockAria}
        className="mobile-safety-dock fixed inset-x-0 bottom-0 z-30 border-t border-slate-300 bg-[#fff9f0]/95 px-3 pt-2 backdrop-blur-md sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1.5">
          <Link
            href="/sos"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-red-600 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-sm"
          >
            <AlertTriangle className="h-3.5 w-3.5" /> {t.nav.sosShort}
          </Link>
          <Link
            href="/report"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#426477] py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white"
          >
            <FileWarning className="h-3.5 w-3.5" /> {t.nav.reportShort}
          </Link>
          <Link
            href="/support"
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white/50 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-800"
          >
            <HeartHandshake className="h-3.5 w-3.5" /> {t.nav.support}
          </Link>
        </div>
      </nav>
    </>
  );
}
