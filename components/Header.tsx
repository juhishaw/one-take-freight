"use client";

import { useEffect, useRef, useState } from "react";
import { Ambience } from "@/lib/scroll-engine/ambience";
import { useFrame } from "@/lib/scroll-engine/react";
import { site } from "@/site.config";

const control = "inline-flex min-h-11 items-center gap-2 px-1 hover:text-accent";

export function Header({ loopControl }: { loopControl?: { paused: boolean; toggle: () => void } }) {
  useFrame(({ progress }) => {
    const top = progress > 0.99 ? document.getElementById("quote")?.getBoundingClientRect().top : undefined;
    document.documentElement.dataset.past = String(top !== undefined && top < 40);
  });
  return (
    <header className="site-header pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-5 py-4 md:px-10 md:py-6 *:pointer-events-auto">
      <a href="#warehouse" className="inline-flex min-h-11 items-center text-lg font-bold leading-none [font-stretch:88%] md:text-xl">{site.brand.name}</a>
      <div className="flex items-center gap-5 md:gap-8">
        {loopControl && (
          <button type="button" className={`label ${control}`} onClick={loopControl.toggle}>{loopControl.paused ? "Play film" : "Pause film"}</button>
        )}
        <SoundToggle />
        <a href="#quote" className={`label ${control} border-b border-accent max-sm:hidden`}>{site.quote.cta}</a>
      </div>
    </header>
  );
}

function SoundToggle() {
  const [on, setOn] = useState(false);
  const ambience = useRef<Ambience | null>(null);
  useFrame((frame) => ambience.current?.update(frame));
  useEffect(() => {
    // Go quiet when the tab is in the background.
    const hush = () => ambience.current?.toggle(on && !document.hidden);
    document.addEventListener("visibilitychange", hush);
    return () => document.removeEventListener("visibilitychange", hush);
  }, [on]);
  useEffect(() => () => ambience.current?.destroy(), []);

  const toggle = () => {
    ambience.current ??= new Ambience();
    ambience.current.toggle(!on);
    setOn(!on);
  };
  return (
    <button type="button" className={`label ${control}`} onClick={toggle} aria-pressed={on} aria-label="Sound">
      <svg aria-hidden width="20" height="14" viewBox="0 0 20 14" className="overflow-visible">
        {[3, 8, 5, 11, 4].map((h, i) => (
          <rect key={i} x={i * 4} width="2" y={on ? 7 - h / 2 : 6} height={on ? h : 2} fill="currentColor" />
        ))}
      </svg>
      <span aria-hidden>{on ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
