"use client";

import Image from "next/image";
import Link from "next/link";
import type { GammaEvent } from "@/state/types/polymarket";
import { parseOutcomes } from "@/state/types/polymarket";
import { formatPercent } from "./format";
import { CardFooter } from "./CardFooter";

const TEAM_COLORS = [
  "var(--color-brand-500)",
  "rgb(224, 0, 0)",
];

export function VersusContent({ event }: { event: GammaEvent }) {
  const market = event.markets?.[0];
  const outcomes = market ? parseOutcomes(market) : [];

  const teams = outcomes.slice(0, 2).map((o, i) => ({
    name: o.name,
    price: o.price,
    color: TEAM_COLORS[i] ?? TEAM_COLORS[0],
  }));

  const gameTag = event.tags?.find((t) =>
    ["dota-2", "dota2", "lol", "league-of-legends", "csgo", "cs2", "valorant"].some(
      (k) => t.slug?.toLowerCase().includes(k)
    )
  );
  const gameType = gameTag?.label;

  return (
    <>
      {/* Team rows */}
      <Link
        href={`/events/${event.id}`}
        className="flex w-full cursor-pointer flex-col items-center gap-1 px-3"
      >
        {teams.map((team, i) => (
          <div key={i} className="group flex h-9 w-full items-center justify-between">
            <div className="flex w-full items-center gap-2">
              <div className="relative size-7 overflow-hidden rounded-sm">
                {event.icon ? (
                  <Image
                    src={event.icon}
                    alt=""
                    fill
                    sizes="100vw"
                    className="object-contain"
                  />
                ) : (
                  <div className="size-full bg-neutral-50" />
                )}
              </div>
              <p className="text-[14px] font-medium decoration-2 group-hover:underline">
                {team.name}
              </p>
            </div>
            <p className="whitespace-nowrap text-[18px] font-semibold">
              {formatPercent(team.price)}
            </p>
          </div>
        ))}
      </Link>

      {/* Team color buttons + footer */}
      <div className="flex flex-col justify-end gap-1.5 px-3 pb-2">
        <div className="flex h-fit items-end justify-between gap-2">
          {teams.map((team, i) => (
            <Link
              key={i}
              href={`/events/${event.id}?outcomeIndex=${i}`}
              className="group relative inline-flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-sm bg-transparent px-2 py-2 transition duration-150 active:scale-[0.97]"
            >
              <div className="z-[1] flex min-w-0 items-center gap-x-1.5">
                <p
                  className="truncate text-[14px] font-semibold transition group-hover:text-white"
                  style={{ color: team.color }}
                >
                  {team.name}
                </p>
              </div>
              <div
                className="absolute inset-0 z-0 rounded-sm opacity-10 transition group-hover:opacity-100"
                style={{ backgroundColor: team.color }}
              />
            </Link>
          ))}
        </div>
        <CardFooter event={event} variant="esports" gameType={gameType} />
      </div>
    </>
  );
}
