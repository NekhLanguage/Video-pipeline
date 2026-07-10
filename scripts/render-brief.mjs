#!/usr/bin/env node
// Render a brief. Wraps `npx remotion render` with the brief-to-props adapter.
// Usage: node scripts/render-brief.mjs --brief briefs/short-042.json [--out out/short-042.mp4]

import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { loadBrief, toRenderPlan, briefBasename } from './brief-to-props.mjs';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--brief') args.brief = argv[++i];
    else if (a === '--out') args.out = argv[++i];
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.brief) {
  console.error('Usage: node scripts/render-brief.mjs --brief <briefPath> [--out <outPath>]');
  process.exit(2);
}

const brief = loadBrief(args.brief);
const plan = toRenderPlan(brief);
const basename = briefBasename(args.brief);
const outPath = args.out || path.resolve('out', `${basename}.${plan.codec === 'prores' ? 'mov' : 'mp4'}`);
mkdirSync(path.dirname(outPath), { recursive: true });

const propsPath = path.join(tmpdir(), `video-pipeline-props-${basename}-${process.pid}.json`);
writeFileSync(propsPath, JSON.stringify(plan.inputProps));

const cliArgs = [
  'remotion',
  'render',
  'src/index.ts',
  plan.compositionId,
  outPath,
  '--codec', plan.codec,
  '--props', propsPath,
  '--frames', `0-${plan.durationInFrames - 1}`,
];
if (plan.proresProfile) {
  cliArgs.push('--prores-profile', plan.proresProfile);
}

console.log(`> npx ${cliArgs.join(' ')}`);
console.log(`  spokenScriptRef: ${plan.meta.spokenScriptRef ?? '(none)'}`);
console.log(`  note: ${plan.meta.note ?? '(none)'}`);

const result = spawnSync('npx', cliArgs, { stdio: 'inherit' });
process.exit(result.status ?? 1);
