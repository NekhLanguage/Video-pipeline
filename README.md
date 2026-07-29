# Nekh's Language Blueprint — video pipeline

HTML → MP4 rendering for the Language Blueprint YouTube channel and app-showcase shorts.
Built on **[HyperFrames](https://hyperframes.heygen.com)** (HTML compositions, deterministic
Puppeteer + FFmpeg render). Replaces the earlier Remotion scaffold (PR #1, closed no-merge on
2026-07-29 when HyperFrames was locked as the motion-graphics renderer on the CEO brief).

## What ships

- `index.html` — 12-second 1080×1920 4-scene template. Passes `hyperframes check`.
- `vendor/gsap.min.js` — GSAP 3.14.2 vendored locally. Loaded via relative path from `index.html`.
- `hyperframes.json` — project config (paths + media autoProxy).
- `meta.json` — project metadata (composition id, dimensions, duration, fps).
- `.github/workflows/ci.yml` — runs `hyperframes check` on every push and PR. Non-zero exit blocks merge.

## Run locally

Node 22 + FFmpeg + Chromium are the runtime requirements. In Nekh's Cowork container they
are already present; this is why renders happen there and not on Nekh's machine.

```
npm run dev      # live preview studio
npm run check    # lint + runtime + layout + WCAG contrast in one browser session
npm run render   # produce out/*.mp4
```

## Render cost baseline

360 frames at 1080×1920 (12 seconds × 30 fps) = **5m 51s on 2 cores**, roughly **30× realtime**.

That is the load-bearing number for planning: **batches need scheduling, not assuming.** A
week of four shorts is around 24 minutes of render wall-time; a re-render pass over a slate
of 12 videos is closer to 70 minutes. Draft-quality passes are faster and are the right mode
for iteration.

## The four render-correctness traps

These are the traps that would ship broken video if you skipped `hyperframes check`. Two of
them are invisible in the preview studio, so eyeballing the preview is not sufficient — the
check gate is not optional.

### 1. Vendor GSAP locally

Do not load GSAP from `cdn.jsdelivr.net`. The rendering Chromium may not have outbound
network reachable (Cowork's egress policy, Docker mode's fully offline sandbox), and a
silently-failed script tag leaves your timeline undefined, which the renderer produces as a
composition of frozen initial states. Vendor the file into `vendor/gsap.min.js` and load it
by relative path:

```html
<script src="./vendor/gsap.min.js"></script>
```

To refresh the vendored file:

```
npm pack gsap@3.14.2 && tar xf gsap-3.14.2.tgz && cp package/dist/gsap.min.js vendor/gsap.min.js && rm -rf package gsap-3.14.2.tgz
```

### 2. `opacity: 1` in every scene `fromTo` destination

Every `tl.fromTo` on a scene element MUST include `opacity: 1` in the destination vars, even
when the animation is purely positional or scale-based. HyperFrames' shader transition
runtime blanks scenes to `opacity: 0` between transitions; if the destination vars do not
explicitly restore opacity, the element renders invisible in the finished MP4 while looking
fine in preview.

```javascript
// WRONG — element renders invisible after any transition
tl.fromTo("#title", { y: 40 }, { y: 0, duration: 0.6 }, 0);

// RIGHT — opacity:1 restores visibility even after transition blanking
tl.fromTo("#title", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.6 }, 0);
```

This one is **invisible in preview** — preview does not simulate the shader-transition
blanking. It only shows up in the rendered MP4, and only after a scene boundary. `hyperframes
check` catches it.

### 3. `tl.set(scene, { opacity: 0 })` after each transition

At every scene boundary, explicitly hide the outgoing scene and show the incoming scene with
`tl.set`. The runtime does not auto-hide overlapping scenes when their `data-duration`
windows end — leftover pixels from the outgoing scene bleed into the incoming one.

```javascript
// At t=3: retire scene-1, activate scene-2
tl.set("#scene-1", { opacity: 0 }, 3);
tl.set("#scene-2", { opacity: 1 }, 3);
```

Anchor scenes (the first scene shown in each shader group) also need an explicit
`tl.set("#scene-N", { opacity: 1 }, startTime)` at their start, because HyperFrames'
browser-mode transition runtime does not auto-show the first anchor.

### 4. Never animate `width` — use `scaleX`

`width` animations are non-seekable in HyperFrames' frame-accurate render path. They tend to
look fine in preview (60fps browser interpolation) and produce jagged, half-updated bars in
the finished MP4 because each frame is captured after Puppeteer seeks the timeline, and
`width` is not part of the seekable property set.

```javascript
// WRONG — jagged, half-updated bars in the MP4
tl.to("#progress-fill", { width: "100%", duration: 1.6 }, 6.8);

// RIGHT — scaleX is seekable and frame-accurate
tl.fromTo("#progress-fill",
  { opacity: 1, scaleX: 0 },
  { opacity: 1, scaleX: 1, duration: 1.6 }, 6.8);
```

Set `transform-origin: left center` on the element so it grows from the left edge.

## Design tokens

These match the live app stylesheet at
[zerotoherolanguage.netlify.app](https://zerotoherolanguage.netlify.app). Do NOT re-derive
them from screenshots or memory — pull from here.

| Token | Value | Where used |
| --- | --- | --- |
| Ground gradient | `linear-gradient(160deg, #7a2c7d 0%, #4a144c 100%)` | Composition background |
| Grid overlay | `rgba(255,255,255,0.05)` at 64px pitch | Subtle grid on ground |
| CTA gradient | `linear-gradient(135deg, #a855f7 0%, #f43f5e 100%)` | Primary CTA button |
| Soft gradient | `linear-gradient(90deg, #c084fc 0%, #fb7185 100%)` | Progress fills, gradient text, accent runs |
| Gold accent | `#ffd166` | Kickers, small highlights |
| Glass — light | `background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.15);` | Standard card surface |
| Glass — strong | `background: rgba(255,255,255,0.10); border: 1px solid rgba(255,255,255,0.25);` | CTA card surface |
| Radii | `24 / 16 / 12 / 8 / 999px` | 24 for cards, 999 for pills / progress tracks |
| Display face | Outfit (system fallback: Inter, system-ui, sans-serif) | Headlines, body |

**The single most important design constraint:** the ground is purple. Anything purple-adjacent
placed directly on the ground disappears. Progress bars, accents, gradient text use rose/pink
(`#fb7185` end of the soft gradient) or the CTA gradient's rose (`#f43f5e`) to hold contrast.
Never purple-on-purple.

## `hyperframes check` — why it is not optional

`hyperframes check` runs lint, runtime validation, layout inspection, motion sampling, and
WCAG contrast in one browser session. It is wired into CI (`.github/workflows/ci.yml`) as a
required check; nothing merges without it passing.

Traps 1 and 2 above (missing local vendor, missing `opacity: 1` in `fromTo` destinations)
are invisible in preview. If you rely on the preview studio alone you will ship broken
video. That is why the check gate exists — the render is deterministic, so the check is too,
and the CI wall stops the class of bug before it reaches the channel.

## Open decisions surviving from the retired Remotion PR

- **App-showcase family — silent-with-captions vs voiced-over.** Content decision, not
  technical. Now owned as V#37's open decision 1 on the video's prep page. The Remotion
  scaffold's "Item 3" flag from Millie's original response resolves there.
- **Millie's preview surface.** The old Remotion-side option (Node-less preview URL) dies
  with the Remotion tooling. HyperFrames' preview studio needs Node locally; Millie's
  builds are Nekh-side today. If a Node-less preview becomes needed, revisit.

## Not on this scaffold

- No app-showcase footage. Nekh sources raw screen-recording files into `raw/` (gitignored).
- No cloud render config. `hyperframes cloud` and `hyperframes lambda` are available if
  batch throughput becomes the bottleneck; the render-cost baseline above says today's local
  path is comfortable through single-digit shorts per week.
