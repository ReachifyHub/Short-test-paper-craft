import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, PlayerRef } from '@remotion/player';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MainComposition, MainCompositionProps } from './MainComposition';
import {
  BEATS,
  FPS,
  getBeatAtTime,
  TOTAL_DURATION,
} from './story/timeline';

type AspectMode = '16:9' | '9:16' | 'full';

const DURATION_FRAMES = Math.round(TOTAL_DURATION * FPS);

function parseInitialParams(): {
  initialTime: number;
  initialAspect: AspectMode;
  cleanMode: boolean;
} {
  if (typeof window === 'undefined') {
    return { initialTime: 0, initialAspect: '16:9', cleanMode: false };
  }
  const params = new URLSearchParams(window.location.search);
  const tRaw = parseFloat(params.get('t') || '0');
  const initialTime = Number.isFinite(tRaw)
    ? Math.max(0, Math.min(TOTAL_DURATION, tRaw))
    : 0;
  const aspectParam = params.get('aspect');
  const initialAspect: AspectMode =
    aspectParam === '9:16' || aspectParam === '16:9' || aspectParam === 'full'
      ? aspectParam
      : window.innerHeight > window.innerWidth
        ? '9:16'
        : '16:9';
  const cleanMode = params.get('clean') === '1';
  return { initialTime, initialAspect, cleanMode };
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_DURATION, sec));
  const s = Math.floor(clamped);
  const tenths = Math.floor((clamped - s) * 10);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}.${tenths}`;
}

export default function App() {
  const { initialTime, initialAspect, cleanMode } = useMemo(parseInitialParams, []);
  const initialFrame = useMemo(
    () => Math.max(0, Math.min(DURATION_FRAMES - 1, Math.round(initialTime * FPS))),
    [initialTime]
  );

  const stageAreaRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<PlayerRef | null>(null);

  const [currentFrame, setCurrentFrame] = useState<number>(initialFrame);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [aspectMode, setAspectMode] = useState<AspectMode>(initialAspect);
  const [showCaptions, setShowCaptions] = useState<boolean>(!cleanMode);
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(cleanMode);
  const [fullSize, setFullSize] = useState<{ w: number; h: number }>({
    w: 1280,
    h: 720,
  });

  // Track viewport size for 'full' mode
  useEffect(() => {
    const el = stageAreaRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 10 && height > 10) {
          setFullSize({ w: Math.round(width), h: Math.round(height) });
        }
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Subscribe to @remotion/player events
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrameUpdate = (e: { detail: { frame: number } }) => {
      setCurrentFrame(e.detail.frame);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    player.addEventListener('frameupdate', onFrameUpdate);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);
    player.addEventListener('ended', onEnded);

    return () => {
      player.removeEventListener('frameupdate', onFrameUpdate);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
      player.removeEventListener('ended', onEnded);
    };
  }, [aspectMode]);

  const currentTime = currentFrame / FPS;
  const activeBeat = getBeatAtTime(currentTime);

  const seekToTime = useCallback((sec: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION, sec));
    const targetFrame = Math.max(
      0,
      Math.min(DURATION_FRAMES - 1, Math.round(clamped * FPS))
    );
    playerRef.current?.seekTo(targetFrame);
    setCurrentFrame(targetFrame);
  }, []);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isPlaying()) {
      player.pause();
    } else {
      if (currentFrame >= DURATION_FRAMES - 2) {
        player.seekTo(0);
      }
      player.play();
    }
  }, [currentFrame]);

  const handleRestart = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    player.seekTo(0);
    setCurrentFrame(0);
    player.play();
  }, []);

  const handleStepFrame = useCallback(
    (deltaFrames: number) => {
      const player = playerRef.current;
      if (!player) return;
      if (player.isPlaying()) player.pause();
      const next = Math.max(
        0,
        Math.min(DURATION_FRAMES - 1, currentFrame + deltaFrames)
      );
      player.seekTo(next);
      setCurrentFrame(next);
    },
    [currentFrame]
  );

  const handleToggleMute = useCallback(() => {
    const player = playerRef.current;
    setIsMuted((prev) => {
      const next = !prev;
      if (player) {
        if (next) player.mute();
        else player.unmute();
      }
      return next;
    });
  }, []);

  const handleDownloadFrame = useCallback(() => {
    const container = stageAreaRef.current;
    const canvas = container?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `spencer-estate-f${String(currentFrame).padStart(4, '0')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [currentFrame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleStepFrame(1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleStepFrame(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, handleStepFrame]);

  const compWidth =
    aspectMode === '9:16' ? 1080 : aspectMode === '16:9' ? 1920 : Math.max(320, fullSize.w);
  const compHeight =
    aspectMode === '9:16' ? 1920 : aspectMode === '16:9' ? 1080 : Math.max(240, fullSize.h);

  const inputProps = useMemo<MainCompositionProps>(
    () => ({
      showCaptions,
      showHeader: !cleanMode,
    }),
    [showCaptions, cleanMode]
  );

  const containerBoxStyle =
    aspectMode === 'full'
      ? { width: '100%', height: '100%' }
      : aspectMode === '9:16'
        ? {
            aspectRatio: '9 / 16',
            height: '100%',
            maxWidth: '100%',
            maxHeight: '100%',
          }
        : {
            aspectRatio: '16 / 9',
            width: '100%',
            maxHeight: '100%',
            maxWidth: 'calc((100vh - 120px) * 16 / 9)',
          };

  return (
    <div className="relative w-full h-full bg-[#0e0e10] flex flex-col items-center justify-between overflow-hidden">
      {/* Main Remotion Player Viewport */}
      <div
        ref={stageAreaRef}
        className="relative flex-1 w-full min-h-0 flex items-center justify-center p-2 sm:p-3 overflow-hidden"
      >
        <div
          style={containerBoxStyle}
          className="relative bg-[#151412] shadow-2xl overflow-hidden flex items-center justify-center"
        >
          <Player
            key={`${aspectMode}-${compWidth}-${compHeight}`}
            ref={playerRef}
            component={MainComposition}
            compositionWidth={compWidth}
            compositionHeight={compHeight}
            fps={FPS}
            durationInFrames={DURATION_FRAMES}
            initialFrame={initialFrame}
            inputProps={inputProps}
            controls={false}
            clickToPlay={false}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      </div>

      {/* Collapsible Compact Transport & Framing Dock */}
      {!cleanMode && (
        <div className="w-full flex flex-col items-center shrink-0 pb-2 px-3 z-20">
          <button
            type="button"
            onClick={() => setControlsCollapsed((v) => !v)}
            className="mb-1 px-2.5 py-0.5 text-[11px] font-mono-tabular text-[#ebe2cf]/70 hover:text-[#ebe2cf] bg-[#141312]/90 border border-[#ebe2cf]/15 flex items-center gap-1 cursor-pointer transition-colors"
            title={controlsCollapsed ? 'Show Controls' : 'Hide Controls'}
          >
            {controlsCollapsed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            <span>{controlsCollapsed ? 'Controls' : 'Hide Controls'}</span>
          </button>

          {!controlsCollapsed && (
            <div className="w-full max-w-4xl bg-[#141312]/95 border border-[#ebe2cf]/15 px-3.5 py-2 shadow-2xl flex flex-col gap-1.5">
              {/* Timeline Scrubber with Beat Tick Markers */}
              <div className="relative flex items-center h-4">
                <div className="absolute inset-x-0 flex items-center pointer-events-none">
                  {BEATS.slice(1).map((b) => (
                    <span
                      key={b.id}
                      style={{ left: `${(b.start / TOTAL_DURATION) * 100}%` }}
                      className="absolute w-px h-3 bg-[#ebe2cf]/35"
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={DURATION_FRAMES - 1}
                  step={1}
                  value={currentFrame}
                  onChange={(e) => {
                    const f = parseInt(e.target.value, 10);
                    playerRef.current?.seekTo(f);
                    setCurrentFrame(f);
                  }}
                  aria-label="Timeline scrubber"
                  className="story-scrubber w-full z-10"
                />
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="flex items-center gap-1.5 px-3 py-1 bg-[#842323] hover:bg-[#9b2a2a] text-[#f7f0e1] font-medium cursor-pointer transition-colors"
                  >
                    {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRestart}
                    title="Restart"
                    className="p-1.5 text-[#ebe2cf]/75 hover:text-[#ebe2cf] hover:bg-[#ebe2cf]/10 cursor-pointer transition-colors"
                  >
                    <RotateCcw size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStepFrame(-1)}
                    title="Previous frame (1/30s)"
                    className="p-1.5 text-[#ebe2cf]/75 hover:text-[#ebe2cf] hover:bg-[#ebe2cf]/10 cursor-pointer transition-colors"
                  >
                    <SkipBack size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStepFrame(1)}
                    title="Next frame (1/30s)"
                    className="p-1.5 text-[#ebe2cf]/75 hover:text-[#ebe2cf] hover:bg-[#ebe2cf]/10 cursor-pointer transition-colors"
                  >
                    <SkipForward size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    title={isMuted ? 'Unmute narration' : 'Mute narration'}
                    className="p-1.5 text-[#ebe2cf]/75 hover:text-[#ebe2cf] hover:bg-[#ebe2cf]/10 cursor-pointer transition-colors"
                  >
                    {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  </button>

                  <span className="ml-1 font-mono-tabular text-[11px] text-[#ebe2cf]/65 hidden sm:inline">
                    {formatTime(currentTime)} / {formatTime(TOTAL_DURATION)}
                  </span>
                </div>

                {/* Beat Tableau Jump Buttons */}
                <div className="flex items-center gap-1">
                  {BEATS.map((b) => {
                    const active = activeBeat.id === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => seekToTime(b.start + 0.05)}
                        title={b.title}
                        className={`px-2 py-1 text-[11px] border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#ebe2cf] text-[#171615] border-[#ebe2cf] font-semibold'
                            : 'bg-transparent text-[#ebe2cf]/70 border-[#ebe2cf]/15 hover:text-[#ebe2cf] hover:border-[#ebe2cf]/35'
                        }`}
                      >
                        Beat {b.label}
                      </button>
                    );
                  })}
                </div>

                {/* Aspect Ratio + Captions + Snapshot */}
                <div className="flex items-center gap-1">
                  <div className="flex items-center border border-[#ebe2cf]/15">
                    {(['16:9', '9:16', 'full'] as AspectMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setAspectMode(mode)}
                        className={`px-2 py-1 text-[11px] font-mono-tabular cursor-pointer transition-colors ${
                          aspectMode === mode
                            ? 'bg-[#3e4650] text-[#f5ecda]'
                            : 'text-[#ebe2cf]/65 hover:text-[#ebe2cf]'
                        }`}
                      >
                        {mode === 'full' ? 'Fill' : mode}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCaptions((v) => !v)}
                    title={showCaptions ? 'Hide captions' : 'Show captions'}
                    className={`p-1.5 border cursor-pointer transition-colors ${
                      showCaptions
                        ? 'border-[#ebe2cf]/35 text-[#ebe2cf] bg-[#ebe2cf]/10'
                        : 'border-[#ebe2cf]/15 text-[#ebe2cf]/50 hover:text-[#ebe2cf]'
                    }`}
                  >
                    <Subtitles size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadFrame}
                    title="Save frame PNG"
                    className="p-1.5 border border-[#ebe2cf]/15 text-[#ebe2cf]/70 hover:text-[#ebe2cf] hover:border-[#ebe2cf]/35 cursor-pointer transition-colors"
                  >
                    <Camera size={13} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
