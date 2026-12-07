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
  const { t } = usePreferences();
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

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="g-page-head">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900">
              <HeartHandshake className="h-3.5 w-3.5" />
              {t.support.badge}
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {t.support.title}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              {t.support.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/sos"
              className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-red-700"
            >
              {t.support.ctaSos}
            </Link>
            <Link
              href="/report"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t.support.ctaReport}
            </Link>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>{t.support.scopeTitle}</strong> {t.support.scopeBody}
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
                className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="support-tab-pill"
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 -z-10 rounded-xl bg-slate-900"
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Emergency Contacts */}
      <section className="rounded-3xl border border-red-200 bg-red-50/80 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-red-950">
          <PhoneCall className="h-4 w-4 text-red-700" />
          <h2 className="text-sm font-extrabold">{t.support.hotlinesTitle}</h2>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.support.contacts.map((c) => {
            const telNum = c.number.split("/")[0].trim();
            return (
              <a
                key={c.number}
                href={`tel:${telNum}`}
                className="rounded-2xl border border-red-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-red-400 hover:shadow-sm"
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

      {/* Guides Grid */}
      <StaggerGrid className="grid gap-5 md:grid-cols-2">
        {guides.map((guide) => (
          <StaggerCard key={guide.id}>
            <article className="flex h-full flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    guide.urgency === "IMMEDIATE"
                      ? "bg-red-100 text-red-800"
                      : guide.urgency === "PREP"
                      ? "bg-slate-100 text-slate-800"
                      : "bg-teal-100 text-teal-900"
                  }`}
                >
                  {t.support.urgencyLabels[guide.urgency]}
                </span>
                <h3 className="mt-2.5 text-base font-bold text-slate-900">
                  {guide.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {guide.subtitle}
                </p>

                <div className="mt-4 space-y-2.5">
                  <p className="text-xs font-bold text-teal-900">
                    {t.support.doThis}
                  </p>
                  {guide.steps.map((step, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-bold text-slate-800">
                  {t.support.avoidThis}
                </p>
                <div className="mt-2 space-y-1.5">
                  {guide.avoid.map((av, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                    >
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                      <span>{av}</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </StaggerCard>
        ))}
      </StaggerGrid>
    </PageTransition>
  );
}
