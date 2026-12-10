"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, KeyRound, ShieldCheck } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { usePreferences } from "./PreferencesProvider";

const DEMO_LOGIN_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN !== "false";

export function DemoQuickLogin({
  onSuccessRedirect = true,
}: {
  onSuccessRedirect?: boolean;
}) {
  const { user, refreshUser } = useAuth();
  const { t, notify } = usePreferences();
  const router = useRouter();
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!DEMO_LOGIN_ENABLED) {
    return null;
  }

  const handleQuickLogin = async (
    email: string,
    label: string,
    redirect: string
  ) => {
    setBusyEmail(email);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: "GuardianDemo2026!",
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? t.demo.loginFailed);
        return;
      }
      await refreshUser();
      notify(`${t.settings.signedInAs}: ${label}`, "success");
      if (onSuccessRedirect) {
        router.push(redirect);
      }
    } catch {
      setError(t.common.networkError);
    } finally {
      setBusyEmail(null);
    }
  };

  return (
    <section className="g-card overflow-hidden">
      <div className="grid gap-5 border-b border-slate-100 bg-[#fffdf9] p-5 lg:grid-cols-[1fr_auto] lg:items-end sm:p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white px-3 py-1">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
            <span className="g-eyebrow text-[9px] text-teal-800">
              {t.demo.badge}
            </span>
          </div>
          <h2 className="mt-3 font-display text-2xl font-semibold leading-tight text-slate-950 sm:text-3xl">
            {t.demo.title}
          </h2>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-600">
            {t.demo.subtitle}{" "}
            <code className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-900">
              {t.demo.passwordLabel}
            </code>
          </p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5">
          <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-teal-900">
            <KeyRound className="h-3.5 w-3.5 text-teal-700" />
            {t.demo.flowTitle}
          </p>
          <p className="mt-1.5 max-w-xs text-[10px] leading-relaxed text-slate-600">
            {t.demo.flowSteps}
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mx-5 mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 sm:mx-6"
        >
          {error}
        </p>
      )}

      <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        {t.demo.accounts.map((acc) => {
          const isCurrent = user?.email === acc.email;
          return (
            <button
              key={acc.email}
              type="button"
              disabled={busyEmail !== null}
              onClick={() =>
                void handleQuickLogin(acc.email, acc.label, acc.redirect)
              }
              className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition active:scale-[0.995] disabled:opacity-60 ${
                isCurrent
                  ? "border-teal-300 bg-teal-50/80"
                  : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-teal-300 hover:bg-teal-50/40 hover:shadow-sm"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-slate-950">
                    {busyEmail === acc.email ? t.demo.signingIn : acc.label}
                  </span>
                  <span
                    className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.08em] ${
                      isCurrent
                        ? "border-teal-700 bg-teal-700 text-white"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {isCurrent ? t.demo.activePill : acc.badge}
                  </span>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-slate-600">
                  {acc.note}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                <span className="truncate font-mono text-[9px] font-medium text-teal-800">
                  {acc.email}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-900" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
