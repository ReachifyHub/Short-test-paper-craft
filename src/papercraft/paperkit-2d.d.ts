import * as THREE from 'three';

export interface PrintHelper {
  box: { x0: number; y0: number; x1: number; y1: number; w: number; h: number };
  seed: number;
  fill(color: string): PrintHelper;
  wash(color: string, opts?: { alpha?: number; scale?: number; blurPx?: number }): PrintHelper;
  innerShade(color: string, opts?: { alpha?: number; blurPx?: number }): PrintHelper;
  draw(fn: (g: CanvasRenderingContext2D, P: PrintHelper) => void): PrintHelper;
  layer(
    shape: number[][] | Path2D | ((g: CanvasRenderingContext2D, P: PrintHelper) => void),
    color?: string,
    opts?: Record<string, unknown>
  ): void;
  parts(
    fn: (g: CanvasRenderingContext2D, ink: (color: string, how?: 'print' | 'layer') => string) => void,
    opts?: Record<string, unknown>
  ): void;
  felt(amount?: number): void;
  glow(fn: (g: CanvasRenderingContext2D, P: PrintHelper) => void): void;
  rim(opts?: Record<string, unknown>): void;
  outline(color?: string, width?: number): void;
}

export const PAPER_SERIF: string;
export function rng(seed?: number): () => number;
export function toRGB(hex: string): [number, number, number];
export function toHex(rgb: number[] | number, g?: number, b?: number): string;
export function mix(a: string, b: string, t: number): string;
export function shade(c: string, k: number): string;
export function rgba(c: string, a: number): string;
export function paperSheet(opts?: {
  size?: number;
  color?: string;
  seed?: number;
  fibres?: number;
  mottle?: number;
  grain?: number;
  tooth?: number;
  inclusions?: number;
  direction?: number;
}): HTMLCanvasElement;
export function normalMap(sheet: HTMLCanvasElement, strength?: number): HTMLCanvasElement;
export const shape: {
  rect(w: number, h: number): number[][];
  pill(w: number, h: number, r?: number): number[][];
  arch(w: number, h: number): number[][];
  gable(w: number, h: number, peak?: number): number[][];
  pine(w: number, h: number, tiers?: number): number[][];
  [key: string]: (...args: unknown[]) => number[][];
};
export function roughen(
  pts: number[][],
  r: () => number,
  opts?: { amp?: number; step?: number; period?: number; tear?: number; keepBase?: boolean }
): number[][];
export function printCard(
  pts: number[][],
  opts?: Record<string, unknown>
): { canvas: HTMLCanvasElement; glow: HTMLCanvasElement | null; box: PrintHelper['box']; mean: string };
