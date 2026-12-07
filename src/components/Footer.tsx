"use client";

import Link from "next/link";
import { ArrowUpRight, Phone, Shield } from "lucide-react";
import { usePreferences } from "./PreferencesProvider";

export function Footer() {
  const { t } = usePreferences();

  const modules = [
    { href: "/sos", label: t.nav.sosNearby },
    { href: "/report", label: t.nav.report },
    { href: "/support", label: t.nav.support },
    { href: "/learn", label: t.nav.learn },
    { href: "/insights", label: t.nav.insights },
    { href: "/settings", label: t.nav.settings },
  ];

  return (
    <footer className="mt-20 bg-[#071d17] text-[#d8eadf]">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 sm:pb-10">
        <div className="grid gap-10 border-b border-white/10 pb-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="flex items-center gap-3">
              <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#f4f0e6]">
                <Shield className="h-5 w-5" strokeWidth={1.7} />
                <span className="absolute inset-[4px] rounded-full border border-white/10" />
              </span>
              <div>
                <p className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#f4f0e6]">
                  GUARDIAN
                </p>
                <p className="g-eyebrow text-[8px] text-emerald-100/55">
                  {t.footer.title}
                </p>
              </div>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-emerald-100/65">
              {t.footer.desc}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-100/45">
              <span>{t.nav.networkLabel}</span>
              <span className="h-3 w-px bg-white/15" />
              <span>GUARDIAN / 2026</span>
            </div>
          </div>

          <div className="lg:col-span-3">
            <p className="g-eyebrow text-[9px] text-emerald-100/45">
              {t.footer.quickModules}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {modules.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group inline-flex items-center gap-1 text-xs font-medium text-emerald-50/80 transition hover:text-white"
                >
                  {item.label}
                  <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <p className="g-eyebrow text-[9px] text-emerald-100/45">
              {t.footer.privacyTitle}
            </p>
            <p className="mt-4 text-xs leading-relaxed text-emerald-100/65">
              {t.footer.privacyDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <a
            href="tel:112"
            className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-red-200 transition hover:text-white"
          >
            <Phone className="h-3.5 w-3.5" />
            {t.nav.emergencyLine}
          </a>
          <p className="text-[10px] leading-relaxed text-emerald-100/35">
            {t.footer.privacyDesc.split(".")[0]}.
          </p>
        </div>
      </div>
    </footer>
  );
}
