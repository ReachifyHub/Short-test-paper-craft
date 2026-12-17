export function smootherstep(e0: number, e1: number, x: number): number;

export function polarCameraPos(opts?: {
  target?: [number, number, number];
  azim?: number;
  pitchDeg?: number;
  dist?: number;
  time?: number;
  drift?: number;
}): [number, number, number];

export class Spring {
  x: number;
  v: number;
  target: number;
  constructor(opts?: { value?: number; hz?: number; zeta?: number });
  step(dt: number): number;
  set(target: number): void;
  reset(x?: number): this;
  get p(): number;
  get settled(): boolean;
}

export class FlapSpring {
  p: number;
  v: number;
  target: number;
  locked: boolean;
  atRest: boolean;
  constructor(opts?: { p?: number; size?: number; jitter?: number; quiverJitter?: number });
  reset(p?: number): this;
  set(target: number): void;
  step(dt: number): number;
}

export function windSway(
  t: number,
  x: number,
  z: number,
  opts?: { amp?: number; hz?: number; phase?: number; dir?: number; heroHeight?: number }
): number;
