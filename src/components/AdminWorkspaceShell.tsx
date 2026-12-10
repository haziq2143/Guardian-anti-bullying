"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileWarning,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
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

export function AdminWorkspaceShell({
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
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isCommunityLeader = user?.role === "COMMUNITY_LEADER";
  const dashboardHref = isSuperAdmin ? "/admin" : "/admin/community";

  const groups: WorkspaceGroup[] = isSuperAdmin
    ? [
        {
          label: isId ? "IKHTISAR" : "OVERVIEW",
          links: [
            {
              href: "/admin",
              label: isId ? "Dashboard" : "Dashboard",
              icon: LayoutDashboard,
            },
          ],
        },
        {
          label: isId ? "KESELAMATAN & AKSES" : "SAFETY & ACCESS",
          links: [
            { href: "/admin/cases", label: t.nav.caseTriage, icon: FileWarning },
            {
              href: "/admin/case-handlers",
              label: isId ? "Pengangkatan Case Handler" : "Case Handler review",
              icon: UserCheck,
            },
            {
              href: "/admin/responders",
              label: isId ? "Verifikasi responder" : "Responder review",
              icon: ShieldCheck,
            },
            {
              href: "/admin/safe-zones",
              label: t.nav.safeZoneReview,
              icon: MapPin,
            },
          ],
        },
        {
          label: isId ? "KOMUNITAS & EDUKASI" : "COMMUNITY & EDUCATION",
          links: [
            {
              href: "/admin/volunteers",
              label: t.nav.volunteerReview,
              icon: Users,
            },
            {
              href: "/admin/communities",
              label: isId ? "Semua komunitas" : "All communities",
              icon: Building2,
            },
            {
              href: "/admin/community/proposals",
              label: isId ? "Proposal komunitas" : "Community proposals",
              icon: ClipboardCheck,
            },
            {
              href: "/admin/education/contributors",
              label: isId ? "Verifikasi ahli edukasi" : "Education experts",
              icon: BookOpen,
            },
            {
              href: "/admin/education/moderation",
              label: isId ? "Moderasi materi" : "Education moderation",
              icon: BookOpen,
            },
          ],
        },
      ]
    : isCommunityLeader
      ? [
          {
            label: isId ? "IKHTISAR" : "OVERVIEW",
            links: [
              {
                href: "/admin/community",
                label: isId ? "Dashboard komunitas" : "Community dashboard",
                icon: LayoutDashboard,
              },
            ],
          },
          {
            label: isId ? "OPERASIONAL KOMUNITAS" : "COMMUNITY OPERATIONS",
            links: [
              {
                href: "/admin/community/activities",
                label: t.nav.communityActivityReview,
                icon: CalendarDays,
              },
              {
                href: "/admin/community/members",
                label: isId ? "Anggota komunitas" : "Community members",
                icon: Users,
              },
            ],
          },
        ]
      : [];

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const identityLabel = isSuperAdmin
    ? (isId ? "SUPER ADMIN PLATFORM" : "PLATFORM SUPER ADMIN")
    : isCommunityLeader
      ? (isId ? "KETUA KOMUNITAS" : "COMMUNITY LEADER")
      : (isId ? "RUANG KERJA ADMIN" : "ADMIN WORKSPACE");

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900 xl:grid xl:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="border-b border-slate-200 bg-white px-4 py-4 xl:sticky xl:top-0 xl:h-screen xl:overflow-y-auto xl:border-b-0 xl:border-r xl:px-5 xl:py-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#426477] text-white">
              <Shield className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg font-bold leading-tight tracking-tight text-slate-950">
                GUARDIAN
              </span>
              <span className="mt-0.5 block truncate text-[9px] font-bold uppercase tracking-[0.12em] text-slate-500">
                {identityLabel}
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={isId ? "Buka navigasi admin" : "Toggle admin navigation"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 xl:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 xl:mt-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-800">
              {user?.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase() ?? "GU"}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-slate-900">
                {user?.name ?? (isId ? "Administrator" : "Administrator")}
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
          aria-label={isId ? "Navigasi ruang kerja admin" : "Admin workspace navigation"}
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
                    (pathname === itemPath ||
                      (itemPath === "/admin/communities" &&
                        pathname.startsWith("/admin/communities/"))) &&
                    (itemPath !== dashboardHref || item.href === dashboardHref);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-100"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? "text-indigo-700" : "text-slate-400"}`} />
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
