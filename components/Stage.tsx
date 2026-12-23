"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useActiveClip, useFrame } from "@/lib/scroll-engine/react";
import { Scrubber, type FilmMode } from "@/lib/scroll-engine/scrubber";
import clips from "@/clips.version.json";
import { site } from "@/site.config";

const SCRIMS = ["scrim-ends", "scrim-left", "scrim-ends", "scrim-bottom"];
const src = (i: number, suffix: string) => `/clips/clip-${i + 1}${suffix}?v=${clips.version}`;

/** The fixed full-screen film. Clips are stacked in order, so fading clip N in or out always reveals its neighbour, never black. */
export function Stage({ mode, onJank }: { mode: FilmMode; onJank: () => void }) {
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const scrubber = useRef<Scrubber | null>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [loaded, setLoaded] = useState(false);
  const active = useActiveClip();
  const still = mode === "still";

  useEffect(() => {
    // Reduced motion never downloads the video files at all.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const s = new Scrubber(videos.current.filter((v) => v !== null), onJank, (p) => {
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      if (p >= 1) setLoaded(true);
    });
    scrubber.current = s;
    void s.load(site.chapters.map((_, i) => src(i, small ? "-sm.mp4" : ".mp4")));
    return () => {
      s.destroy();
      scrubber.current = null;
    };
  }, [onJank]);

  useEffect(() => scrubber.current?.setMode(mode), [mode]);
  useFrame((f) => scrubber.current?.update(f.progress, f.index));

  return (
    <div aria-hidden className="fixed inset-x-0 top-0 h-lvh overflow-hidden bg-ink">
      {site.chapters.map((c, i) => (
        <div key={c.id} className="film-layer" style={{ opacity: i <= active ? 1 : 0, "--focus-x": `${c.focusX}%` } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src(i, still ? "-still.jpg" : "-poster.jpg")} alt="" fetchPriority={i === 0 ? "high" : "low"} />
          <video ref={(el) => { videos.current[i] = el; }} muted playsInline loop preload="none" tabIndex={-1} disablePictureInPicture hidden={still} />
        </div>
      ))}
      {SCRIMS.map((scrim, i) => (
        <div key={site.chapters[i].id} className={`absolute inset-0 transition-opacity duration-(--crossfade) ${scrim}`} style={{ opacity: i === active ? 1 : 0 }} />
      ))}
      <div className="scrim-header absolute inset-0" />
      <div className="scrim-rail absolute inset-0" />
      {!still && (
        <span ref={bar} className="absolute inset-x-0 top-0 h-0.5 origin-left bg-accent transition-opacity duration-700" style={{ transform: "scaleX(0)", opacity: loaded ? 0 : 1 }} />
      )}
    </div>
  );
}
