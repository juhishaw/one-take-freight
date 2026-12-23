export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/** Where v sits between a and b, as 0..1. */
export const span = (v: number, a: number, b: number) => (a === b ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a)));

/**
 * Lerp that feels the same at 60 Hz and 120 Hz.
 * `rate` is roughly how many times per second the gap shrinks to a third.
 */
export const damp = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
