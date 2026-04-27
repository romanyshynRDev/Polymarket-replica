"use client";

import { useEffect } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RegisterPromptDialog({ open, onOpenChange }: Props) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-black/40"
        onClick={() => onOpenChange(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-prompt-title"
        className="relative z-1 w-full max-w-md rounded-2xl border border-neutral-200 bg-background p-6 shadow-xl"
      >
        <h2 id="register-prompt-title" className="text-lg font-semibold text-text-primary">
          See more markets
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
          Create a free Polymarket account to browse the full catalog and trade on live outcomes.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-neutral-200 px-4 text-[14px] font-semibold text-text-primary transition hover:bg-neutral-50"
            onClick={() => onOpenChange(false)}
          >
            Not now
          </button>
          <a
            href="https://polymarket.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-brand-500 bg-brand-500 px-4 text-[14px] font-semibold text-white transition hover:bg-brand-600"
          >
            Sign up on Polymarket
          </a>
        </div>
      </div>
    </div>
  );
}
