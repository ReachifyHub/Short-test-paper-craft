import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const DURATION_SEC = 36.6;
const NUM_SAMPLES = Math.round(SAMPLE_RATE * DURATION_SEC);

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

const left = new Float32Array(NUM_SAMPLES);
const right = new Float32Array(NUM_SAMPLES);
const rng = createRng(19960322);

function addNoiseBurst(startSec, durationSec, gain, lpCoeff, pan = 0) {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const len = Math.floor(durationSec * SAMPLE_RATE);
  let lp = 0;
  let hp = 0;
  let prev = 0;
  const gL = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = gain * Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = 0; i < len && startIdx + i < NUM_SAMPLES; i++) {
    const u = i / len;
    const env = Math.sin(u * Math.PI) * Math.pow(1 - u, 0.55);
    const w = rng() * 2 - 1;
    lp += lpCoeff * (w - lp);
    hp = 0.85 * (hp + lp - prev);
    prev = lp;
    const s = hp * env;
    left[startIdx + i] += s * gL;
    right[startIdx + i] += s * gR;
  }
}

function addHeavyThud(startSec, baseFreq, durationSec, gain, pan = 0) {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const len = Math.floor(durationSec * SAMPLE_RATE);
  let lp = 0;
  let phase = 0;
  const gL = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = gain * Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = 0; i < len && startIdx + i < NUM_SAMPLES; i++) {
    const dt = i / SAMPLE_RATE;
    const u = i / len;
    const freq = baseFreq * Math.exp(-u * 2.4) + 28;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const body = Math.sin(phase) * Math.exp(-dt * 7.5);
    const click = Math.sin(2 * Math.PI * 240 * dt) * Math.exp(-dt * 42) * 0.35;
    const w = rng() * 2 - 1;
    lp += 0.14 * (w - lp);
    const grit = lp * Math.exp(-dt * 14) * 0.45;
    const s = body + click + grit;
    left[startIdx + i] += s * gL;
    right[startIdx + i] += s * gR;
  }
}

function addRelayClick(startSec, gain, pan = 0) {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const len = Math.floor(0.14 * SAMPLE_RATE);
  let lp = 0;
  const gL = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = gain * Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = 0; i < len && startIdx + i < NUM_SAMPLES; i++) {
    const dt = i / SAMPLE_RATE;
    const snap = Math.sin(2 * Math.PI * 960 * dt) * Math.exp(-dt * 85) * 0.55;
    const buzz = Math.sin(2 * Math.PI * 120 * dt) * Math.exp(-dt * 28) * 0.25;
    const w = rng() * 2 - 1;
    lp += 0.3 * (w - lp);
    const s = snap + buzz + lp * Math.exp(-dt * 60) * 0.35;
    left[startIdx + i] += s * gL;
    right[startIdx + i] += s * gR;
  }
}

let windLpL = 0;
let windLpR = 0;
for (let i = 0; i < NUM_SAMPLES; i++) {
  const t = i / SAMPLE_RATE;
  const fadeIn = smoothstep(0.0, 1.4, t);
  const fadeOut = 1 - smoothstep(35.3, 36.6, t);
  const env = fadeIn * fadeOut;

  const labWindow = smoothstep(11.6, 12.4, t) * (1 - smoothstep(18.7, 19.3, t));
  const dreadBoost = smoothstep(23.5, 29.0, t);

  const f1 = 46.25;
  const f2 = 69.3;
  const labHum = Math.sin(2 * Math.PI * 120 * t) * 0.045 * labWindow;
  const droneBase =
    Math.sin(2 * Math.PI * f1 * t + 0.35 * Math.sin(2 * Math.PI * 0.17 * t)) * 0.16 +
    Math.sin(2 * Math.PI * f2 * t + 0.2 * Math.cos(2 * Math.PI * 0.11 * t)) *
      (0.06 + 0.07 * dreadBoost) +
    Math.sin(2 * Math.PI * 30.87 * t) * (0.05 + 0.09 * dreadBoost);

  const wL = rng() * 2 - 1;
  const wR = rng() * 2 - 1;
  windLpL += 0.014 * (wL - windLpL);
  windLpR += 0.014 * (wR - windLpR);
  const airBedGain = 0.22 + 0.16 * (1 - labWindow) + 0.12 * dreadBoost;

  left[i] += (droneBase + labHum + windLpL * airBedGain) * env;
  right[i] += (droneBase * 0.96 + labHum * 1.04 + windLpR * airBedGain) * env;
}

addNoiseBurst(1.72, 0.72, 0.15, 0.22, -0.35);
addNoiseBurst(2.05, 0.55, 0.11, 0.28, 0.35);
addNoiseBurst(2.6, 0.85, 0.17, 0.24, -0.15);
addNoiseBurst(2.85, 0.75, 0.17, 0.22, 0.2);
addNoiseBurst(3.05, 0.9, 0.19, 0.2, 0.0);

addHeavyThud(11.82, 74, 0.95, 0.34, 0.0);
addNoiseBurst(11.85, 0.55, 0.18, 0.18, 0.0);

addHeavyThud(25.35, 88, 0.72, 0.38, -0.55);
addHeavyThud(25.75, 84, 0.72, 0.38, 0.55);
addHeavyThud(26.15, 80, 0.78, 0.42, 0.0);
addHeavyThud(26.65, 72, 0.85, 0.46, 0.0);
addHeavyThud(27.35, 64, 0.98, 0.5, 0.0);

addRelayClick(32.02, 0.26, 0.45);
addRelayClick(32.82, 0.26, -0.45);
addRelayClick(33.62, 0.28, 0.0);
addRelayClick(35.02, 0.3, 0.0);

let peak = 0;
for (let i = 0; i < NUM_SAMPLES; i++) {
  left[i] = Math.tanh(left[i] * 0.95);
  right[i] = Math.tanh(right[i] * 0.95);
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
}

const dataBytes = NUM_SAMPLES * 4;
const buf = Buffer.alloc(44 + dataBytes);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + dataBytes, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SAMPLE_RATE, 24);
buf.writeUInt32LE(SAMPLE_RATE * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(dataBytes, 40);

let off = 44;
for (let i = 0; i < NUM_SAMPLES; i++) {
  const sL = clamp(Math.round(left[i] * 32767), -32768, 32767);
  const sR = clamp(Math.round(right[i] * 32767), -32768, 32767);
  buf.writeInt16LE(sL, off);
  buf.writeInt16LE(sR, off + 2);
  off += 4;
}

const outDir = path.resolve('public/audio');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'atmosphere_sfx.wav');
fs.writeFileSync(outPath, buf);
console.log(
  `Generated ${outPath} (${DURATION_SEC}s, ${SAMPLE_RATE}Hz stereo, ${(buf.length / 1024 / 1024).toFixed(2)} MB, peak=${peak.toFixed(3)})`
);
