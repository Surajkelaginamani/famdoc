export function LoadingSkeleton({ count = 3 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="h-6 w-2/3 rounded-lg bg-slate-200" />
            <div className="h-6 w-20 rounded-full bg-slate-200" />
          </div>
          <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
          <div className="mt-4 flex flex-wrap gap-2">
            <div className="h-12 w-32 rounded-xl bg-slate-200" />
            <div className="h-12 w-40 rounded-xl bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
