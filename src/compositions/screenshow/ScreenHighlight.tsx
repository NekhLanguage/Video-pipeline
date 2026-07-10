import React from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  BRAND,
  resolveAccent,
  resolveRegion,
  type AccentPreset,
  type RegionPreset,
} from '../../brand/tokens';

type Caption = {
  text: string;
  appearAtFrames: number;
  disappearAtFrames: number;
  accent: AccentPreset;
};

export type ScreenHighlightProps = {
  footage: string;
  clipStartFrames: number;
  clipEndFrames: number;
  highlightRegion: RegionPreset | null;
  captions: Caption[];
};

export const ScreenHighlight: React.FC<ScreenHighlightProps> = ({
  footage,
  clipStartFrames,
  clipEndFrames,
  highlightRegion,
  captions,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {footage ? (
        <OffthreadVideo
          src={footage.startsWith('http') ? footage : staticFile(footage)}
          startFrom={clipStartFrames}
          endAt={clipEndFrames}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: BRAND.fonts.display,
            color: BRAND.colors.paper,
            fontSize: 48,
            opacity: 0.5,
          }}
        >
          No footage — pass a brief with a raw/ path.
        </div>
      )}

      {highlightRegion && <HighlightBox region={highlightRegion} />}

      {captions.map((c, i) => {
        const inAt = c.appearAtFrames;
        const outAt = c.disappearAtFrames;
        const opacity = interpolate(
          frame,
          [inAt, inAt + fps * 0.25, outAt - fps * 0.25, outAt],
          [0, 1, 1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        return (
          <CaptionCard key={i} text={c.text} accent={c.accent} opacity={opacity} index={i} />
        );
      })}
    </AbsoluteFill>
  );
};

const HighlightBox: React.FC<{ region: RegionPreset }> = ({ region }) => {
  const box = resolveRegion(region);
  return (
    <div
      style={{
        position: 'absolute',
        left: box.x,
        top: box.y,
        width: box.width,
        height: box.height,
        border: `6px solid ${BRAND.colors.accents.cyan}`,
        borderRadius: 24,
        boxShadow: `0 0 40px ${BRAND.colors.accents.cyan}80`,
      }}
    />
  );
};

const CaptionCard: React.FC<{
  text: string;
  accent: AccentPreset;
  opacity: number;
  index: number;
}> = ({ text, accent, opacity, index }) => {
  const accentHex = resolveAccent(accent);
  const safe = BRAND.video.safeArea;
  return (
    <div
      style={{
        position: 'absolute',
        left: safe.x,
        right: safe.x,
        bottom: 200 + index * 40,
        opacity,
        fontFamily: BRAND.fonts.display,
        color: BRAND.colors.paper,
        fontSize: 56,
        fontWeight: 700,
        lineHeight: 1.2,
        textAlign: 'center',
        padding: '24px 40px',
        background: 'rgba(0,0,0,0.55)',
        borderLeft: `8px solid ${accentHex}`,
        borderRadius: 16,
        backdropFilter: 'blur(4px)',
      }}
    >
      {text}
    </div>
  );
};
