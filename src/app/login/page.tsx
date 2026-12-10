"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Lock, Shield } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { usePreferences } from "@/components/PreferencesProvider";
import { DemoQuickLogin } from "@/components/DemoQuickLogin";
import { PageTransition } from "@/components/MotionPrimitives";

export default function LoginPage() {
  const { refreshUser } = useAuth();
  const { t, notify } = usePreferences();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: { role: string; name: string };
      };
      if (!res.ok) {
        setError(data.error ?? t.auth.invalidCreds);
        return;
      }
      await refreshUser();
      if (data.user?.name) {
        notify(`${t.settings.signedInAs}: ${data.user.name}`, "success");
      }
      const role = data.user?.role;
      if (role === "CASE_HANDLER") {
        router.push("/cases");
      } else if (role === "COMMUNITY_LEADER") {
        router.push("/admin/community");
      } else if (role === "SUPER_ADMIN") {
        router.push("/admin");
      } else {
        // Members land on their unified dashboard, where the responder
        // capability status and CTA live together with SOS access.
        router.push("/");
      }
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
            className="g-radar pointer-events-none absolute -bottom-40 -right-24 h-[420px] w-[420px] opacity-80"
          />
          <div className="relative flex h-full flex-col justify-between gap-10">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#426477]/20 bg-white/50">
                  <Shield className="h-4 w-4" />
                </span>
                <span className="g-eyebrow text-[9px] text-slate-700">
                  {t.auth.loginHeroBadge}
                </span>
              </div>
              <h1 className="g-display mt-6 text-4xl text-[#344e5b] sm:text-[2.9rem]">
                {t.auth.loginHeroTitle}
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-6 text-slate-700">
                {t.auth.loginHeroBody}
              </p>

              <ul className="mt-8 space-y-3 border-t border-[#426477]/20 pt-5">
                {t.auth.loginBullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-3 text-xs leading-relaxed text-slate-700">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-700/25 text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="border-t border-[#426477]/20 pt-4 text-[10px] font-semibold uppercase leading-relaxed tracking-[0.1em] text-slate-600">
              {t.auth.loginEmergencyFoot}
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-9 lg:col-span-7">
          <div className="flex items-center gap-2">
            <span className="h-px w-8 bg-red-600" />
            <span className="g-eyebrow text-[9px] text-slate-500">
              {t.nav.signIn}
            </span>
          </div>
          <h2 className="mt-4 font-display text-3xl font-semibold text-slate-950">
            {t.auth.loginFormTitle}
          </h2>
          <p className="mt-1.5 text-xs text-slate-500">{t.auth.loginFormSub}</p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="g-eyebrow block text-[9px] text-slate-500"
              >
                {t.auth.emailLabel}
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@guardian.local"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="g-eyebrow block text-[9px] text-slate-500"
              >
                {t.auth.passwordLabel}
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#426477] px-4 py-3.5 text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:bg-[#344e5b] active:scale-[0.995] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {submitting ? t.auth.signingInBtn : t.auth.signInBtn}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </button>
          </form>

          <p className="mt-6 border-t border-slate-200 pt-5 text-center text-xs text-slate-600">
            {t.auth.newToGuardian}{" "}
            <Link
              href="/register"
              className="font-bold text-teal-800 underline decoration-teal-300 underline-offset-4 hover:text-teal-950"
            >
              {t.auth.createLink}
            </Link>
          </p>
        </div>
      </div>

      <div className="mt-8">
        <DemoQuickLogin />
      </div>
    </PageTransition>
  );
}
