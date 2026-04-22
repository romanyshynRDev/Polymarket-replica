export default function Home() {
  return (
    <main className="flex-1">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6">
        <h1 className="text-[28px] font-semibold tracking-tight">
          Bootstrap complete
        </h1>
        <p className="mt-2 text-[14px] text-[color:var(--pm-text-secondary)]">
          Next.js + TypeScript + Tailwind are set up. Next milestone will start
          building the Polymarket shell (nav, grid, cards).
        </p>
        <div
          className="mt-8 rounded-[var(--pm-radius-lg)] bg-[color:var(--pm-surface-1)] p-6"
          style={{ boxShadow: "var(--pm-shadow-card)" }}
        >
          <div className="text-[13px] text-[color:var(--pm-text-tertiary)]">
            Design tokens check
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="rounded-full bg-[color:var(--pm-blue)]/20 px-3 py-1 text-[12px] text-[color:var(--pm-blue)]">
              --pm-blue
            </div>
            <div className="rounded-full bg-[color:var(--pm-green)]/20 px-3 py-1 text-[12px] text-[color:var(--pm-green)]">
              --pm-green
            </div>
            <div className="rounded-full bg-[color:var(--pm-red)]/20 px-3 py-1 text-[12px] text-[color:var(--pm-red)]">
              --pm-red
            </div>
            <div className="ml-auto text-[12px] text-[color:var(--pm-text-tertiary)]">
              maxWidth 1200px
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
