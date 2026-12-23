"use client";

import { useRef } from "react";
import { span } from "@/lib/scroll-engine/math";
import { useFrame } from "@/lib/scroll-engine/react";
import { localOf } from "@/lib/scroll-engine/timeline";
import { site } from "@/site.config";

const format = new Intl.NumberFormat("en");

/** Counts up as you scroll through the lift, and back down if you scroll back. */
export function StatCounter({ value, label, clip, reduced }: { value: number; label: string; clip: number; reduced: boolean }) {
  const out = useRef<HTMLSpanElement>(null);
  const shown = useRef(-1);
  useFrame(({ progress }) => {
    const t = reduced ? 1 : span(localOf(progress, site.chapters.length, clip), 0.08, 0.84);
    const next = Math.round(value * t);
    if (next === shown.current || !out.current) return;
    shown.current = next;
    out.current.textContent = format.format(next);
  });
  return (
    <div className="flex flex-col-reverse border-t border-white/60 pt-2">
      <dt className="label">{label}</dt>
      <dd className="figure text-4xl md:text-6xl">
        <span className="sr-only">{format.format(value)}</span>
        <span aria-hidden className="relative inline-block">
          <span className="invisible">{format.format(value)}</span>
          <span ref={out} className="absolute left-0 top-0">0</span>
        </span>
      </dd>
    </div>
  );
}
