"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Phone, Shield } from "lucide-react";
import { usePreferences } from "./PreferencesProvider";

export function Footer() {
  const pathname = usePathname();
  const { t, locale } = usePreferences();

  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/cases" ||
    pathname.startsWith("/cases/")
  ) {
    return null;
  }

  const modules = [
    { href: "/sos", label: t.nav.sosNearby },
    { href: "/report", label: t.nav.report },
    { href: "/support", label: t.nav.support },
    { href: "/learn", label: t.nav.learn },
    { href: "/insights", label: t.nav.insights },
    { href: "/safe-zone", label: t.nav.safeZone },
    { href: "/recovery", label: t.nav.recovery },
    { href: "/community", label: t.nav.community },
    {
      href: "/safeguarding",
      label: locale === "id" ? "Protokol Perlindungan" : "Safeguarding",
    },
    { href: "/settings", label: t.nav.settings },
  ];

  return (
    <footer className="mt-20 bg-[#f7f0e5] text-slate-800">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 sm:pb-10">
        <div className="grid gap-10 border-b border-slate-300 pb-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="flex items-center gap-3">
              <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-sky-300 bg-white text-[#426477]">
                <Shield className="h-5 w-5" strokeWidth={1.7} />
                <span className="absolute inset-[4px] rounded-full border border-sky-200" />
              </span>
              <div>
                <p className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#426477]">
                  GUARDIAN
                </p>
                <p className="g-eyebrow text-[8px] text-slate-600">
                  {t.footer.title}
                </p>
              </div>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-700">
              {t.footer.desc}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600">
              <span>{t.nav.networkLabel}</span>
              <span className="h-3 w-px bg-slate-300" />
              <span>GUARDIAN / 2026</span>
            </div>
          </div>

          <div className="lg:col-span-3">
            <p className="g-eyebrow text-[9px] text-slate-600">
              {t.footer.quickModules}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {modules.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group inline-flex items-center gap-1 text-xs font-medium text-slate-700 transition hover:text-[#426477]"
                >
                  {item.label}
                  <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <p className="g-eyebrow text-[9px] text-slate-600">
              {t.footer.privacyTitle}
            </p>
            <p className="mt-4 text-xs leading-relaxed text-slate-700">
              {t.footer.privacyDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <a
            href="tel:112"
            className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-red-700 transition hover:text-red-900"
          >
            <Phone className="h-3.5 w-3.5" />
            {t.nav.emergencyLine}
          </a>
          <p className="text-[10px] leading-relaxed text-slate-600">
            {t.footer.privacyDesc.split(".")[0]}.
          </p>
        </div>
      </div>
    </footer>
  );
}
