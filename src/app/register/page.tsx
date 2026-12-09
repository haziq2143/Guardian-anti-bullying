"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileWarning,
  HeartHandshake,
  Info,
  Radio,
  ShieldPlus,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { PageTransition } from "@/components/MotionPrimitives";

export default function RegisterPage() {
  const { refreshUser } = useAuth();
  const { t, locale, notify } = usePreferences();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      // One account type only: GUARDIAN member. Responder capability is
      // requested later from the member dashboard after verification.
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          preferredLanguage: locale,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? t.auth.regFailed);
        return;
      }
      await refreshUser();
      notify(`${t.settings.signedInAs}: ${name}`, "success");
      router.push("/");
    } catch {
      setError(t.common.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12">
        <div className="relative overflow-hidden bg-[#B9DCEB] p-7 text-[#426477] sm:p-9 lg:col-span-5">
          <div aria-hidden="true" className="g-grid-reveal absolute inset-0 opacity-60" />
          <div
            aria-hidden="true"
            className="g-radar pointer-events-none absolute -bottom-44 -left-24 h-[440px] w-[440px] opacity-80"
          />
          <div className="relative flex h-full flex-col justify-between gap-8">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#426477]/20 bg-white/50">
                  <ShieldPlus className="h-4 w-4" />
                </span>
                <span className="g-eyebrow text-[9px] text-slate-700">
                  {t.memberDashboard.membershipLabel}
                </span>
              </div>
              <h1 className="g-display mt-6 text-4xl text-[#344e5b] sm:text-[2.9rem]">
                {t.auth.registerTitle}
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-6 text-slate-700">
                {t.auth.registerSub}
              </p>

              <p className="mt-6 flex items-center gap-2 border-t border-[#426477]/20 pt-5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-700">
                <Users className="h-3.5 w-3.5" />
                {t.auth.memberNoticeTitle}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                {t.auth.memberNoticeBody}
              </p>

              <ul className="mt-5 space-y-2.5">
                {t.auth.memberCapabilities.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[#426477]/20 pt-4 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-700">
              <span className="flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5" /> {t.auth.memberPillSos}
              </span>
              <span className="flex items-center gap-1.5">
                <FileWarning className="h-3.5 w-3.5" /> {t.auth.memberPillReport}
              </span>
              <span className="flex items-center gap-1.5">
                <HeartHandshake className="h-3.5 w-3.5" /> {t.auth.memberPillSupport}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-9 lg:col-span-7">
          <div className="flex items-center gap-2">
            <span className="h-px w-8 bg-red-600" />
            <span className="g-eyebrow text-[9px] text-slate-500">
              {t.nav.createAccount}
            </span>
          </div>
          <h2 className="mt-4 font-display text-3xl font-semibold text-slate-950">
            {t.auth.step2Details}
          </h2>

          <div className="mt-4 flex items-start gap-2 border border-amber-300 bg-amber-50/70 px-3.5 py-2.5 text-[10px] leading-relaxed text-amber-950">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-800" />
            <p>{t.auth.responderCapabilityNote}</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <div>
              <label className="g-eyebrow block text-[9px] text-slate-500">
                {t.auth.fullNameLabel}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.auth.namePlaceholder}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="g-eyebrow block text-[9px] text-slate-500">
                  {t.auth.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                />
              </div>
              <div>
                <label className="g-eyebrow block text-[9px] text-slate-500">
                  {t.auth.passwordMinLabel}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#426477] px-4 py-3.5 text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:bg-[#344e5b] active:scale-[0.995] disabled:opacity-60"
            >
              {submitting ? t.auth.creatingAccountBtn : t.auth.createAccountBtn}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </button>
          </form>

          <p className="mt-6 border-t border-slate-200 pt-5 text-center text-xs text-slate-600">
            {t.auth.alreadyRegistered}{" "}
            <Link
              href="/login"
              className="font-bold text-teal-800 underline decoration-teal-300 underline-offset-4 hover:text-teal-950"
            >
              {t.auth.signInHere}
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
