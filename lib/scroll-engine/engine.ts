import { clamp, damp } from "./math";
import { locate, type Position } from "./timeline";

export interface Frame extends Position {
  /** Smoothed progress through the whole film, 0..1. */
  progress: number;
  /** Smoothed scroll speed in screens per second, always positive. */
  speed: number;
  /** Seconds since the previous frame. */
  dt: number;
}

export type FrameListener = (frame: Frame) => void;

/**
 * One requestAnimationFrame loop for the whole site.
 * It only READS native scroll, so wheel, keyboard, touch, scrollbar and
 * anchor links all work the way the browser intends.
 */
export class ScrollEngine {
  frame: Frame = { index: 0, local: 0, progress: 0, speed: 0, dt: 0 };
  private listeners = new Set<FrameListener>();
  private raf = 0;
  private last = 0;
  private lastY = 0;
  private range = 1;
  private viewport = 1;
  private observer?: ResizeObserver;

  constructor(
    private track: HTMLElement,
    private clips: number,
    private smoothing: number,
    private reducedMotion: () => boolean,
  ) {}

  start() {
    this.measure();
    this.lastY = window.scrollY;
    this.frame.progress = this.target();
    this.observer = new ResizeObserver(this.measure);
    this.observer.observe(this.track);
    window.addEventListener("resize", this.measure);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.observer?.disconnect();
    window.removeEventListener("resize", this.measure);
  }

  subscribe(listener: FrameListener) {
    this.listeners.add(listener);
    listener(this.frame);
    return () => void this.listeners.delete(listener);
  }

  private measure = () => {
    this.viewport = window.innerHeight || 1;
    this.range = Math.max(1, this.track.offsetHeight - this.viewport);
  };

  private target = () => clamp((window.scrollY - this.track.offsetTop) / this.range);

  private tick = (now: number) => {
    const dt = clamp((now - this.last) / 1000, 0.001, 0.1);
    this.last = now;

    const goal = this.target();
    let progress = this.reducedMotion() ? goal : damp(this.frame.progress, goal, this.smoothing, dt);
    if (Math.abs(goal - progress) < 0.00002) progress = goal;

    // Speed comes from the raw scroll position. It rises fast and coasts down.
    const y = window.scrollY;
    const raw = Math.abs(y - this.lastY) / this.viewport / dt;
    this.lastY = y;
    const speed = damp(this.frame.speed, raw, raw > this.frame.speed ? 7 : 2.4, dt);

    this.frame = { ...locate(progress, this.clips), progress, speed: speed < 0.002 ? 0 : speed, dt };
    this.listeners.forEach((l) => l(this.frame));
    this.raf = requestAnimationFrame(this.tick);
  };
}
