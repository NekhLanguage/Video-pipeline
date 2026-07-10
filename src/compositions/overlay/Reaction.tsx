import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, resolveAccent, type AccentPreset } from '../../brand/tokens';

export type ReactionProps = {
  overlayText: string;
  accent: AccentPreset;
  durationSec: number;
};

export const Reaction: React.FC<ReactionProps> = ({ overlayText, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accentHex = resolveAccent(accent);
  const safe = BRAND.video.safeArea;

  const scale = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 120 },
  });
  const opacity = interpolate(frame, [0, fps * 0.3], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ background: 'transparent' }}>
      <div
        style={{
          position: 'absolute',
          left: safe.x,
          top: safe.y + safe.height / 2 - 200,
          width: safe.width,
          opacity,
          transform: `scale(${0.85 + scale * 0.15})`,
          transformOrigin: '50% 50%',
          fontFamily: BRAND.fonts.display,
          color: BRAND.colors.paper,
          fontSize: 104,
          lineHeight: 1.05,
          fontWeight: 900,
          textAlign: 'center',
          textShadow: `0 6px 40px ${accentHex}80`,
        }}
      >
        {overlayText}
      </div>
    </AbsoluteFill>
  );
};
