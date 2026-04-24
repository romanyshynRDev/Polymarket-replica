"use client";

import { Profiler, useMemo } from "react";

type Props = {
  id: string;
  children: React.ReactNode;
};

function formatMs(value: number) {
  return `${value.toFixed(2)}ms`;
}

export function DevProfiler({ id, children }: Props) {
  const enabled = process.env.NODE_ENV === "development";

  const onRender = useMemo(() => {
    if (!enabled) return undefined;

    return (
      profilerId: string,
      phase: "mount" | "update",
      actualDuration: number,
      baseDuration: number,
      startTime: number,
      commitTime: number
    ) => {
      // Keep logs compact and easy to compare "before/after".
      // eslint-disable-next-line no-console
      console.log(
        `[Profiler] ${profilerId} ${phase} actual=${formatMs(actualDuration)} base=${formatMs(baseDuration)} start=${formatMs(
          startTime
        )} commit=${formatMs(commitTime)}`
      );
    };
  }, [enabled]);

  if (!enabled || !onRender) return children;

  return (
    <Profiler id={id} onRender={onRender}>
      {children}
    </Profiler>
  );
}

