import React from 'react';
import { Composition } from 'remotion';
import './remotion.css';
import { MainComposition } from './MainComposition';
import { FPS, TOTAL_DURATION } from './story/timeline';

const DURATION_FRAMES = Math.round(TOTAL_DURATION * FPS);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Main"
        component={MainComposition}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={{
          showCaptions: true,
          showHeader: true,
        }}
      />
      <Composition
        id="MainVertical"
        component={MainComposition}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={{
          showCaptions: true,
          showHeader: true,
        }}
      />
    </>
  );
};
