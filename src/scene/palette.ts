import * as THREE from 'three';

export const PALETTE = {
  // Base cardstock & parchment tones (dark gaming lore, weathered cream & charcoal)
  parchment: '#e7dcc5',
  parchmentWarm: '#dfd1b4',
  parchmentShadow: '#c7b696',
  deskBg: '#121213',
  ink: '#211d19',
  inkSoft: '#494139',

  // Architectural stone, slate, wood, bronze
  stoneLight: '#c7bba3',
  stoneMid: '#968a74',
  stoneDark: '#5b5347',
  stoneInner: '#5d5549',
  roofSlate: '#333a44',
  roofSlateDark: '#232830',
  bronze: '#7a6040',
  timber: '#453224',

  // Dark jagged Arclay pine silhouettes & mountain ridges
  pineLight: '#2b3629',
  pineMid: '#1f281e',
  pineDark: '#141a14',
  ridgeFar: '#464d54',
  ridgeMid: '#363c42',

  // Subterranean lab & crimson wax/seals
  labFloor: '#1c2630',
  labWall: '#25313e',
  labSteel: '#344150',
  labGlow: '#9cdbb4',
  labCyan: '#88d0cc',
  labAmber: '#d9c589',
  crimson: '#842323',
  crimsonDark: '#551414',
  windowGlow: '#ffbe59',
  windowUnlit: '#473b2d',
  trevorCoat: '#44403b',
  trevorHat: '#24211f',
};

export interface MoodState {
  keyColor: string;
  keyIntensity: number;
  keyDir: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  skyColor: string;
  groundColor: string;
  skyIntensity: number;
  leakColor: string;
  wrap: number;
  trans: number;
  transTint: string;
  hazeColor: string;
  hazeStart: number;
  hazeEnd: number;
  hazeAmount: number;
  exposure: number;
  contrast: number;
  saturation: number;
  tint: [number, number, number];
  shadowTint: string;
  shadowLift: number;
  vignette: number;
  vignetteColor: string;
  aoTint: string;
  bgColor: string;
}

export const MOOD_DAY: MoodState = {
  keyColor: '#ffdfb5',
  keyIntensity: 2.9,
  keyDir: [-0.72, 0.96, 0.58],
  fillColor: '#d9ccb8',
  fillIntensity: 0.82,
  skyColor: '#e8dbc4',
  groundColor: '#827058',
  skyIntensity: 0.44,
  leakColor: '#6e4c32',
  wrap: 0.32,
  trans: 0.22,
  transTint: '#e0b384',
  hazeColor: '#bfb096',
  hazeStart: 22,
  hazeEnd: 62,
  hazeAmount: 0.46,
  exposure: 0.84,
  contrast: 1.16,
  saturation: 0.8,
  tint: [1.0, 0.98, 0.96],
  shadowTint: '#2b1e14',
  shadowLift: 0.032,
  vignette: 0.14,
  vignetteColor: '#1a140f',
  aoTint: '#3e2b1b',
  bgColor: '#1d1a16',
};

export const MOOD_LAB: MoodState = {
  keyColor: '#8eb5cf',
  keyIntensity: 0.58,
  keyDir: [0.18, 0.92, 0.38],
  fillColor: '#4e758e',
  fillIntensity: 0.52,
  skyColor: '#2d4559',
  groundColor: '#111a24',
  skyIntensity: 0.36,
  leakColor: '#182838',
  wrap: 0.42,
  trans: 0.06,
  transTint: '#78c4aa',
  hazeColor: '#0e1720',
  hazeStart: 7,
  hazeEnd: 26,
  hazeAmount: 0.62,
  exposure: 0.72,
  contrast: 1.18,
  saturation: 0.88,
  tint: [0.88, 0.97, 1.06],
  shadowTint: '#0a131e',
  shadowLift: 0.034,
  vignette: 0.38,
  vignetteColor: '#04070b',
  aoTint: '#0f1b28',
  bgColor: '#080d13',
};

export const MOOD_DUSK: MoodState = {
  keyColor: '#c98563',
  keyIntensity: 1.15,
  keyDir: [-0.84, 0.46, 0.52],
  fillColor: '#4f64a6',
  fillIntensity: 0.52,
  skyColor: '#435596',
  groundColor: '#182038',
  skyIntensity: 0.36,
  leakColor: '#1c264d',
  wrap: 0.36,
  trans: 0.14,
  transTint: '#6878b8',
  hazeColor: '#192138',
  hazeStart: 15,
  hazeEnd: 52,
  hazeAmount: 0.68,
  exposure: 0.65,
  contrast: 1.18,
  saturation: 0.88,
  tint: [0.88, 0.91, 1.08],
  shadowTint: '#0c1229',
  shadowLift: 0.028,
  vignette: 0.28,
  vignetteColor: '#070a14',
  aoTint: '#111836',
  bgColor: '#0c101d',
};

export const MOOD_NIGHT: MoodState = {
  keyColor: '#7b9ce3',
  keyIntensity: 1.02,
  keyDir: [-0.56, 0.9, 0.66],
  fillColor: '#4862ad',
  fillIntensity: 0.5,
  skyColor: '#31478a',
  groundColor: '#111936',
  skyIntensity: 0.34,
  leakColor: '#16214d',
  wrap: 0.44,
  trans: 0.08,
  transTint: '#566eb0',
  hazeColor: '#0e1630',
  hazeStart: 15,
  hazeEnd: 48,
  hazeAmount: 0.76,
  exposure: 0.56,
  contrast: 1.18,
  saturation: 0.9,
  tint: [0.8, 0.89, 1.15],
  shadowTint: '#080c1e',
  shadowLift: 0.03,
  vignette: 0.38,
  vignetteColor: '#03050b',
  aoTint: '#0e1530',
  bgColor: '#070a17',
};

export const MOOD_DARK_END: MoodState = {
  keyColor: '#5675bd',
  keyIntensity: 0.46,
  keyDir: [-0.56, 0.9, 0.66],
  fillColor: '#2c417d',
  fillIntensity: 0.28,
  skyColor: '#1f2e5e',
  groundColor: '#090e1f',
  skyIntensity: 0.22,
  leakColor: '#0e1638',
  wrap: 0.46,
  trans: 0.05,
  transTint: '#3e5391',
  hazeColor: '#070b1a',
  hazeStart: 12,
  hazeEnd: 40,
  hazeAmount: 0.86,
  exposure: 0.4,
  contrast: 1.22,
  saturation: 0.88,
  tint: [0.74, 0.84, 1.18],
  shadowTint: '#040712',
  shadowLift: 0.02,
  vignette: 0.58,
  vignetteColor: '#020308',
  aoTint: '#080d21',
  bgColor: '#03050c',
};

const _cA = new THREE.Color();
const _cB = new THREE.Color();

export function lerpColorHex(hexA: string, hexB: string, t: number): string {
  _cA.set(hexA);
  _cB.set(hexB);
  _cA.lerp(_cB, t);
  return '#' + _cA.getHexString();
}

export function lerpMood(a: MoodState, b: MoodState, k: number): MoodState {
  const t = Math.max(0, Math.min(1, k));
  const l = (x: number, y: number) => x + (y - x) * t;
  return {
    keyColor: lerpColorHex(a.keyColor, b.keyColor, t),
    keyIntensity: l(a.keyIntensity, b.keyIntensity),
    keyDir: [
      l(a.keyDir[0], b.keyDir[0]),
      l(a.keyDir[1], b.keyDir[1]),
      l(a.keyDir[2], b.keyDir[2]),
    ],
    fillColor: lerpColorHex(a.fillColor, b.fillColor, t),
    fillIntensity: l(a.fillIntensity, b.fillIntensity),
    skyColor: lerpColorHex(a.skyColor, b.skyColor, t),
    groundColor: lerpColorHex(a.groundColor, b.groundColor, t),
    skyIntensity: l(a.skyIntensity, b.skyIntensity),
    leakColor: lerpColorHex(a.leakColor, b.leakColor, t),
    wrap: l(a.wrap, b.wrap),
    trans: l(a.trans, b.trans),
    transTint: lerpColorHex(a.transTint, b.transTint, t),
    hazeColor: lerpColorHex(a.hazeColor, b.hazeColor, t),
    hazeStart: l(a.hazeStart, b.hazeStart),
    hazeEnd: l(a.hazeEnd, b.hazeEnd),
    hazeAmount: l(a.hazeAmount, b.hazeAmount),
    exposure: l(a.exposure, b.exposure),
    contrast: l(a.contrast, b.contrast),
    saturation: l(a.saturation, b.saturation),
    tint: [l(a.tint[0], b.tint[0]), l(a.tint[1], b.tint[1]), l(a.tint[2], b.tint[2])],
    shadowTint: lerpColorHex(a.shadowTint, b.shadowTint, t),
    shadowLift: l(a.shadowLift, b.shadowLift),
    vignette: l(a.vignette, b.vignette),
    vignetteColor: lerpColorHex(a.vignetteColor, b.vignetteColor, t),
    aoTint: lerpColorHex(a.aoTint, b.aoTint, t),
    bgColor: lerpColorHex(a.bgColor, b.bgColor, t),
  };
}
