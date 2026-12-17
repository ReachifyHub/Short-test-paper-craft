import * as THREE from 'three';
import { crossCard, makeCard, PaperTexSet } from '../papercraft/paperkit-3d.js';
import { rng } from '../papercraft/paperkit-2d.js';
import { PALETTE } from './palette';

export interface HingedProp {
  pivot: THREE.Group;
  openAt: number;
  size: number;
  jitter: number;
  restAngle: number;
  swayAmp: number;
  x: number;
  z: number;
}

export interface FogRibbon {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseX: number;
  baseZ: number;
  speed: number;
  amp: number;
  phase: number;
  baseOpacity: number;
}

export interface ForestAndMountainsHandle {
  group: THREE.Group;
  ridges: HingedProp[];
  pines: HingedProp[];
  fogLayers: FogRibbon[];
  dispose: () => void;
}

function makeJaggedPineShape(w: number, h: number, seed: number): number[][] {
  const r = rng(seed * 97 + 13);
  const j = (amt: number) => (r() - 0.5) * amt;
  return [
    [-w * 0.09, 0],
    [w * 0.09, 0],
    [w * 0.08, h * 0.14],
    [w * (0.48 + j(0.14)), h * (0.17 + j(0.03))],
    [w * (0.16 + j(0.06)), h * 0.28],
    [w * (0.44 + j(0.14)), h * (0.34 + j(0.04))],
    [w * (0.15 + j(0.05)), h * 0.45],
    [w * (0.36 + j(0.12)), h * (0.53 + j(0.04))],
    [w * (0.11 + j(0.04)), h * 0.64],
    [w * (0.26 + j(0.09)), h * (0.72 + j(0.03))],
    [w * (0.07 + j(0.03)), h * 0.82],
    [w * (0.15 + j(0.06)), h * 0.88],
    [w * j(0.05), h],
    [-w * (0.16 + j(0.06)), h * 0.86],
    [-w * (0.08 + j(0.03)), h * 0.8],
    [-w * (0.28 + j(0.09)), h * (0.7 + j(0.03))],
    [-w * (0.12 + j(0.04)), h * 0.62],
    [-w * (0.39 + j(0.12)), h * (0.51 + j(0.04))],
    [-w * (0.15 + j(0.05)), h * 0.43],
    [-w * (0.47 + j(0.14)), h * (0.31 + j(0.04))],
    [-w * (0.17 + j(0.06)), h * 0.25],
    [-w * (0.52 + j(0.14)), h * (0.16 + j(0.03))],
    [-w * 0.08, h * 0.14],
  ];
}

function createFogRibbonTexture(seed: number): HTMLCanvasElement {
  const w = 512;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const r = rng(seed * 211 + 5);

  const grad = g.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, 'rgba(225, 214, 192, 0.36)');
  grad.addColorStop(0.55, 'rgba(218, 208, 186, 0.18)');
  grad.addColorStop(1, 'rgba(210, 200, 178, 0.0)');

  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 12) {
    const u = x / w;
    const envelope = Math.pow(Math.sin(u * Math.PI), 1.4);
    const wave = 0.58 + 0.28 * Math.sin(x * 0.045 + seed) + (r() - 0.5) * 0.12;
    const y = h * (1 - Math.max(0, envelope * wave));
    g.lineTo(x, y);
  }
  g.lineTo(w, h);
  g.closePath();
  g.fill();

  // Horizontal edge fade mask so left/right borders dissolve seamlessly
  g.save();
  g.globalCompositeOperation = 'destination-in';
  const hMask = g.createLinearGradient(0, 0, w, 0);
  hMask.addColorStop(0, 'rgba(0,0,0,0)');
  hMask.addColorStop(0.18, 'rgba(0,0,0,1)');
  hMask.addColorStop(0.82, 'rgba(0,0,0,1)');
  hMask.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hMask;
  g.fillRect(0, 0, w, h);
  g.restore();

  return c;
}

export function buildForestAndMountains(paper: PaperTexSet): ForestAndMountainsHandle {
  const group = new THREE.Group();
  const ridges: HingedProp[] = [];
  const pines: HingedProp[] = [];
  const fogLayers: FogRibbon[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Arclay Mountain Range Backdrop Cutouts
  const ridgeSpecs = [
    {
      z: -12.6,
      x: 0,
      w: 32,
      h: 7.4,
      color: PALETTE.ridgeFar,
      openAt: 1.72,
      seed: 201,
      peaks: [
        [-16, 0],
        [16, 0],
        [14.5, 4.1],
        [10.2, 6.2],
        [5.8, 4.8],
        [1.5, 7.4],
        [-3.4, 5.2],
        [-8.6, 6.8],
        [-13.5, 4.3],
      ],
    },
    {
      z: -9.6,
      x: -5.4,
      w: 19,
      h: 6.4,
      color: PALETTE.ridgeMid,
      openAt: 1.78,
      seed: 202,
      peaks: [
        [-9.5, 0],
        [9.5, 0],
        [8.9, 2.9],
        [4.5, 6.0],
        [0.4, 3.9],
        [-4.1, 6.4],
        [-8.8, 3.4],
      ],
    },
    {
      z: -9.1,
      x: 5.8,
      w: 18.5,
      h: 6.0,
      color: PALETTE.ridgeMid,
      openAt: 1.84,
      seed: 203,
      peaks: [
        [-9.25, 0],
        [9.25, 0],
        [8.6, 2.8],
        [3.8, 6.0],
        [-0.8, 3.6],
        [-5.4, 5.5],
        [-8.7, 3.1],
      ],
    },
  ];

  ridgeSpecs.forEach((spec, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(spec.x, 0, spec.z);
    group.add(pivot);

    const card = makeCard(spec.peaks, {
      paper,
      thickness: 0.11,
      edgeWidth: 0.06,
      seed: spec.seed,
      back: 'kraft',
      contact: { amount: 0.22, height: 0.8 },
      paint: (P) => {
        P.fill(spec.color);
        P.draw((g) => {
          g.strokeStyle = 'rgba(18, 16, 15, 0.45)';
          g.lineWidth = 0.045;
          for (let i = 2; i < spec.peaks.length - 1; i++) {
            const [px, py] = spec.peaks[i];
            if (py > 4.2) {
              g.beginPath();
              g.moveTo(px, py);
              g.lineTo(px + 0.9, py - 2.2);
              g.lineTo(px + 0.35, 0.1);
              g.stroke();
            }
          }
          g.lineWidth = 0.025;
          for (let sx = -spec.w * 0.42; sx < spec.w * 0.42; sx += 0.42) {
            g.beginPath();
            g.moveTo(sx, 0.15);
            g.lineTo(sx + 0.6, 1.65);
            g.stroke();
          }
        });
      },
    });
    pivot.add(card);
    ridges.push({
      pivot,
      openAt: spec.openAt,
      size: 0.68,
      jitter: (idx - 1) * 0.35,
      restAngle: 0.02,
      swayAmp: 0,
      x: spec.x,
      z: spec.z,
    });
  });

  // 2. Dense Cluster of Tall Jagged Dark Pine Silhouettes (removed HIDDEN PASSAGES placard)
  const pineCoords: Array<{ x: number; z: number; s: number; delay: number }> = [
    { x: -10.8, z: -6.4, s: 1.55, delay: 1.45 },
    { x: -8.9, z: -7.1, s: 1.72, delay: 1.5 },
    { x: -7.1, z: -6.2, s: 1.48, delay: 1.55 },
    { x: -5.3, z: -6.8, s: 1.62, delay: 1.6 },
    { x: -3.1, z: -7.3, s: 1.68, delay: 1.64 },
    { x: 0.4, z: -7.5, s: 1.75, delay: 1.68 },
    { x: 3.3, z: -7.2, s: 1.66, delay: 1.72 },
    { x: 5.5, z: -6.7, s: 1.58, delay: 1.76 },
    { x: 7.4, z: -6.2, s: 1.5, delay: 1.8 },
    { x: 9.2, z: -7.0, s: 1.7, delay: 1.84 },
    { x: 11.1, z: -6.3, s: 1.56, delay: 1.88 },
    { x: -8.2, z: -3.6, s: 1.38, delay: 1.92 },
    { x: -9.5, z: -1.8, s: 1.45, delay: 1.96 },
    { x: -7.6, z: 0.3, s: 1.28, delay: 2.0 },
    { x: -8.9, z: 2.4, s: 1.35, delay: 2.04 },
    { x: 8.3, z: -3.4, s: 1.4, delay: 1.95 },
    { x: 9.6, z: -1.6, s: 1.46, delay: 2.0 },
    { x: 7.7, z: 0.5, s: 1.3, delay: 2.05 },
    { x: 9.0, z: 2.5, s: 1.36, delay: 2.1 },
    { x: -6.7, z: 4.8, s: 1.18, delay: 2.14 },
    { x: -8.5, z: 5.9, s: 1.32, delay: 2.18 },
    { x: -4.9, z: 6.7, s: 0.96, delay: 2.22 },
    { x: 6.8, z: 4.9, s: 1.2, delay: 2.16 },
    { x: 8.6, z: 6.0, s: 1.3, delay: 2.2 },
  ];

  const r = rng(701);
  pineCoords.forEach((pc, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(pc.x, 0, pc.z);
    pivot.rotation.y = (r() - 0.5) * 0.55;
    group.add(pivot);

    const w = 1.68 * pc.s;
    const h = 3.55 * pc.s;
    const shadeChoices = [PALETTE.pineDark, PALETTE.pineMid, PALETTE.pineLight];
    const col = shadeChoices[idx % shadeChoices.length];

    const pine = crossCard(makeJaggedPineShape(w, h, 300 + idx), {
      paper,
      thickness: 0.068,
      edgeWidth: 0.045,
      seed: 300 + idx,
      angle: 76,
      paint: (P: {
        fill: (c: string) => void;
        parts: (fn: (g: CanvasRenderingContext2D, ink: (c: string, how?: string) => string) => void) => void;
        draw: (fn: (g: CanvasRenderingContext2D) => void) => void;
      }) => {
        P.fill(col);
        P.parts((g, ink) => {
          g.fillStyle = ink('#1a1410');
          g.fillRect(-w * 0.07, 0, w * 0.14, h * 0.18);
        });
        P.draw((g) => {
          g.strokeStyle = 'rgba(10, 12, 10, 0.48)';
          g.lineWidth = 0.028;
          for (let y = h * 0.18; y < h * 0.92; y += 0.22) {
            const halfW = w * 0.4 * (1 - y / h);
            g.beginPath();
            g.moveTo(-halfW, y);
            g.lineTo(-halfW * 0.2, y + 0.08);
            g.lineTo(halfW * 0.2, y + 0.12);
            g.lineTo(halfW, y - 0.04);
            g.stroke();
          }
        });
      },
    });
    pivot.add(pine);

    pines.push({
      pivot,
      openAt: pc.delay,
      size: 0.38 + pc.s * 0.1,
      jitter: (r() - 0.5) * 1.4,
      restAngle: (r() - 0.5) * 0.05,
      swayAmp: 0.72,
      x: pc.x,
      z: pc.z,
    });
  });

  // 3. Layered Translucent Parchment Fog/Haze Cutout Ribbons
  const fogSpecs = [
    { x: -1.8, z: 3.4, y: 0.48, w: 12.5, h: 1.45, speed: 0.18, amp: 1.2, op: 0.42, order: 3 },
    { x: 2.2, z: 5.5, y: 0.38, w: 14.0, h: 1.3, speed: -0.14, amp: 1.5, op: 0.36, order: 4 },
    { x: 0.0, z: -4.8, y: 0.82, w: 18.0, h: 2.1, speed: 0.11, amp: 1.0, op: 0.38, order: 5 },
  ];

  fogSpecs.forEach((fs, idx) => {
    const tex = new THREE.CanvasTexture(createFogRibbonTexture(900 + idx));
    tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(fs.w, fs.h);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: fs.op,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(fs.x, fs.y, fs.z);
    mesh.renderOrder = fs.order;
    group.add(mesh);
    disposables.push(tex, geo, mat);

    fogLayers.push({
      mesh,
      mat,
      baseX: fs.x,
      baseZ: fs.z,
      speed: fs.speed,
      amp: fs.amp,
      phase: idx * 1.9,
      baseOpacity: fs.op,
    });
  });

  return {
    group,
    ridges,
    pines,
    fogLayers,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
