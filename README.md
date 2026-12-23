# One Take Freight

A scroll-driven logistics site. One container goes from warehouse to open sea, and your scroll drives every frame.

Next.js 16, TypeScript and Tailwind 4. The scroll engine is custom, with no animation libraries.

## Run it

Needs Node 22 (`nvm use`).

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Production build |
| `npm test` | Engine unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run clips:encode` | Prepares your clips for scrubbing |
| `npm run clips:placeholder` | Redraws the stand-in film (overwrites `media/raw`) |

## Make it yours: `site.config.ts`

| Change | Where |
| --- | --- |
| Brand name, tagline, SEO text | `brand` |
| Accent and background colours | `colours` |
| Headlines, body text, screen-reader descriptions | `chapters` |
| Stats | `stats` (**sample figures, replace before launch**) |
| Scroll length and smoothness, crossfade | `scroll` |
| Where quote requests go | `quote` |

The favicon is `app/icon.svg`.

### Quote form

With `quote.endpoint` empty, the form opens a draft in the visitor's email app, addressed to `quote.email`. Set `endpoint` to any URL that accepts a JSON POST and the form submits there instead, with an extra "Your email" field.

## Swap the clips

1. Save your four videos as `media/raw/clip-1.mp4` to `clip-4.mp4`, in story order.
2. Run `npm run clips:encode`.
3. Commit the new files in `public/clips`, `clips.version.json` and `app/opengraph-image.jpg`.

Don't copy videos straight into `public/clips`. Generators export few keyframes, which makes scrubbing stutter. The encoder adds one every 6 frames, removes sound, and makes phone-size versions, posters and stills.

- Use 16:9 clips of 5 to 8 seconds.
- Each clip's last frame should match the next clip's first frame. The 200 ms crossfade hides small differences, not a different scene.
- Phones crop the sides. Set `focusX` for each clip to choose which part stays in view.
- Set `stillAt` (seconds) to a good moment in each clip. It is used for reduced motion and the share image.
- Text stays readable over bright footage as long as the `.scrim-*` gradients in `app/globals.css` keep at least 0.6 opacity behind it.

## How the engine works

```
native scroll -> engine.ts (smooth, measure speed) -> timeline.ts (which clip, how far in)
                                                   -> scrubber.ts (video.currentTime)
                                                   -> overlays, rail, speedometer, route, sound
```

- It only reads native scroll, so keyboard, touch, anchors and assistive tech behave normally.
- One `requestAnimationFrame` loop feeds everything. Per-frame values go straight to the DOM, not through React state.
- Each clip runs one seek at a time and always jumps to the newest position.

| Situation | What happens |
| --- | --- |
| Scrubbing is slow on a device | Clips play as muted loops, with a pause button |
| Visitor prefers reduced motion | Still images, no video download, no speedometer |
| A clip fails to load | Its poster stays up |

## Deploy

Import the repo in Vercel. No environment variables are needed: share links use the production domain automatically. Elsewhere, set `brand.url`.
