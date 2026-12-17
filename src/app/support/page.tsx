"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  HeartHandshake,
  PhoneCall,
  XCircle,
} from "lucide-react";
import { usePreferences } from "@/components/PreferencesProvider";
import {
  PageTransition,
  StaggerCard,
  StaggerGrid,
} from "@/components/MotionPrimitives";

export default function SupportCenterPage() {
  const { t, locale } = usePreferences();
  const [filter, setFilter] = useState<"ALL" | "IMMEDIATE" | "GUIDANCE" | "PREP">(
    "ALL"
  );

  const guides =
    filter === "ALL"
      ? t.support.guides
      : t.support.guides.filter((g) => g.urgency === filter);

  const tabs = [
    { key: "ALL" as const, label: t.support.filterAll },
    { key: "IMMEDIATE" as const, label: t.support.filterImmediate },
    { key: "GUIDANCE" as const, label: t.support.filterGuidance },
    { key: "PREP" as const, label: t.support.filterPrep },
  ];

  const urgencyTone = (urgency: string) =>
    urgency === "IMMEDIATE"
      ? "border-red-200 bg-red-50 text-red-800"
      : urgency === "PREP"
      ? "border-sunshine-200 bg-sunshine-50 text-amber-900"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sage">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-800">
              <HeartHandshake className="h-3.5 w-3.5" />
              {t.support.badge}
            </div>
            <h1 className="font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
              {t.support.title}
            </h1>
            <p className="max-w-xl text-sm leading-6 text-slate-600">
              {t.support.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/sos"
              className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98]"
            >
              {t.support.ctaSos}
            </Link>
            <Link
              href="/report"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {t.support.ctaReport}
            </Link>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>{t.support.scopeTitle}</strong> {t.support.scopeBody}{" "}
            <Link href="/safeguarding" className="font-bold underline hover:text-amber-900">
              {locale === "id"
                ? "Baca Protokol Perlindungan & Batasan Sistem"
                : "Read Safeguarding Protocol & System Limits"}
            </Link>
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                aria-pressed={active}
                className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "text-white"
                    : "border border-slate-200 bg-white/70 text-slate-600 hover:border-slate-300 hover:bg-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="support-tab-pill"
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 -z-10 rounded-xl bg-teal-800"
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Emergency contacts keep the urgent red language, but inside calm surfaces. */}
      <section className="rounded-2xl border border-red-200 bg-red-50/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-red-950">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white">
              <PhoneCall className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold">
                {t.support.hotlinesTitle}
              </h2>
              <p className="text-[11px] text-red-900/70">
                {t.support.scopeTitle}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-red-200 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-red-700">
            {t.support.urgencyLabels.IMMEDIATE}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.support.contacts.map((c) => {
            const telNum = c.number.split("/")[0].trim();
            return (
              <a
                key={c.number}
                href={`tel:${telNum}`}
                className="group rounded-xl border border-red-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md"
              >
                <p className="text-xs font-bold text-slate-900">{c.label}</p>
                <p className="mt-1 font-mono text-base font-extrabold text-red-700">
                  {c.number}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  {c.note}
                </p>
              </a>
            );
          })}
        </div>
      </section>

      <section className="g-card p-5 sm:p-6">
        <h2 className="g-section-title">
          {locale === "id" ? "Pelaporan lewat WhatsApp atau SMS" : "Reporting through WhatsApp or SMS"}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {locale === "id"
            ? "Nomor resmi dan bot tetap harus dikonfigurasi serta diverifikasi operator sebelum live. Hingga aktif, gunakan formulir web—pelapor melalui WhatsApp/SMS tidak boleh dianggap anonim."
            : "An official number and bot must be configured and verified by the operator before live use. Until active, use the web form—WhatsApp/SMS reports must not be labeled anonymous."}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            locale === "id" ? "Kirim kategori dan deskripsi singkat" : "Send category and a short description",
            locale === "id" ? "Pilih preferensi kontak aman" : "Choose a safe contact preference",
            locale === "id" ? "Jika ada bahaya, hubungi 112 atau layanan darurat" : "If in danger, call 112 or official emergency services",
          ].map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold leading-5 text-slate-700">
              {item}
            </div>
          ))}
        </div>
        <Link href="/report" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-teal-800 px-4 text-sm font-bold text-white">
          {locale === "id" ? "Buka pelaporan web aman" : "Open secure web reporting"}
        </Link>
      </section>

      {/* Guides Grid */}
      <StaggerGrid className="grid items-start gap-5 md:grid-cols-2">
        {guides.map((guide) => (
          <StaggerCard key={guide.id}>
            <article className="g-card flex h-full flex-col justify-between overflow-hidden">
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${urgencyTone(
                      guide.urgency
                    )}`}
                  >
                    {t.support.urgencyLabels[guide.urgency]}
                  </span>
                  <HeartHandshake className="h-4 w-4 text-slate-300" />
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold leading-tight text-slate-900">
                  {guide.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {guide.subtitle}
                </p>

                <div className="g-panel-sage mt-4 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                    <HeartHandshake className="h-3.5 w-3.5" />
                    {t.support.doThis}
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {guide.steps.map((step, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 bg-[#fffdf9] p-5 sm:px-6">
                <p className="text-xs font-bold text-slate-800">
                  {t.support.avoidThis}
                </p>
                <div className="mt-2 space-y-1.5">
                  {guide.avoid.map((av, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                    >
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                      <span>{av}</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </StaggerCard>
        ))}
      </StaggerGrid>

      {guides.length === 0 && (
        <div className="g-empty text-xs text-slate-500">
          {t.support.filterAll}
        </div>
      )}
    </PageTransition>
  );
}
