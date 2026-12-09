"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Info,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageTransition } from "@/components/MotionPrimitives";

interface ProgressEntry {
  pathSlug: string;
  scenarioId: string;
  selectedChoice: string;
}

const PATH_TONES = [
  "border-teal-200 bg-teal-50/60",
  "border-emerald-200 bg-emerald-50/50",
  "border-peach-100 bg-peach-50/70",
  "border-sunshine-100 bg-sunshine-50/70",
  "border-slate-200 bg-[#fffdf9]",
];

export default function LearnPage() {
  const { user } = useAuth();
  const { t, notify } = usePreferences();
  const [selectedSlug, setSelectedSlug] = useState(t.learn.paths[0].slug);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetch("/api/education/progress")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { progress?: ProgressEntry[] } | null) => {
        if (!data?.progress) return;
        const map: Record<string, string> = {};
        for (const p of data.progress) {
          map[`${p.pathSlug}:${p.scenarioId}`] = p.selectedChoice;
        }
        setAnswers(map);
      })
      .catch(() => {});
  }, [user]);

  const activePath =
    t.learn.paths.find((p) => p.slug === selectedSlug) ?? t.learn.paths[0];

  const handleSelectOption = async (
    pathSlug: string,
    scenarioId: string,
    optionId: string
  ) => {
    setAnswers((prev) => ({
      ...prev,
      [`${pathSlug}:${scenarioId}`]: optionId,
    }));
    setNotice(null);

    if (!user) {
      setNotice(t.learn.guestNotice);
      return;
    }

    setSavingId(scenarioId);
    try {
      const res = await fetch("/api/education/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pathSlug,
          scenarioId,
          selectedChoice: optionId,
        }),
      });
      if (res.ok) {
        setNotice(t.learn.savedNotice);
        notify(t.learn.savedNotice, "success");
      }
    } finally {
      setSavingId(null);
    }
  };

  const totalScenarios = t.learn.paths.reduce(
    (sum, p) => sum + p.scenarios.length,
    0
  );
  const completedCount = Object.keys(answers).length;
  const pct =
    totalScenarios > 0 ? Math.round((completedCount / totalScenarios) * 100) : 0;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sunshine">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-900">
              <BookOpen className="h-3.5 w-3.5" />
              {t.learn.badge}
            </div>
            <h1 className="font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
              {t.learn.title}
            </h1>
            <p className="max-w-xl text-sm leading-6 text-slate-600">
              {t.learn.subtitle}
            </p>
          </div>

          <div className="w-full min-w-[200px] rounded-2xl border border-amber-200 bg-white/80 p-4 sm:w-56">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
              <span>{t.learn.completedLabel}</span>
              <span className="font-mono text-teal-800">
                {completedCount} / {totalScenarios}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200/80">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-emerald-600"
              />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-600">
              {pct}% · {t.learn.pathCompletedSuffix}
            </p>
          </div>
        </div>

        {notice && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-2.5 text-xs text-teal-900">
            <span className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0" />
              {notice}
            </span>
            {!user && (
              <Link href="/login" className="font-bold underline">
                {t.learn.signInLink}
              </Link>
            )}
          </div>
        )}

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {t.learn.paths.map((path, idx) => {
            const doneInPath = path.scenarios.filter(
              (s) => answers[`${path.slug}:${s.id}`]
            ).length;
            const active = path.slug === activePath.slug;
            return (
              <button
                key={path.slug}
                type="button"
                onClick={() => setSelectedSlug(path.slug)}
                aria-pressed={active}
                className={`rounded-xl border p-3.5 text-left transition active:scale-[0.99] ${
                  active
                    ? "border-teal-600 bg-white text-teal-950 ring-2 ring-teal-200"
                    : `${PATH_TONES[idx % PATH_TONES.length]} text-slate-700 hover:border-slate-300 hover:bg-white`
                }`}
              >
                <span className="flex items-center justify-between">
                  <span className="g-eyebrow text-[9px] text-slate-500">
                    0{idx + 1}
                  </span>
                  {doneInPath === path.scenarios.length && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                  )}
                </span>
                <span className="mt-1.5 block text-[10px] font-bold uppercase tracking-[0.08em] text-teal-800">
                  {path.audience}
                </span>
                <span className="mt-1 block text-xs font-bold leading-snug">
                  {path.title}
                </span>
                <span className="mt-2 block text-[11px] font-medium text-slate-500">
                  {doneInPath}/{path.scenarios.length}{" "}
                  {t.learn.pathCompletedSuffix}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={activePath.slug}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          <div className="g-panel-sky flex flex-wrap items-start justify-between gap-3 p-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-teal-800">
                {activePath.audience}
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">
                {activePath.title}
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
                {activePath.summary}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-200 bg-white/80 text-teal-700">
              <Sparkles className="h-5 w-5" strokeWidth={1.7} />
            </span>
          </div>

          {activePath.scenarios.map((scenario, scenarioIdx) => {
            const chosenId = answers[`${activePath.slug}:${scenario.id}`];
            const chosenOption = scenario.options.find(
              (o) => o.id === chosenId
            );

            return (
              <div key={scenario.id} className="g-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-800 font-mono text-[11px] font-bold text-white">
                      {String(scenarioIdx + 1).padStart(2, "0")}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {scenario.title}
                    </h3>
                  </div>
                  {chosenOption && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                      {t.learn.answeredBadge}
                    </span>
                  )}
                </div>

                <p className="mt-3 rounded-xl border border-slate-200/70 bg-[#fffdf9] p-4 text-sm leading-relaxed text-slate-700">
                  {scenario.situation}
                </p>

                <div className="mt-4 space-y-2.5">
                  {scenario.options.map((opt) => {
                    const selected = chosenId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={savingId === scenario.id}
                        onClick={() =>
                          void handleSelectOption(
                            activePath.slug,
                            scenario.id,
                            opt.id
                          )
                        }
                        aria-pressed={selected}
                        className={`group flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left text-xs leading-relaxed transition active:scale-[0.995] sm:text-sm ${
                          selected
                            ? opt.isRecommended
                              ? "border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200"
                              : "border-amber-500 bg-amber-50 text-amber-950 ring-1 ring-amber-200"
                            : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/40"
                        }`}
                      >
                        <span className="font-medium">{opt.label}</span>
                        <ArrowRight
                          className={`h-4 w-4 shrink-0 transition ${
                            selected
                              ? "opacity-100"
                              : "text-slate-300 group-hover:translate-x-0.5 group-hover:text-teal-700"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence>
                  {chosenOption && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`mt-4 rounded-xl border p-4 text-xs leading-relaxed ${
                        chosenOption.isRecommended
                          ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                          : "border-amber-200 bg-amber-50 text-amber-950"
                      }`}
                    >
                      <strong>
                        {chosenOption.isRecommended
                          ? t.learn.recommendedPrefix
                          : t.learn.alternativePrefix}{" "}
                      </strong>
                      {chosenOption.feedback}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </PageTransition>
  );
}
