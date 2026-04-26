"use client";

import type { GammaEvent } from "@/state/types/polymarket";
import { formatCompactUsd } from "./format";

function RewardsIcon() {
  return (
    <button
      type="button"
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm text-text-secondary transition duration-150 hover:bg-black/5 active:scale-[0.97]"
      aria-label="Rewards"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 18 18" fill="none">
        <line x1="9" y1="5.25" x2="9" y2="16.25" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d="M3.75,3.5c0-.966,.784-1.75,1.75-1.75,2.589,0,3.5,3.5,3.5,3.5h-3.5c-.966,0-1.75-.784-1.75-1.75Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d="M12.5,5.25h-3.5s.911-3.5,3.5-3.5c.966,0,1.75,.784,1.75,1.75s-.784,1.75-1.75,1.75Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d="M14.25,8.25v6c0,1.105-.895,2-2,2H5.75c-1.105,0-2-.895-2-2v-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <rect x="1.75" y="5.25" width="14.5" height="3" rx="1" ry="1" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    </button>
  );
}

function BookmarkIcon() {
  return (
    <button
      type="button"
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-text-secondary transition duration-150 hover:bg-black/5 active:scale-[0.97]"
      aria-label="Add to favorites"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
    </button>
  );
}

/** Polymarket-style: solid dot + softly breathing halo (see `.live-dot-halo` in globals.css). */
function LiveIndicator() {
  return (
    <div className="relative ml-1 flex h-5 items-center gap-1.5">
      <span className="relative inline-flex size-[11px] shrink-0 items-center justify-center overflow-visible" aria-hidden>
        <span className="live-dot-halo absolute inset-0 rounded-full bg-red-500/40" />
        <span className="live-dot-core relative z-10 size-[5px] rounded-full bg-red-600" />
      </span>
      <span className="text-[12px] font-semibold uppercase leading-none tracking-wide text-red-600">LIVE</span>
    </div>
  );
}

type CardFooterProps = {
  event: GammaEvent;
  variant?: "default" | "live" | "esports";
  gameType?: string;
  gameTime?: string;
};

export function CardFooter({ event, variant = "default", gameType, gameTime }: CardFooterProps) {
  const tag = event.tags?.find((t) => !["esports", "sports"].includes(t.slug?.toLowerCase() ?? ""));

  return (
    <div className="relative z-10 flex w-full items-center text-[13px] text-text-secondary">
      <div className="flex w-full items-center justify-between gap-2 overflow-visible whitespace-nowrap">
        <div className="flex flex-row items-center gap-1">
          {variant === "live" ? (
            <>
              <LiveIndicator />
              {tag && (
                <>
                  <span className="mx-px opacity-50">·</span>
                  <span className="cursor-pointer text-text-secondary hover:text-text-tertiary">{tag.label}</span>
                </>
              )}
            </>
          ) : (
            <>
              <p className="text-text-secondary">
                <span className="uppercase">{formatCompactUsd(event.volume)} </span>
                Vol.
              </p>
              {(gameType || tag) && (
                <>
                  <span className="mx-px opacity-50">·</span>
                  <span className="cursor-pointer text-text-secondary hover:text-text-tertiary">{gameType ?? tag?.label}</span>
                </>
              )}
              {gameTime && (
                <>
                  <span className="mx-px opacity-50">·</span>
                  <span>{gameTime}</span>
                </>
              )}
            </>
          )}
        </div>
        <div className="flex items-center justify-center">
          <div className="flex">
            {variant === "default" && <RewardsIcon />}
            <BookmarkIcon />
          </div>
        </div>
      </div>
    </div>
  );
}

