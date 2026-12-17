import { FlapSpring, smootherstep } from '../papercraft/paper-motion.js';
import transcriptRaw from '../../public/assets/aistudio/short_test_craft_json_c0fbd9e6.json';

export interface WordTiming {
  word: string;
  start: number;
  end: number;
  confidence: number;
  punctuated_word: string;
}

export interface TranscriptData {
  transcript: string;
  words: WordTiming[];
}

export const TRANSCRIPT_DATA: TranscriptData = transcriptRaw as TranscriptData;

export const AUDIO_DURATION = 35.6;
export const TAIL_HOLD = 1.0;
export const TOTAL_DURATION = AUDIO_DURATION + TAIL_HOLD; // 36.6s
export const FPS = 30;

export interface BeatDefinition {
  id: 1 | 2 | 3 | 4;
  label: string;
  title: string;
  start: number;
  end: number;
  excerpt: string;
}

export const BEATS: BeatDefinition[] = [
  {
    id: 1,
    label: 'I',
    title: 'The Mountain Blueprint',
    start: 0.0,
    end: 9.45,
    excerpt:
      'George Trevor was hired to build a mountain mansion full of hidden passages and secret underground tunnels.',
  },
  {
    id: 2,
    label: 'II',
    title: 'Beneath the Masterpiece',
    start: 9.45,
    end: 19.0,
    excerpt:
      'He thought he was designing a masterpiece. He never knew Oswald Spencer was hiding a secret biological lab beneath it.',
  },
  {
    id: 3,
    label: 'III',
    title: 'Every Exit Sealed',
    start: 19.0,
    end: 29.6,
    excerpt:
      'Once the mansion stood complete, Trevor knew too much. So Spencer invited him back and sealed every exit.',
  },
  {
    id: 4,
    label: 'IV',
    title: 'His Own Tomb',
    start: 29.6,
    end: TOTAL_DURATION,
    excerpt:
      'He drew every hidden wall in that house, and it still became his tomb.',
  },
];

export function getBeatAtTime(t: number): BeatDefinition {
  for (const beat of BEATS) {
    if (t < beat.end) return beat;
  }
  return BEATS[BEATS.length - 1];
}

export interface SubtitlePhrase {
  start: number;
  end: number;
  text: string;
  beatId: 1 | 2 | 3 | 4;
}

export const SUBTITLE_PHRASES: SubtitlePhrase[] = [
  { start: 0.0, end: 4.3, text: 'George Trevor was hired to build a mountain mansion', beatId: 1 },
  { start: 4.3, end: 9.45, text: 'full of hidden passages and secret underground tunnels.', beatId: 1 },
  { start: 9.45, end: 12.4, text: 'He thought he was designing a masterpiece.', beatId: 2 },
  { start: 12.4, end: 18.8, text: 'He never knew Oswald Spencer was hiding a secret biological lab beneath it.', beatId: 2 },
  { start: 18.8, end: 23.8, text: 'Once the mansion stood complete, Trevor knew too much.', beatId: 3 },
  { start: 23.8, end: 29.6, text: 'So Spencer invited him back and sealed every exit.', beatId: 3 },
  { start: 29.6, end: 33.3, text: 'He drew every hidden wall in that house,', beatId: 4 },
  { start: 33.3, end: 36.6, text: 'and it still became his tomb.', beatId: 4 },
];

export function getActiveWordsRange(t: number): { phrase: SubtitlePhrase; words: WordTiming[] } | null {
  const phrase = SUBTITLE_PHRASES.find((p) => t >= p.start && t < p.end) ?? null;
  if (!phrase) return null;
  const words = TRANSCRIPT_DATA.words.filter((w) => w.start >= phrase.start - 0.05 && w.end <= phrase.end + 0.1);
  return { phrase, words };
}

/**
 * Deterministic FlapSpring Lookup Table (LUT) sampler.
 * Evaluates xikhar/papercraft's exact FlapSpring at 240Hz from rest so any absolute time t
 * yields the exact, frame-independent spring curve without delta-time accumulation.
 */
const LUT_RATE = 240;
const LUT_MAX_SEC = 2.5;
const LUT_STEPS = Math.ceil(LUT_RATE * LUT_MAX_SEC);

interface FlapLutKey {
  rise: Float32Array;
  fall: Float32Array;
}

const flapLutCache = new Map<string, FlapLutKey>();

function getFlapLut(size: number, jitter: number): FlapLutKey {
  const key = `${size.toFixed(2)}_${jitter.toFixed(2)}`;
  const cached = flapLutCache.get(key);
  if (cached) return cached;

  const rise = new Float32Array(LUT_STEPS + 1);
  const sRise = new FlapSpring({ p: 0, size, jitter });
  sRise.set(1);
  rise[0] = 0;
  for (let i = 1; i <= LUT_STEPS; i++) {
    rise[i] = sRise.step(1 / LUT_RATE);
  }

  const fall = new Float32Array(LUT_STEPS + 1);
  const sFall = new FlapSpring({ p: 1, size, jitter });
  sFall.set(0);
  fall[0] = 1;
  for (let i = 1; i <= LUT_STEPS; i++) {
    fall[i] = sFall.step(1 / LUT_RATE);
  }

  const entry = { rise, fall };
  flapLutCache.set(key, entry);
  return entry;
}

function sampleLut(arr: Float32Array, dtSinceStart: number): number {
  if (dtSinceStart <= 0) return arr[0];
  const fIdx = dtSinceStart * LUT_RATE;
  if (fIdx >= LUT_STEPS) return arr[LUT_STEPS];
  const i0 = Math.floor(fIdx);
  const frac = fIdx - i0;
  return arr[i0] + (arr[i0 + 1] - arr[i0]) * frac;
}

/**
 * Pure deterministic fold progress p(t) in [0, ~1.13].
 * Supports single open at `openAt` and optional close at `closeAt`.
 */
export function sampleFlapAt(
  t: number,
  openAt: number,
  { size = 0.45, jitter = 0, closeAt = Infinity }: { size?: number; jitter?: number; closeAt?: number } = {}
): number {
  if (t < openAt) return 0;
  const lut = getFlapLut(size, jitter);
  if (t < closeAt) {
    return sampleLut(lut.rise, t - openAt);
  }
  const openValAtClose = sampleLut(lut.rise, closeAt - openAt);
  const fallVal = sampleLut(lut.fall, t - closeAt);
  return openValAtClose * fallVal;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function easeOutCubic(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function smoothWindow(t: number, inStart: number, inEnd: number, outStart = Infinity, outEnd = Infinity): number {
  const fadeIn = smootherstep(inStart, inEnd, t);
  const fadeOut = outStart < Infinity ? 1 - smootherstep(outStart, outEnd, t) : 1;
  return fadeIn * fadeOut;
}
