import { localOf } from "./timeline";

/** scrub: scroll drives the frames. loop: clips play by themselves, muted. still: images only. */
export type FilmMode = "scrub" | "loop" | "still";

const FPS = 24;
const SLOW_SEEK_MS = 140;
const SLOW_SEEKS_ALLOWED = 12;

interface Clip {
  video: HTMLVideoElement;
  ready: boolean;
  wanted: number;
  seekStarted: number;
  objectUrl?: string;
}

/**
 * Maps film progress to video.currentTime.
 *  - Clips are downloaded whole, so seeking never waits for the network.
 *  - Only one seek per clip runs at a time. If scroll moves on meanwhile, the
 *    next seek jumps straight to the newest position instead of queueing.
 *  - The clips either side of the active one are parked on their matching
 *    first/last frame, ready for the crossfade.
 *  - If seeks keep coming back slowly, it asks for loop mode instead.
 */
export class Scrubber {
  mode: FilmMode = "scrub";
  private clips: Clip[];
  private slow = 0;
  private active = 0;
  private abort = new AbortController();

  constructor(
    videos: HTMLVideoElement[],
    private onJank: () => void,
    private onProgress: (loaded: number) => void,
  ) {
    this.clips = videos.map((video) => ({ video, ready: false, wanted: 0, seekStarted: 0 }));
    this.clips.forEach((clip) => clip.video.addEventListener("seeked", () => this.seeked(clip), { signal: this.abort.signal }));
  }

  /** Loads the first clip on its own so it can be scrubbed soonest, then the rest together. */
  async load(urls: string[]) {
    const parts = urls.map(() => 0);
    const report = (i: number, value: number) => {
      parts[i] = value;
      this.onProgress(parts.reduce((a, b) => a + b, 0) / urls.length);
    };
    await this.loadOne(0, urls[0], report);
    await Promise.all(urls.slice(1).map((url, i) => this.loadOne(i + 1, url, report)));
  }

  private async loadOne(i: number, url: string, report: (i: number, v: number) => void) {
    const clip = this.clips[i];
    const { signal } = this.abort;
    try {
      const res = await fetch(url, { signal });
      if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`);
      const total = Number(res.headers.get("content-length")) || 0;
      const reader = res.body.getReader();
      const chunks: BlobPart[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        if (total) report(i, Math.min(1, got / total));
      }
      clip.objectUrl = URL.createObjectURL(new Blob(chunks, { type: "video/mp4" }));
      const { video } = clip;
      await new Promise<void>((resolve, reject) => {
        video.addEventListener("loadeddata", () => resolve(), { once: true, signal });
        video.addEventListener("error", () => reject(video.error), { once: true, signal });
        video.src = clip.objectUrl!;
        video.load();
        // iOS only decodes frames after playback has been requested once.
        video.play().then(() => this.mode === "scrub" && video.pause()).catch(() => {});
      });
      clip.ready = true;
      video.dataset.ready = "true";
      this.pump(clip);
    } catch (error) {
      if (!signal.aborted) console.warn("Clip failed to load, its poster stays up instead.", error);
    }
    report(i, 1);
  }

  setMode(mode: FilmMode) {
    this.mode = mode;
    this.playActive();
  }

  update(progress: number, active: number) {
    if (active !== this.active) {
      this.active = active;
      if (this.mode === "loop") this.playActive();
    }
    if (this.mode !== "scrub") return;
    this.clips.forEach((clip, i) => {
      if (Math.abs(i - active) > 1) return;
      const duration = clip.video.duration || 0;
      // Land in the middle of a frame, and never on the very end of the file.
      const last = Math.max(0, Math.round(duration * FPS) - 1);
      clip.wanted = (Math.round(localOf(progress, this.clips.length, i) * last) + 0.5) / FPS;
      this.pump(clip);
    });
  }

  private pump(clip: Clip) {
    if (this.mode !== "scrub" || !clip.ready || clip.video.seeking) return;
    if (!clip.video.paused) clip.video.pause();
    if (Math.abs(clip.video.currentTime - clip.wanted) < 0.5 / FPS) return;
    clip.seekStarted = performance.now();
    clip.video.currentTime = clip.wanted;
  }

  private seeked(clip: Clip) {
    if (this.mode !== "scrub") return;
    if (clip.seekStarted && !document.hidden) {
      const took = performance.now() - clip.seekStarted;
      this.slow = took > SLOW_SEEK_MS ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > SLOW_SEEKS_ALLOWED) return this.onJank();
    }
    this.pump(clip);
  }

  private playActive() {
    this.clips.forEach(({ video }, i) => {
      if (this.mode === "loop" && i === this.active) void video.play().catch(() => {});
      else video.pause();
    });
  }

  destroy() {
    this.abort.abort();
    this.clips.forEach(({ video, objectUrl }) => {
      video.pause();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    });
  }
}
