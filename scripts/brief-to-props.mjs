#!/usr/bin/env node
// Brief → Remotion inputProps adapter.
// Reads a brief JSON, validates against a Zod schema, and prints inputProps + composition
// metadata (compositionId, codec, durationInFrames) as JSON to stdout for the render script.
// Standalone use: `node scripts/brief-to-props.mjs briefs/short-042.json`

import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { z } from 'zod';

// ─── Brand constants (mirror of src/brand/tokens.ts) ────────────────────────
// Kept as plain values here so the mjs adapter runs without a TS transform step.
// If tokens.ts changes, update these too.
const FPS = 30;
const ACCENT_HEX = { rose: '#fb7185', cyan: '#22d3ee', violet: '#c084fc' };
const REGION_PRESETS = {
  'top-left': { x: 60, y: 240, width: 480, height: 640 },
  'top-right': { x: 540, y: 240, width: 480, height: 640 },
  center: { x: 60, y: 640, width: 960, height: 640 },
  'bottom-half': { x: 60, y: 960, width: 960, height: 720 },
};

// ─── Schemas ───────────────────────────────────────────────────────
const AccentEnum = z.enum(['rose', 'cyan', 'violet']);

// Accept seconds as number or a "1.5s" / "1.5" string.
const Seconds = z
  .union([z.number().nonnegative(), z.string().regex(/^\d+(\.\d+)?s?$/)])
  .transform((v) => (typeof v === 'number' ? v : parseFloat(String(v).replace(/s$/, ''))));

const OverlayCommon = {
  family: z.literal('overlay'),
  spokenScriptRef: z
    .string()
    .min(1, 'spokenScriptRef required — transcript line-range Nekh speaks over the overlay.'),
  spokenCueDurationSec: z
    .number()
    .positive()
    .max(45, 'spokenCueDurationSec must be <= 45 (shorts hard ceiling).'),
  accent: AccentEnum,
  note: z.string().optional(),
};

const HookBrief = z.object({
  ...OverlayCommon,
  template: z.literal('hook'),
  overlayText: z
    .string()
    .min(1)
    .max(90, 'overlayText should stay under 90 chars — on-screen visual, not spoken script.'),
});

const ProofBrief = z.object({
  ...OverlayCommon,
  template: z.literal('proof'),
  overlayLines: z.array(z.string().min(1).max(60)).min(2).max(4),
});

const ReactionBrief = z.object({
  ...OverlayCommon,
  template: z.literal('reaction'),
  overlayText: z.string().min(1).max(90),
});

const CaptionInput = z.object({
  text: z.string().min(1).max(90),
  appearAt: Seconds,
  disappearAt: Seconds,
  accent: AccentEnum,
});

const ScreenHighlightBrief = z
  .object({
    family: z.literal('screenshow'),
    template: z.literal('screen-highlight'),
    footage: z.string().min(1, 'footage: repo-relative path to a raw/ clip (gitignored).'),
    clipStart: Seconds,
    clipEnd: Seconds,
    highlightRegion: z.enum(['top-left', 'top-right', 'center', 'bottom-half']).nullable(),
    captions: z.array(CaptionInput).max(6),
    spokenScriptRef: z.string().optional(),
    note: z.string().optional(),
  })
  .refine((b) => b.clipEnd > b.clipStart, {
    message: 'clipEnd must be greater than clipStart.',
    path: ['clipEnd'],
  })
  .superRefine((b, ctx) => {
    b.captions.forEach((c, i) => {
      if (c.disappearAt <= c.appearAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['captions', i, 'disappearAt'],
          message: 'disappearAt must be greater than appearAt.',
        });
      }
    });
  });

const BriefSchema = z.discriminatedUnion('family', [HookBrief, ProofBrief, ReactionBrief, ScreenHighlightBrief]);

// ─── Adapter ───────────────────────────────────────────────────────
export function toRenderPlan(brief) {
  const parsed = BriefSchema.parse(brief);

  if (parsed.family === 'overlay') {
    const durationInFrames = Math.round(parsed.spokenCueDurationSec * FPS);
    const inputProps =
      parsed.template === 'proof'
        ? {
            overlayLines: parsed.overlayLines,
            accent: parsed.accent,
            durationSec: parsed.spokenCueDurationSec,
          }
        : {
            overlayText: parsed.overlayText,
            accent: parsed.accent,
            durationSec: parsed.spokenCueDurationSec,
          };
    return {
      compositionId: `overlay-${parsed.template}`,
      codec: 'prores',
      proresProfile: '4444',
      durationInFrames,
      inputProps,
      meta: {
        spokenScriptRef: parsed.spokenScriptRef,
        note: parsed.note ?? null,
      },
    };
  }

  // screenshow / screen-highlight
  const clipStartFrames = Math.round(parsed.clipStart * FPS);
  const clipEndFrames = Math.round(parsed.clipEnd * FPS);
  const durationInFrames = clipEndFrames - clipStartFrames;
  const inputProps = {
    footage: parsed.footage,
    clipStartFrames,
    clipEndFrames,
    highlightRegion: parsed.highlightRegion,
    captions: parsed.captions.map((c) => ({
      text: c.text,
      appearAtFrames: Math.round(c.appearAt * FPS),
      disappearAtFrames: Math.round(c.disappearAt * FPS),
      accent: c.accent,
    })),
  };
  return {
    compositionId: 'screenshow-screen-highlight',
    codec: 'h264',
    proresProfile: null,
    durationInFrames,
    inputProps,
    meta: {
      spokenScriptRef: parsed.spokenScriptRef ?? null,
      note: parsed.note ?? null,
    },
  };
}

// ─── Helpers for the render script ─────────────────────────────────────
export function loadBrief(briefPath) {
  const abs = path.resolve(briefPath);
  const raw = readFileSync(abs, 'utf8');
  return JSON.parse(raw);
}

export function briefBasename(briefPath) {
  return path.basename(briefPath, path.extname(briefPath));
}

// Also export the brand constants so the render script can reuse them without duplicating.
export { FPS, ACCENT_HEX, REGION_PRESETS };

// ─── CLI ─────────────────────────────────────────────────────────────
const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const briefPath = process.argv[2];
  if (!briefPath) {
    console.error('Usage: node scripts/brief-to-props.mjs <briefPath>');
    process.exit(2);
  }
  try {
    const brief = loadBrief(briefPath);
    const plan = toRenderPlan(brief);
    console.log(JSON.stringify(plan, null, 2));
  } catch (err) {
    if (err instanceof z.ZodError) {
      console.error(`Invalid brief at ${briefPath}:`);
      for (const issue of err.issues) {
        console.error(`  - ${issue.path.join('.') || '(root)'}: ${issue.message}`);
      }
      process.exit(1);
    }
    console.error(`Failed to load ${briefPath}: ${err.message}`);
    process.exit(1);
  }
}
