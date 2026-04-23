export function EventsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 12 }).map((_, idx) => (
        <div
          key={idx}
          className="flex min-h-[180px] animate-pulse flex-col justify-between overflow-hidden rounded-xl border border-transparent bg-neutral-0 dark:bg-neutral-50 pt-3 shadow-md shadow-black/4"
        >
          {/* Header */}
          <div className="flex items-start gap-2 px-3">
            <div className="h-[38px] w-[38px] min-w-[38px] rounded-sm bg-neutral-50 dark:bg-neutral-100" />
            <div className="min-w-0 flex-1 pt-1">
              <div className="h-3.5 w-full rounded bg-neutral-50 dark:bg-neutral-100" />
              <div className="mt-1.5 h-3.5 w-3/4 rounded bg-neutral-50 dark:bg-neutral-100" />
            </div>
          </div>
          {/* Outcome rows */}
          <div className="flex flex-col gap-1.5 px-3 pb-2">
            <div className="mt-0.5 pb-1">
              {[0, 1].map((r) => (
                <div key={r} className={r === 0 ? "mb-2" : ""}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="h-3.5 flex-1 rounded bg-neutral-50 dark:bg-neutral-100" />
                    <div className="flex shrink-0 items-center gap-1">
                      <div className="mr-1 h-4 w-8 rounded bg-neutral-50 dark:bg-neutral-100" />
                      <div className="h-[27px] w-10 rounded-xs bg-neutral-50 dark:bg-neutral-100" />
                      <div className="h-[27px] w-10 rounded-xs bg-neutral-50 dark:bg-neutral-100" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {/* Footer */}
            <div className="flex items-center justify-between">
              <div className="h-3 w-16 rounded bg-neutral-50 dark:bg-neutral-100" />
              <div className="flex gap-0.5">
                <div className="h-7 w-7 rounded-sm bg-neutral-50 dark:bg-neutral-100" />
                <div className="h-7 w-7 rounded-full bg-neutral-50 dark:bg-neutral-100" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
