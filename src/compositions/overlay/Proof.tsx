import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, resolveAccent, type AccentPreset } from '../../brand/tokens';

export type ProofProps = {
  overlayLines: string[];
  accent: AccentPreset;
  durationSec: number;
};

export const Proof: React.FC<ProofProps> = ({ overlayLines, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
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
          fontFamily: BRAND.fonts.display,
          color: BRAND.colors.paper,
        }}
      >
        {overlayLines.map((line, i) => {
          const inAt = fps * (0.3 + i * 0.5);
          const opacity = interpolate(frame, [inAt, inAt + fps * 0.35], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const translateX = interpolate(frame, [inAt, inAt + fps * 0.35], [-40, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                marginBottom: 36,
                opacity,
                transform: `translateX(${translateX}px)`,
                fontSize: 68,
                lineHeight: 1.15,
                fontWeight: 700,
                textShadow: '0 4px 30px rgba(0,0,0,0.6)',
              }}
            >
              <div
                style={{
                  width: 20,
                  height: 20,
                  background: accentHex,
                  borderRadius: 4,
                  flexShrink: 0,
                }}
              />
              <span>{line}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
