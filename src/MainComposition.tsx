import React, { useEffect } from 'react';
import {
  AbsoluteFill,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { PaperDioramaScene } from './scene/PaperDioramaScene';
import { getActiveWordsRange, TOTAL_DURATION } from './story/timeline';

export type MainCompositionProps = {
  showCaptions?: boolean;
};

function useWaitForWebFonts() {
  const { delayRender, continueRender } = useDelayRender();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handle = delayRender('Waiting for editorial web fonts');
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      continueRender(handle);
    };

    const timer = window.setTimeout(finish, 1200);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(finish).catch(finish);
    } else {
      finish();
    }

    return () => {
      window.clearTimeout(timer);
      finish();
    };
  }, [delayRender, continueRender]);
}

export const MainComposition: React.FC<MainCompositionProps> = ({
  showCaptions = true,
}) => {
  useWaitForWebFonts();

  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const t = Math.max(0, Math.min(TOTAL_DURATION, frame / Math.max(1, fps)));
  const activeWords = getActiveWordsRange(t);

  const aspect = width / Math.max(1, height);
  const scale = Math.min(width, height) / 1080;
  const isPortrait = aspect < 0.85;
  const camFov = aspect < 0.85 ? 45 : aspect < 1.15 ? 40 : 36;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#09090b',
        overflow: 'hidden',
        fontFamily: "var(--font-serif, 'Source Serif 4', Georgia, serif)",
        color: '#f3ebd8',
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        shadows="basic"
        frameloop="demand"
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ fov: camFov, near: 0.25, far: 160 }}
        style={{ width, height, display: 'block' }}
      >
        <PaperDioramaScene t={t} width={width} height={height} />
      </ThreeCanvas>

      <Audio src={staticFile('audio/narration.wav')} volume={1} />
      <Audio src={staticFile('audio/atmosphere_sfx.wav')} volume={0.48} />

      {showCaptions && activeWords ? (
        <div
          style={{
            position: 'absolute',
            left: Math.round((isPortrait ? 44 : 110) * scale),
            right: Math.round((isPortrait ? 44 : 110) * scale),
            bottom: Math.round((isPortrait ? 52 : 28) * scale),
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <p
            style={{
              margin: 0,
              maxWidth: Math.round((isPortrait ? 880 : 1120) * scale),
              textAlign: 'center',
              fontSize: Math.round((isPortrait ? 27 : 25) * scale),
              fontWeight: 500,
              lineHeight: 1.38,
              letterSpacing: '0.014em',
              textShadow: [
                `0 ${Math.max(1, Math.round(2 * scale))}px ${Math.round(8 * scale)}px rgba(4, 4, 6, 0.96)`,
                `0 0 ${Math.round(16 * scale)}px rgba(4, 4, 6, 0.9)`,
                `0 ${Math.max(1, Math.round(1 * scale))}px ${Math.round(3 * scale)}px rgba(0, 0, 0, 1)`,
              ].join(', '),
            }}
          >
            {activeWords.words.map((w, idx) => {
              const isSpoken = t >= w.start;
              const isCurrent = t >= w.start && t <= w.end + 0.08;
              return (
                <span
                  key={`${w.start}-${idx}`}
                  style={{
                    color: isCurrent
                      ? '#ffd485'
                      : isSpoken
                        ? '#f5efe0'
                        : 'rgba(243, 235, 216, 0.58)',
                    transition: 'color 90ms linear',
                  }}
                >
                  {w.punctuated_word}
                  {idx < activeWords.words.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </p>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
