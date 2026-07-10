import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, resolveAccent, type AccentPreset } from '../../brand/tokens';

export type HookProps = {
  overlayText: string;
  accent: AccentPreset;
  durationSec: number;
};

export const Hook: React.FC<HookProps> = ({ overlayText, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const inFrames = fps * 0.4;
  const opacity = interpolate(frame, [0, inFrames], [0, 1], { extrapolateRight: 'clamp' });
  const translateY = interpolate(frame, [0, inFrames], [40, 0], { extrapolateRight: 'clamp' });

  const accentHex = resolveAccent(accent);
  const safe = BRAND.video.safeArea;

  return (
    <AbsoluteFill style={{ background: 'transparent' }}>
      <div
        style={{
          position: 'absolute',
          left: safe.x,
          top: safe.y,
          width: safe.width,
          opacity,
          transform: `translateY(${translateY}px)`,
          fontFamily: BRAND.fonts.display,
          color: BRAND.colors.paper,
          fontSize: 88,
          lineHeight: 1.1,
          fontWeight: 800,
          textShadow: '0 4px 30px rgba(0,0,0,0.6)',
        }}
      >
        {overlayText}
        <div
          style={{
            marginTop: 32,
            width: 240,
            height: 10,
            background: accentHex,
            borderRadius: 5,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
