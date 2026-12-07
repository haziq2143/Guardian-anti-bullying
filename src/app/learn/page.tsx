"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, CheckCircle2, Info } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageTransition } from "@/components/MotionPrimitives";

interface ProgressEntry {
  pathSlug: string;
  scenarioId: string;
  selectedChoice: string;
}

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
      <div className="g-page-head">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900">
              <BookOpen className="h-3.5 w-3.5" />
              {t.learn.badge}
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {t.learn.title}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">
              {t.learn.subtitle}
            </p>
          </div>

          <div className="min-w-[190px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
              <span>{t.learn.completedLabel}</span>
              <span className="text-teal-800">
                {completedCount} / {totalScenarios}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-teal-700"
              />
            </div>
          </div>
        </div>

        {notice && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs text-teal-900">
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
          {t.learn.paths.map((path) => {
            const doneInPath = path.scenarios.filter(
              (s) => answers[`${path.slug}:${s.id}`]
            ).length;
            const active = path.slug === activePath.slug;
            return (
              <button
                key={path.slug}
                type="button"
                onClick={() => setSelectedSlug(path.slug)}
                className={`rounded-2xl border p-3.5 text-left transition active:scale-[0.99] ${
                  active
                    ? "border-teal-700 bg-teal-50/80 text-teal-950 ring-1 ring-teal-200"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span className="block text-[10px] font-bold uppercase text-teal-800">
                  {path.audience}
                </span>
                <span className="mt-1 block text-xs font-bold">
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
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activePath.slug}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          <div className="rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
              {activePath.audience}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              {activePath.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {activePath.summary}
            </p>
          </div>

          {activePath.scenarios.map((scenario) => {
            const chosenId = answers[`${activePath.slug}:${scenario.id}`];
            const chosenOption = scenario.options.find(
              (o) => o.id === chosenId
            );

            return (
              <div
                key={scenario.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {scenario.title}
                  </h3>
                  {chosenOption && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-900">
                      <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                      {t.learn.answeredBadge}
                    </span>
                  )}
                </div>
                <p className="mt-2.5 rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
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
                        className={`w-full rounded-2xl border p-4 text-left text-xs leading-relaxed transition active:scale-[0.99] sm:text-sm ${
                          selected
                            ? opt.isRecommended
                              ? "border-teal-600 bg-teal-50 text-teal-950 ring-1 ring-teal-200"
                              : "border-amber-500 bg-amber-50 text-amber-950 ring-1 ring-amber-200"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span className="font-semibold">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence>
                  {chosenOption && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`mt-4 rounded-2xl border p-4 text-xs leading-relaxed ${
                        chosenOption.isRecommended
                          ? "border-teal-200 bg-teal-50 text-teal-950"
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
