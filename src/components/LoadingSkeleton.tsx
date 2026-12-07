export function PageSkeleton({
  title = "Loading workspace...",
  cards = 3,
}: {
  title?: string;
  cards?: number;
}) {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">{title}</span>
      <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
        <div className="h-4 w-36 rounded-full bg-slate-200" />
        <div className="mt-3 h-7 w-72 max-w-full rounded-lg bg-slate-200" />
        <div className="mt-2 h-4 w-96 max-w-full rounded-lg bg-slate-100" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="h-4 w-24 rounded-full bg-slate-200" />
            <div className="mt-3 h-5 w-48 rounded-lg bg-slate-200" />
            <div className="mt-3 space-y-2">
              <div className="h-3 w-full rounded bg-slate-100" />
              <div className="h-3 w-5/6 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
