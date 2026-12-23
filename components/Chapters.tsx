"use client";

import { useRef, type ReactNode } from "react";
import { span } from "@/lib/scroll-engine/math";
import { useActiveClip, useFrame } from "@/lib/scroll-engine/react";
import { localOf } from "@/lib/scroll-engine/timeline";
import { site } from "@/site.config";
import { RouteStrip } from "./RouteStrip";
import { Speedometer } from "./Speedometer";
import { StatCounter } from "./StatCounter";

const [warehouse, port, road, sea] = site.chapters;
const COUNT = site.chapters.length;
/** When each word of the port headline lands, matched to what the clip is showing. */
const PORT_BEATS = [0.06, 0.5, 0.82];

export function Chapters({ reduced }: { reduced: boolean }) {
  const active = useActiveClip();
  return (
    <div className="sticky top-0 h-svh overflow-hidden">
      <Chapter i={0} active={active} chapter={warehouse}>
        <h1 className="headline text-[min(17.5vw,17svh)] md:text-[min(14vw,25svh)]">
          {warehouse.headline.map((l) => <span key={l} className="block">{l} </span>)}
        </h1>
        <p className="mt-auto max-w-[44ch] text-lg md:text-xl">{warehouse.body}</p>
      </Chapter>

      <Chapter i={1} active={active} chapter={port}>
        <PortHeadline reduced={reduced} />
        <p className="mt-5 max-w-[34ch] text-lg md:text-xl">{port.body}</p>
        <dl className="hud mt-auto flex flex-wrap gap-x-12 gap-y-3">
          {site.stats.map((s) => <StatCounter key={s.label} {...s} clip={1} reduced={reduced} />)}
        </dl>
      </Chapter>

      <Chapter i={2} active={active} chapter={road}>
        <h2 className="headline text-[min(27vw,20svh)] md:text-[min(20vw,30svh)]">
          {road.headline.map((l) => <span key={l} className="block md:inline">{l} </span>)}
        </h2>
        <p className="mt-4 max-w-[34ch] text-lg md:text-xl">{road.body}</p>
        <div className="hud mt-auto flex flex-col-reverse gap-4 md:flex-row md:items-end md:gap-12">
          <RouteStrip reduced={reduced} />
          {!reduced && <Speedometer />}
        </div>
      </Chapter>

      <Chapter i={3} active={active} chapter={sea}>
        <div className="mt-auto">
          <SeaHeadline reduced={reduced} />
          <div className="mt-5 flex flex-col items-start gap-5 md:flex-row md:items-center md:gap-10">
            <a
              href="#quote"
              className="button shrink-0"
              onFocus={() => active !== 3 && document.getElementById("sea")?.scrollIntoView({ behavior: "instant" })}
            >
              {site.quote.cta}
            </a>
            <p className="max-w-[38ch] text-lg md:text-xl">{sea.body}</p>
          </div>
        </div>
      </Chapter>
    </div>
  );
}

function Chapter({ i, active, chapter, children }: { i: number; active: number; chapter: { id: string; rail: string; describe: string }; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useFrame(({ progress }) => {
    const local = localOf(progress, COUNT, i);
    const enter = i === 0 ? 1 : span(local, 0.02, 0.12);
    const leave = i === COUNT - 1 ? 0 : span(local, 0.88, 0.98);
    root.current?.style.setProperty("--in", String(Math.min(enter, 1 - leave)));
  });
  return (
    <section ref={root} aria-label={chapter.rail} data-live={i === active} className="chapter chapter-pad flex flex-col" style={i === 0 ? { opacity: "var(--in, 1)" } : undefined}>
      {children}
      <p className="sr-only">Film: {chapter.describe}</p>
    </section>
  );
}

function PortHeadline({ reduced }: { reduced: boolean }) {
  const lines = useRef<(HTMLSpanElement | null)[]>([]);
  useFrame(({ progress }) => {
    const local = localOf(progress, COUNT, 1);
    lines.current.forEach((el, i) => {
      if (!el) return;
      const t = reduced ? 1 : span(local, PORT_BEATS[i], PORT_BEATS[i] + 0.07);
      el.style.opacity = String(t);
      el.style.transform = `translateY(${(1 - t) * -18}%)`;
    });
  });
  return (
    <h2 className="headline text-[min(23vw,15svh)] md:text-[min(13vw,18svh)]">
      {port.headline.map((l, i) => <span key={l} ref={(el) => { lines.current[i] = el; }} className="block will-change-transform">{l} </span>)}
    </h2>
  );
}

/** The letters widen from condensed to expanded as the camera pulls back. */
function SeaHeadline({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLHeadingElement>(null);
  useFrame(({ progress, index }) => {
    if (index !== 3 || !root.current) return;
    const t = reduced ? 1 : span(localOf(progress, COUNT, 3), 0.1, 0.95);
    root.current.style.fontStretch = `${(62 + 63 * t).toFixed(1)}%`;
  });
  return (
    <h2 ref={root} className="headline text-[min(15.5vw,17svh)] md:text-[min(8.4vw,21svh)]">
      {sea.headline.map((l) => <span key={l} className="block md:inline">{l} </span>)}
    </h2>
  );
}
