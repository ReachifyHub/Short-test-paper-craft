import * as THREE from 'three';

export const PALETTE = {
  // Base cardstock & parchment tones (dark gaming lore, weathered cream & charcoal)
  parchment: '#e7dcc5',
  parchmentWarm: '#dfd1b4',
  parchmentShadow: '#c7b696',
  deskBg: '#171615',
  ink: '#24201c',
  inkSoft: '#494139',

  // Architectural stone, slate, wood, bronze
  stoneLight: '#cfc4ad',
  stoneMid: '#a79b84',
  stoneDark: '#6b6355',
  roofSlate: '#3e4650',
  roofSlateDark: '#2c333b',
  bronze: '#7f6545',
  timber: '#5a4332',

  // Muted Arclay forest pine & mountain ridges
  pineLight: '#4b5b44',
  pineMid: '#374432',
  pineDark: '#273124',
  ridgeFar: '#596166',
  ridgeMid: '#464d54',

  // Subterranean lab & crimson wax/seals
  labFloor: '#242d38',
  labWall: '#2d3744',
  labGlow: '#a6d8b4',
  labAmber: '#d9c589',
  crimson: '#842323',
  crimsonDark: '#591616',
  windowGlow: '#ffbe59',
  windowUnlit: '#5b4b38',
  trevorCoat: '#4a4642',
  trevorHat: '#2e2b29',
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
  keyColor: '#ffe0b8',
  keyIntensity: 3.1,
  keyDir: [-0.72, 0.96, 0.58],
  fillColor: '#e0d3bf',
  fillIntensity: 0.92,
  skyColor: '#efe2cb',
  groundColor: '#8d7a60',
  skyIntensity: 0.48,
  leakColor: '#7a5436',
  wrap: 0.32,
  trans: 0.24,
  transTint: '#e6b888',
  hazeColor: '#c9bba0',
  hazeStart: 28,
  hazeEnd: 76,
  hazeAmount: 0.36,
  exposure: 0.88,
  contrast: 1.14,
  saturation: 0.84,
  tint: [1.01, 0.99, 0.97],
  shadowTint: '#322419',
  shadowLift: 0.035,
  vignette: 0.08,
  vignetteColor: '#1f1812',
  aoTint: '#483220',
  bgColor: '#25211c',
};

export const MOOD_DUSK: MoodState = {
  keyColor: '#e09265',
  keyIntensity: 1.15,
  keyDir: [-0.84, 0.46, 0.52],
  fillColor: '#485999',
  fillIntensity: 0.48,
  skyColor: '#445594',
  groundColor: '#181f38',
  skyIntensity: 0.36,
  leakColor: '#1f2952',
  wrap: 0.36,
  trans: 0.14,
  transTint: '#6878b8',
  hazeColor: '#1c2440',
  hazeStart: 16,
  hazeEnd: 56,
  hazeAmount: 0.68,
  exposure: 0.62,
  contrast: 1.18,
  saturation: 0.92,
  tint: [0.88, 0.91, 1.1],
  shadowTint: '#0e142e',
  shadowLift: 0.03,
  vignette: 0.26,
  vignetteColor: '#070a14',
  aoTint: '#111836',
  bgColor: '#0e1322',
};

export const MOOD_NIGHT: MoodState = {
  keyColor: '#7c9ee8',
  keyIntensity: 0.96,
  keyDir: [-0.62, 0.88, 0.66],
  fillColor: '#4661ab',
  fillIntensity: 0.48,
  skyColor: '#344c91',
  groundColor: '#111833',
  skyIntensity: 0.36,
  leakColor: '#172352',
  wrap: 0.42,
  trans: 0.09,
  transTint: '#6079bf',
  hazeColor: '#101833',
  hazeStart: 15,
  hazeEnd: 48,
  hazeAmount: 0.78,
  exposure: 0.56,
  contrast: 1.18,
  saturation: 0.94,
  tint: [0.8, 0.89, 1.16],
  shadowTint: '#0b1026',
  shadowLift: 0.032,
  vignette: 0.34,
  vignetteColor: '#04060d',
  aoTint: '#0f1633',
  bgColor: '#080c1a',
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
