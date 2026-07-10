import React from 'react';
import { Composition } from 'remotion';
import { BRAND } from './brand/tokens';
import { Hook } from './compositions/overlay/Hook';
import { Proof } from './compositions/overlay/Proof';
import { Reaction } from './compositions/overlay/Reaction';
import { ScreenHighlight } from './compositions/screenshow/ScreenHighlight';

const V = BRAND.video;

export const Root: React.FC = () => (
  <>
    <Composition
      id="overlay-hook"
      component={Hook}
      durationInFrames={V.fps * 30}
      fps={V.fps}
      width={V.width}
      height={V.height}
      defaultProps={{
        overlayText: 'Most people quit language apps in week three.',
        accent: 'rose' as const,
        durationSec: 30,
      }}
    />
    <Composition
      id="overlay-proof"
      component={Proof}
      durationInFrames={V.fps * 30}
      fps={V.fps}
      width={V.width}
      height={V.height}
      defaultProps={{
        overlayLines: ['3 minutes a day.', 'One sentence at a time.', 'Zero flashcards.'],
        accent: 'cyan' as const,
        durationSec: 30,
      }}
    />
    <Composition
      id="overlay-reaction"
      component={Reaction}
      durationInFrames={V.fps * 30}
      fps={V.fps}
      width={V.width}
      height={V.height}
      defaultProps={{
        overlayText: "Fluency isn't magic. It's reps.",
        accent: 'violet' as const,
        durationSec: 30,
      }}
    />
    <Composition
      id="screenshow-screen-highlight"
      component={ScreenHighlight}
      durationInFrames={V.fps * 15}
      fps={V.fps}
      width={V.width}
      height={V.height}
      defaultProps={{
        footage: '',
        clipStartFrames: 0,
        clipEndFrames: V.fps * 15,
        highlightRegion: 'top-right' as const,
        captions: [],
      }}
    />
  </>
);
