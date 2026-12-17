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
import {
  getActiveWordsRange,
  getBeatAtTime,
  TOTAL_DURATION,
} from './story/timeline';

export type MainCompositionProps = {
  showCaptions?: boolean;
  showHeader?: boolean;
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
  showHeader = true,
}) => {
  useWaitForWebFonts();

  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // Derive timing strictly from frame / fps so FPS overrides (24, 30, 60) stay synced
  const t = Math.max(0, Math.min(TOTAL_DURATION, frame / Math.max(1, fps)));
  const activeBeat = getBeatAtTime(t);
  const activeWords = getActiveWordsRange(t);

  const aspect = width / Math.max(1, height);
  const scale = Math.min(width, height) / 1080;
  const isPortrait = aspect < 0.85;

  const camFov = aspect < 0.85 ? 43 : aspect < 1.15 ? 38 : 34;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0e0e10',
        overflow: 'hidden',
        fontFamily: "var(--font-serif, 'Source Serif 4', Georgia, serif)",
        color: '#ebe2cf',
      }}
    >
      {/* 3D Pop-Up Paper-Craft Diorama inside @remotion/three ThreeCanvas */}
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        shadows="basic"
        frameloop="demand"
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ fov: camFov, near: 0.5, far: 160 }}
        style={{ width, height, display: 'block' }}
      >
        <PaperDioramaScene t={t} width={width} height={height} />
      </ThreeCanvas>

      {/* Voiceover Narration Audio */}
      <Audio src={staticFile('audio/narration.wav')} />

      {/* Top Editorial Beat Header */}
      {showHeader ? (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            paddingTop: Math.round(22 * scale),
            paddingBottom: Math.round(42 * scale),
            paddingLeft: Math.round(30 * scale),
            paddingRight: Math.round(30 * scale),
            background:
              'linear-gradient(to bottom, rgba(18, 17, 16, 0.78) 0%, rgba(18, 17, 16, 0.38) 58%, rgba(18, 17, 16, 0) 100%)',
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: Math.round(16 * scale),
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: Math.round(14 * scale) }}>
            <span
              style={{
                fontFamily: "var(--font-display, 'Cormorant Garamond', Georgia, serif)",
                fontSize: Math.round(28 * scale),
                letterSpacing: '0.025em',
                color: '#f5ecda',
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)',
              }}
            >
              Spencer Estate
            </span>
            {!isPortrait ? (
              <span
                style={{
                  fontSize: Math.round(15 * scale),
                  color: 'rgba(235, 226, 207, 0.88)',
                  textShadow: '0 1px 6px rgba(0, 0, 0, 0.85)',
                }}
              >
                Beat {activeBeat.label} &middot; {activeBeat.title}
              </span>
            ) : null}
          </div>

          <span
            style={{
              fontFamily: "var(--font-mono, 'IBM Plex Mono', ui-monospace, monospace)",
              fontVariantNumeric: 'tabular-nums',
              fontSize: Math.round(14 * scale),
              color: 'rgba(235, 226, 207, 0.85)',
              textShadow: '0 1px 6px rgba(0, 0, 0, 0.85)',
            }}
          >
            Beat {activeBeat.label}
          </span>
        </div>
      ) : null}

      {/* Synchronized Word-Highlighted Narration Captions */}
      {showCaptions && activeWords ? (
        <div
          style={{
            position: 'absolute',
            left: Math.round((isPortrait ? 32 : 48) * scale),
            right: Math.round((isPortrait ? 32 : 48) * scale),
            bottom: Math.round((isPortrait ? 72 : 52) * scale),
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              maxWidth: Math.round((isPortrait ? 920 : 1080) * scale),
              backgroundColor: 'rgba(18, 17, 16, 0.84)',
              border: `${Math.max(1, Math.round(1.2 * scale))}px solid rgba(235, 226, 207, 0.16)`,
              padding: `${Math.round(12 * scale)}px ${Math.round(24 * scale)}px`,
              textAlign: 'center',
              boxShadow: `0 ${Math.round(10 * scale)}px ${Math.round(28 * scale)}px rgba(0, 0, 0, 0.55)`,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: Math.round((isPortrait ? 26 : 24) * scale),
                lineHeight: 1.45,
                letterSpacing: '0.01em',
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
                        ? '#ffcf7d'
                        : isSpoken
                          ? '#f4ecd8'
                          : 'rgba(235, 226, 207, 0.44)',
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
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
