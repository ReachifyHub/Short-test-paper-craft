import * as THREE from 'three';
import { crossCard, makeCard, PaperTexSet } from '../papercraft/paperkit-3d.js';
import { PAPER_SERIF, rng, shape as P2shape } from '../papercraft/paperkit-2d.js';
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

export interface ForestAndMountainsHandle {
  group: THREE.Group;
  ridges: HingedProp[];
  pines: HingedProp[];
  passagesTagPivot: THREE.Group;
}

function makePineShape(w: number, h: number): number[][] {
  return [
    [-w * 0.12, 0],
    [w * 0.12, 0],
    [w * 0.1, h * 0.16],
    [w * 0.5, h * 0.18],
    [w * 0.22, h * 0.44],
    [w * 0.4, h * 0.46],
    [w * 0.16, h * 0.72],
    [w * 0.28, h * 0.73],
    [0, h],
    [-w * 0.28, h * 0.73],
    [-w * 0.16, h * 0.72],
    [-w * 0.4, h * 0.46],
    [-w * 0.22, h * 0.44],
    [-w * 0.5, h * 0.18],
    [-w * 0.1, h * 0.16],
  ];
}

export function buildForestAndMountains(paper: PaperTexSet): ForestAndMountainsHandle {
  const group = new THREE.Group();
  const ridges: HingedProp[] = [];
  const pines: HingedProp[] = [];

  // 1. Arclay Mountain Range Backdrop Cutouts (3 layered cardstock ridges)
  const ridgeSpecs = [
    {
      z: -12.6,
      x: 0,
      w: 32,
      h: 7.4,
      color: PALETTE.ridgeFar,
      openAt: 1.95,
      seed: 201,
      peaks: [
        [-16, 0],
        [16, 0],
        [15.2, 3.6],
        [11.4, 6.2],
        [7.2, 4.1],
        [2.6, 7.4],
        [-2.2, 4.9],
        [-6.8, 7.0],
        [-11.8, 4.5],
        [-15.4, 3.2],
      ],
    },
    {
      z: -9.6,
      x: -5.4,
      w: 18,
      h: 5.4,
      color: PALETTE.ridgeMid,
      openAt: 2.12,
      seed: 202,
      peaks: [
        [-9, 0],
        [9, 0],
        [8.5, 2.5],
        [4.5, 5.1],
        [0.4, 3.4],
        [-3.8, 5.4],
        [-8.2, 2.9],
      ],
    },
    {
      z: -9.2,
      x: 5.8,
      w: 17.5,
      h: 5.1,
      color: PALETTE.ridgeMid,
      openAt: 2.24,
      seed: 203,
      peaks: [
        [-8.75, 0],
        [8.75, 0],
        [8.2, 2.4],
        [3.6, 5.1],
        [-0.8, 3.2],
        [-5.2, 4.7],
        [-8.3, 2.6],
      ],
    },
  ];

  ridgeSpecs.forEach((spec, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(spec.x, 0, spec.z);
    group.add(pivot);

    const card = makeCard(spec.peaks, {
      paper,
      thickness: 0.1,
      edgeWidth: 0.06,
      seed: spec.seed,
      back: 'kraft',
      contact: { amount: 0.18, height: 0.7 },
      paint: (P) => {
        P.fill(spec.color);
        P.draw((g) => {
          // Hand-inked mountain ridge crosshatching & crag lines
          g.strokeStyle = 'rgba(24, 22, 20, 0.38)';
          g.lineWidth = 0.04;
          for (let i = 2; i < spec.peaks.length - 1; i++) {
            const [px, py] = spec.peaks[i];
            if (py > 3.8) {
              g.beginPath();
              g.moveTo(px, py);
              g.lineTo(px + 0.85, py - 1.9);
              g.lineTo(px + 0.35, 0.1);
              g.stroke();
            }
          }
          // Hatch strokes on shadow slopes
          g.lineWidth = 0.024;
          for (let sx = -spec.w * 0.42; sx < spec.w * 0.42; sx += 0.45) {
            g.beginPath();
            g.moveTo(sx, 0.15);
            g.lineTo(sx + 0.55, 1.45);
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

  // 2. Staggered Muted Forest Pine Cutouts around the mansion perimeter
  const pineCoords: Array<{ x: number; z: number; s: number; delay: number }> = [
    { x: -9.8, z: -5.8, s: 1.15, delay: 2.35 },
    { x: -8.1, z: -6.7, s: 1.28, delay: 2.42 },
    { x: -6.2, z: -6.2, s: 1.05, delay: 2.49 },
    { x: 6.4, z: -6.3, s: 1.08, delay: 2.52 },
    { x: 8.2, z: -6.8, s: 1.26, delay: 2.58 },
    { x: 9.9, z: -5.6, s: 1.12, delay: 2.64 },
    { x: -8.9, z: -2.4, s: 1.0, delay: 2.68 },
    { x: -9.7, z: 0.6, s: 0.92, delay: 2.74 },
    { x: -7.9, z: 3.4, s: 0.88, delay: 2.8 },
    { x: 8.8, z: -2.2, s: 1.04, delay: 2.72 },
    { x: 9.6, z: 0.8, s: 0.95, delay: 2.78 },
    { x: 7.9, z: 3.5, s: 0.9, delay: 2.84 },
    { x: -11.4, z: -3.6, s: 1.22, delay: 2.88 },
    { x: 11.4, z: -3.4, s: 1.2, delay: 2.92 },
  ];

  const r = rng(701);
  pineCoords.forEach((pc, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(pc.x, 0, pc.z);
    pivot.rotation.y = (r() - 0.5) * 0.45;
    group.add(pivot);

    const w = 1.65 * pc.s;
    const h = 3.15 * pc.s;
    const shadeChoices = [PALETTE.pineDark, PALETTE.pineMid, PALETTE.pineLight];
    const col = shadeChoices[idx % shadeChoices.length];

    const pine = crossCard(makePineShape(w, h), {
      paper,
      thickness: 0.065,
      edgeWidth: 0.045,
      seed: 300 + idx,
      angle: 78,
      paint: (P: {
        fill: (c: string) => void;
        parts: (fn: (g: CanvasRenderingContext2D, ink: (c: string, how?: string) => string) => void) => void;
        draw: (fn: (g: CanvasRenderingContext2D) => void) => void;
      }) => {
        P.fill(col);
        P.parts((g, ink) => {
          g.fillStyle = ink(PALETTE.timber);
          g.fillRect(-w * 0.08, 0, w * 0.16, h * 0.19);
        });
        P.draw((g) => {
          // Crosshatched pine needle ink marks
          g.strokeStyle = 'rgba(20, 24, 18, 0.36)';
          g.lineWidth = 0.025;
          for (let y = h * 0.22; y < h * 0.9; y += 0.24) {
            const halfW = w * 0.38 * (1 - y / h);
            g.beginPath();
            g.moveTo(-halfW, y);
            g.lineTo(0, y + 0.12);
            g.lineTo(halfW, y);
            g.stroke();
          }
        });
      },
    });
    pivot.add(pine);

    pines.push({
      pivot,
      openAt: pc.delay,
      size: 0.36 + pc.s * 0.12,
      jitter: (r() - 0.5) * 1.4,
      restAngle: (r() - 0.5) * 0.05,
      swayAmp: 0.85,
      x: pc.x,
      z: pc.z,
    });
  });

  // 3. Stamped Blueprint Note Card: "HIDDEN PASSAGES" (Beat 1 tunnel callout)
  const passagesTagPivot = new THREE.Group();
  passagesTagPivot.position.set(-7.1, 0.02, 1.55);
  passagesTagPivot.rotation.y = 0.28;
  const passagesTag = makeCard(P2shape.rect(2.45, 0.98), {
    paper,
    thickness: 0.055,
    edgeWidth: 0.036,
    seed: 399,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.parchment);
      P.draw((g) => {
        g.strokeStyle = 'rgba(36, 32, 28, 0.6)';
        g.lineWidth = 0.026;
        g.strokeRect(-1.12, 0.08, 2.24, 0.82);

        g.save();
        g.fillStyle = PALETTE.crimson;
        g.font = `700 0.21px ${PAPER_SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.translate(0, 0.62);
        g.scale(1, -1);
        g.fillText('HIDDEN PASSAGES', 0, 0);
        g.restore();

        g.save();
        g.fillStyle = PALETTE.inkSoft;
        g.font = `italic 600 0.14px ${PAPER_SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.translate(0, 0.3);
        g.scale(1, -1);
        g.fillText('Sub-Floor Tunnel Grid', 0, 0);
        g.restore();
      });
    },
  });
  passagesTagPivot.add(passagesTag);
  group.add(passagesTagPivot);

  return {
    group,
    ridges,
    pines,
    passagesTagPivot,
  };
}
