import Link from "next/link";
import { Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-2xl items-center px-4 py-12 sm:px-6">
      <div className="g-card w-full p-6 text-center sm:p-10">
        <span className="g-icon-chip mx-auto">
          <Compass className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Page not found
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          The page you are looking for may have moved. You can return to the
          overview or open the support center for guidance.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[#426477] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#344e5b]"
          >
            <Home className="h-4 w-4" />
            Back to overview
          </Link>
          <Link
            href="/support"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Compass className="h-4 w-4" />
            Support center
          </Link>
        </div>
      </div>
    </div>
  );
}
