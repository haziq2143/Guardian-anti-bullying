"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  FileWarning,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";

interface WorkspaceLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface WorkspaceGroup {
  label: string;
  links: WorkspaceLink[];
}

export function CaseHandlerShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { locale, t } = usePreferences();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isId = locale === "id";

  const groups: WorkspaceGroup[] = [
    {
      label: isId ? "IKHTISAR" : "OVERVIEW",
      links: [
        {
          href: "/cases",
          label: isId ? "Dashboard kasus" : "Case dashboard",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      label: isId ? "OPERASIONAL KASUS" : "CASE OPERATIONS",
      links: [
        {
          href: "/cases#case-queue",
          label: isId ? "Antrean & tindak lanjut" : "Case queue & triage",
          icon: FileWarning,
        },
        {
          href: "/cases/safety-reviews",
          label: isId ? "Penilaian keselamatan" : "Victim safety reviews",
          icon: ShieldAlert,
        },
        {
          href: "/cases/patterns",
          label: isId ? "Analisis pola" : "Pattern analyzer",
          icon: Activity,
        },
      ],
    },
    {
      label: isId ? "REFERENSI" : "REFERENCES",
      links: [
        {
          href: "/insights",
          label: isId ? "Wawasan terlingkup" : "Scoped insights",
          icon: BarChart3,
        },
        {
          href: "/support",
          label: isId ? "Pusat dukungan" : "Support center",
          icon: HeartHandshake,
        },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const identityLabel = isId ? "PENANGAN KASUS" : "CASE HANDLER";

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900 xl:grid xl:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="border-b border-slate-200 bg-white px-4 py-4 xl:sticky xl:top-0 xl:h-screen xl:overflow-y-auto xl:border-b-0 xl:border-r xl:px-5 xl:py-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-800 text-white">
              <Shield className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg font-bold leading-tight tracking-tight text-slate-950">
                GUARDIAN
              </span>
              <span className="mt-0.5 block truncate text-[9px] font-bold uppercase tracking-[0.12em] text-teal-800">
                {identityLabel}
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={
              isId ? "Buka navigasi penangan kasus" : "Toggle case handler navigation"
            }
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 xl:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 xl:mt-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-900">
              {user?.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase() ?? "CH"}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-slate-900">
                {user?.name ?? identityLabel}
              </span>
              <span className="mt-0.5 block truncate text-[10px] text-slate-500">
                {user ? t.enums.roles[user.role] : identityLabel}
              </span>
            </span>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label={t.nav.signOut}
              title={t.nav.signOut}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-400 hover:text-slate-950"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav
          aria-label={
            isId ? "Navigasi ruang kerja penangan kasus" : "Case handler workspace navigation"
          }
          className={`${mobileMenuOpen ? "block" : "hidden"} mt-5 space-y-5 xl:block`}
        >
          {groups.map((group) => (
            <section key={group.label}>
              <h2 className="mb-2 px-2 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {group.label}
              </h2>
              <div className="space-y-1">
                {group.links.map((item) => {
                  const Icon = item.icon;
                  const itemPath = item.href.split("#")[0];
                  const active =
                    pathname === itemPath &&
                    (itemPath !== "/cases" || item.href === "/cases");
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? "bg-teal-50 text-teal-900 ring-1 ring-inset ring-teal-200"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-teal-800" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 xl:mt-8 xl:grid-cols-1">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
          >
            {isId ? "Situs publik" : "Public site"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/sos"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-3 text-[10px] font-bold text-white hover:bg-red-700"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {isId ? "SOS darurat" : "Emergency SOS"}
          </Link>
        </div>
      </aside>

      <div className="min-w-0 px-4 py-5 sm:px-6 xl:px-8 xl:py-7">
        {children}
      </div>
    </div>
  );
}
