import { clamp } from "./math";

export interface Position {
  /** Clip on screen, 0-based. */
  index: number;
  /** Progress inside that clip, 0..1. */
  local: number;
}

/** Splits 0..1 into `count` equal clips. */
export function locate(progress: number, count: number): Position {
  const scaled = clamp(progress) * count;
  const index = Math.min(count - 1, Math.floor(scaled));
  return { index, local: scaled - index };
}

/** Progress of clip `i` even when it is off screen: 0 before it, 1 after it. */
export const localOf = (progress: number, count: number, i: number) => clamp(clamp(progress) * count - i);
