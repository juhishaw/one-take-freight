/**
 * Turns media/raw/clip-1..4.mp4 (any codec, any size) into files that scrub
 * well: a keyframe every 6 frames, no B-frames, no sound track.
 * Also makes a poster (first frame) and a still (a frame from the middle,
 * used for prefers-reduced-motion). Four clips are encoded at once.
 *
 *   npm run clips:encode
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import ffmpeg from "ffmpeg-static";
import { site } from "../site.config";

const run = promisify(execFile);
const ff = (args: string[]) => run(ffmpeg as unknown as string, ["-y", "-loglevel", "error", ...args]);
const video = (src: string, width: number, crf: number, out: string) =>
  ff(["-i", src, "-an", "-vf", `scale=${width}:-2,fps=24`, "-c:v", "libx264", "-preset", "medium", "-threads", "2", "-crf", `${crf}`,
    "-g", "6", "-keyint_min", "6", "-sc_threshold", "0", "-bf", "0", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]);

mkdirSync("public/clips", { recursive: true });
await Promise.all(site.chapters.map(async (c, i) => {
  const src = `media/raw/clip-${i + 1}.mp4`, out = `public/clips/clip-${i + 1}`;
  if (!existsSync(src)) return console.warn(`skipped: ${src} not found`);
  await video(src, 1280, 23, `${out}.mp4`);
  await video(src, 854, 26, `${out}-sm.mp4`);
  await ff(["-i", src, "-frames:v", "1", "-vf", "scale=1280:-2", "-q:v", "4", `${out}-poster.jpg`]);
  await ff(["-ss", `${c.stillAt}`, "-i", src, "-frames:v", "1", "-vf", "scale=1280:-2", "-q:v", "4", `${out}-still.jpg`]);
  if (c.id === site.shareImageFrom) // the picture shown when the link is shared
    await ff(["-ss", `${c.stillAt}`, "-i", src, "-frames:v", "1", "-vf", "scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630", "-q:v", "3", "app/opengraph-image.jpg"]);
  console.log(`${out}.mp4 ${(statSync(`${out}.mp4`).size / 1e6).toFixed(1)} MB, small ${(statSync(`${out}-sm.mp4`).size / 1e6).toFixed(1)} MB`);
}));

// Filenames never change, so stamp the URLs. Browsers then fetch new clips instead of reusing cached ones.
const hash = createHash("sha256");
for (const file of readdirSync("public/clips").sort()) hash.update(readFileSync(`public/clips/${file}`));
writeFileSync("clips.version.json", JSON.stringify({ version: hash.digest("hex").slice(0, 10) }) + "\n");
