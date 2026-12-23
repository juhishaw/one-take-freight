"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ScrollEngine, type Frame } from "./engine";

const EngineContext = createContext<ScrollEngine | null>(null);

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function EngineProvider({ track, clips, smoothing, children }: {
  track: RefObject<HTMLElement | null>;
  clips: number;
  smoothing: number;
  children: ReactNode;
}) {
  const [engine, setEngine] = useState<ScrollEngine | null>(null);
  useEffect(() => {
    if (!track.current) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const next = new ScrollEngine(track.current, clips, smoothing, () => query.matches);
    next.start();
    setEngine(next);
    return () => next.stop();
  }, [track, clips, smoothing]);
  return <EngineContext value={engine}>{children}</EngineContext>;
}

/** Runs on every animation frame without re-rendering React. */
export function useFrame(listener: (frame: Frame) => void) {
  const engine = useContext(EngineContext);
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => engine?.subscribe((frame) => latest.current(frame)), [engine]);
}

/** Re-renders only when the active clip changes. */
export function useActiveClip() {
  const [index, setIndex] = useState(0);
  useFrame((frame) => {
    if (frame.index !== index) setIndex(frame.index);
  });
  return index;
}
