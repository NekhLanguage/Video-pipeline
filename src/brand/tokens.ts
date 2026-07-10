export const BRAND = {
  fonts: {
    display: 'Inter, system-ui, sans-serif',
    body: 'Inter, system-ui, sans-serif',
  },
  colors: {
    inkDeep: '#0f1e2d',
    inkSoft: '#4a5b70',
    paper: '#ffffff',
    brandBlue: '#2f6df5',
    accents: {
      rose: '#fb7185',
      cyan: '#22d3ee',
      violet: '#c084fc',
    },
    appPurpleGradient: {
      from: '#7a2c7d',
      to: '#4a144c',
    },
  },
  video: {
    width: 1080,
    height: 1920,
    fps: 30,
    safeArea: {
      x: 60,
      y: 240,
      width: 960,
      height: 1440,
    },
  },
} as const;

export type AccentPreset = 'rose' | 'cyan' | 'violet';

export function resolveAccent(preset: AccentPreset): string {
  return BRAND.colors.accents[preset];
}

const REGION_PRESETS = {
  'top-left': { x: 60, y: 240, width: 480, height: 640 },
  'top-right': { x: 540, y: 240, width: 480, height: 640 },
  center: { x: 60, y: 640, width: 960, height: 640 },
  'bottom-half': { x: 60, y: 960, width: 960, height: 720 },
} as const;

export type RegionPreset = keyof typeof REGION_PRESETS;

export function resolveRegion(preset: RegionPreset) {
  return REGION_PRESETS[preset];
}
