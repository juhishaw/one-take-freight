"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { EngineProvider, usePrefersReducedMotion } from "@/lib/scroll-engine/react";
import type { FilmMode } from "@/lib/scroll-engine/scrubber";
import { site } from "@/site.config";
import { Chapters } from "./Chapters";
import { Header } from "./Header";
import { Rail } from "./Rail";
import { Stage } from "./Stage";

export function Experience({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [janky, setJanky] = useState(false);
  const [paused, setPaused] = useState(false);
  const mode: FilmMode = reduced || (janky && paused) ? "still" : janky ? "loop" : "scrub";
  const onJank = useCallback(() => setJanky(true), []);

  return (
    <EngineProvider track={track} clips={site.chapters.length} smoothing={site.scroll.smoothing}>
      <a href="#quote" className="button fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">Skip the film, go to the quote form</a>
      <Stage mode={mode} onJank={onJank} />
      <Header loopControl={janky && !reduced ? { paused, toggle: () => setPaused((p) => !p) } : undefined} />
      <Rail />
      <main>
        <div ref={track} className="relative" style={{ height: `${site.scroll.trackVh}vh` }}>
          {site.chapters.map((c, i) => (
            <span key={c.id} id={c.id} aria-hidden className="absolute left-0" style={{ top: `${((i + (i ? 0.3 : 0)) / site.chapters.length) * (site.scroll.trackVh - 100)}vh` }} />
          ))}
          <Chapters reduced={reduced} />
        </div>
        {children}
      </main>
    </EngineProvider>
  );
}
