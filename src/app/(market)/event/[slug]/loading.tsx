export default function EventDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-[938px] px-4 pb-24 pt-4 lg:px-6 lg:pt-6">
      <div className="mb-3 h-4 w-24 animate-pulse rounded bg-neutral-50" />

      <div className="flex items-start gap-4">
        <div className="h-14 w-14 shrink-0 animate-pulse rounded-md bg-neutral-50" />
        <div className="min-w-0 flex-1">
          <div className="h-6 w-4/5 animate-pulse rounded bg-neutral-50" />
          <div className="mt-2 h-4 w-40 animate-pulse rounded bg-neutral-50" />
        </div>
      </div>

      <div className="mt-6 rounded-lg bg-neutral-0 p-4 shadow-sm shadow-black/4 dark:bg-neutral-50">
        <div className="flex items-end justify-between">
          <div>
            <div className="h-4 w-56 animate-pulse rounded bg-neutral-50" />
            <div className="mt-2 h-8 w-20 animate-pulse rounded bg-neutral-50" />
          </div>
          <div className="h-7 w-[260px] animate-pulse rounded-md bg-neutral-50" />
        </div>
        <div className="mt-3 h-[240px] animate-pulse rounded bg-neutral-50" />
      </div>

      <div className="mt-6 space-y-0 rounded-lg bg-neutral-0 shadow-sm shadow-black/4 dark:bg-neutral-50">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-t border-border px-4 py-4 first:border-t-0"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-3/5 animate-pulse rounded bg-neutral-50" />
              <div className="h-[6px] w-full animate-pulse rounded-full bg-neutral-50" />
            </div>
            <div className="h-6 w-12 animate-pulse rounded bg-neutral-50" />
            <div className="flex gap-2">
              <div className="h-9 w-[88px] animate-pulse rounded-sm bg-neutral-50" />
              <div className="h-9 w-[88px] animate-pulse rounded-sm bg-neutral-50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
