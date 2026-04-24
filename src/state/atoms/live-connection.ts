import { atom } from "jotai";

/**
 * Transport currently feeding live prices.
 *
 * - "ws"       — CLOB WebSocket is connected and recently delivered a message.
 * - "polling"  — no WS yet or WS is silent; HTTP polling is the source.
 * - "offline"  — nothing is running (initial state / page hidden).
 *
 * The polling hook inspects this atom to avoid hitting Gamma when WS is
 * healthy. The chart reads it to decide whether to pulse the live marker.
 */
export type LiveConnectionMode = "ws" | "polling" | "offline";

export type LiveConnectionState = {
  mode: LiveConnectionMode;
  /** Unix-seconds timestamp of the most recent update from any source. */
  lastMessageAt: number;
};

export const liveConnectionAtom = atom<LiveConnectionState>({
  mode: "offline",
  lastMessageAt: 0,
});

/** How long after the last WS message we consider the socket still "fresh". */
export const WS_FRESHNESS_WINDOW_SEC = 15;
