export function SkeletonFeed({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-[24px] bg-white dark:bg-[#151E2A] overflow-hidden card-soft animate-pulse"
          aria-hidden="true"
        >
          <div className="aspect-[16/10] bg-slate-200/80 dark:bg-slate-800" />
          <div className="p-4 space-y-3">
            <div className="h-5 w-3/4 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
            <div className="h-3.5 w-1/2 rounded-lg bg-slate-200/60 dark:bg-slate-800/70" />
            <div className="pt-2 flex gap-2">
              <div className="h-10 flex-1 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
              <div className="h-10 flex-1 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
              <div className="h-10 flex-1 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
