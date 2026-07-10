# video-pipeline

Nekh's Language Blueprint — Remotion motion-graphics pipeline.

## Two families

- **Overlay** (Hook / Proof / Reaction): transparent 1080×1920 ProRes 4444 clips designed to composite over face-cam in Nekh's editor.
- **App-showcase** (Screen-highlight, then Screen-pointer / Screen-caption): H.264 shorts built directly from screen-recording footage of the Zero to Hero app.

Same repo, same brand tokens, same brief-driven workflow. Only the codec and base layer differ per family.

## Workflow (who does what)

1. **Millie** writes a brief JSON per short at `briefs/short-<n>.json`. She edits via the GitHub web UI. She picks the template, writes on-screen text (not spoken script), sets accent + duration, and links to the transcript line range Nekh will speak over the clip.
2. **Millie** (optional) runs `npm run preview -- --brief briefs/short-N.json` to eyeball the composition in Remotion Studio before render. If she can't run Node, Nekh previews after commit.
3. **Nekh** runs `npm run render -- --brief briefs/short-N.json` on his machine. The render script reads the brief, converts human-first fields to Remotion `inputProps`, and calls `remotion render` with the correct codec for the composition's family.
4. **Nekh** drops the resulting file (`out/short-<n>.mp4`) into his editor and finishes the short.

## Brief JSON — human-first schema

Every brief carries a `family` and `template`. Fields are named in Millie-space (seconds, preset names, human-readable text), never in Remotion internals (frames, hex codes, camelCase Remotion API). The adapter at `scripts/brief-to-props.mjs` translates.

**Overlay families** carry:
- `overlayText` (Hook, Reaction): single string, ≤ 90 characters. The words that appear on screen — NOT the spoken script. Punchier and shorter than what Nekh says.
- `overlayLines` (Proof): 2–4 short strings, ≤ 60 characters each. Bullet-style on-screen list.
- `accent`: preset (`rose` / `cyan` / `violet`) — brand accent colour used for the type highlight and underline. Never purple-on-purple on app-mention slides.
- `spokenScriptRef`: required string. Points at the transcript line range Nekh speaks over this overlay (e.g. `"Video #27 transcript, lines 14-22"`). Metadata for humans; the render pipeline reads it into the log but doesn't need it.
- `spokenCueDurationSec`: number ≤ 45. The composition renders for this many seconds. Derived from how long the spoken cue reads aloud — avoids the drift between a fixed preset and the actual spoken length.

**App-showcase family** (`screen-highlight`) carries:
- `footage`: repo-relative path to a raw screen-recording clip (e.g. `raw/app-session-042.mp4`). The `raw/` folder is `.gitignore`d; Nekh stores footage locally.
- `clipStart` / `clipEnd`: seconds strings or numbers. Adapter converts to frames at 30 fps.
- `highlightRegion`: preset (`top-left` / `top-right` / `center` / `bottom-half` / `null`). A stylised box positioned by the design system.
- `captions`: array of `{ text, appearAt, disappearAt, accent }`. Each caption is a short on-screen line. `text` ≤ 90 characters. Times in seconds.

See `briefs/short-000-example-hook.json` through `briefs/short-003-example-screenshow.json` for shape.

## Two-brief split (render brief vs posting brief)

**This repo owns the RENDER brief only.** The composition inputs — on-screen text, footage clip range, accent presets — live in `briefs/short-<n>.json`.

**The POSTING brief lives on the video's Notion page.** That includes: video title, caption, YouTube tags, hashtags, pinned-comment lead-magnet text, and the spoken-script line range Nekh reads aloud. The Notion video page links at the corresponding `briefs/short-<n>.json` in this repo so both surfaces stay pointed at each other.

Two surfaces, one video, one owner (Millie), zero drift.

## Commands

```
npm install
npm run preview                                   # boot Remotion Studio on default props
npm run preview -- --brief briefs/short-042.json  # preview a specific brief
npm run render -- --brief briefs/short-042.json   # render to out/short-042.mp4
npm run validate-brief -- briefs/short-042.json   # dry-run brief validation
npm run typecheck                                 # tsc noEmit
```

## Codec per family

- Overlay (`family: overlay`): ProRes 4444 with alpha channel — `--codec=prores --prores-profile=4444`. Transparent base layer so the overlay composites over face-cam downstream.
- App-showcase (`family: screenshow`): H.264 MP4 — `--codec=h264`. Base layer is the screen-recording itself; the file is a finished short.

The render script picks the codec from the composition's family automatically.

## Open Nekh decisions

- **App-showcase silent-with-captions vs voiced-over.** Materially changes how Millie writes the first app-showcase brief. Non-blocking on scaffold; blocking on the first app-showcase brief. Tracked on [Remotion Scope Expansion — Architecture Confirmation (Gazi, 2026-07-10)](https://app.notion.com/p/399f2ee6c34381df8f0ac4e4533c7e03).
- **Preview surface for Millie.** Millie doesn't have Node locally. Options: (a) Nekh runs preview + screenshots back — slow loop; (b) deploy Remotion Studio to a Netlify preview URL keyed by brief filename — real feedback loop. Deferred until at least one full end-to-end render lands.

## Brand tokens

Centralised in `src/brand/tokens.ts`. If the app CSS `:root` block changes, flag Angus for the Design Tokens refresh (standing rule per Gazi's personality doc).

Never purple-on-purple. Accents are rose / cyan / violet on brand-blue.
