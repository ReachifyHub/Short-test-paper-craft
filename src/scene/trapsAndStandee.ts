import * as THREE from 'three';
import { makeCard, PaperTexSet } from '../papercraft/paperkit-3d.js';
import { PAPER_SERIF, shape as P2shape } from '../papercraft/paperkit-2d.js';
import { PALETTE } from './palette';

export interface SealStrip {
  pivot: THREE.Group;
  openAt: number;
  restAngle: number;
}

export interface TrapsAndStandeeHandle {
  group: THREE.Group;
  trevorGroup: THREE.Group;
  trevorFoldPivot: THREE.Group;
  mazeWalls: SealStrip[];
  exitSeals: SealStrip[];
}

export function buildTrapsAndStandee(paper: PaperTexSet): TrapsAndStandeeHandle {
  const group = new THREE.Group();

  // --- 1. GEORGE TREVOR SILHOUETTE STANDEE (Scaled ~35% smaller vs 2.15 doorway) ---
  const trevorGroup = new THREE.Group();
  trevorGroup.position.set(0, 0.02, 4.15);
  group.add(trevorGroup);

  const trevorFoldPivot = new THREE.Group();
  trevorGroup.add(trevorFoldPivot);

  const baseTab = makeCard(
    [
      [-0.28, -0.15],
      [0.28, -0.15],
      [0.32, 0],
      [0.28, 0.15],
      [-0.28, 0.15],
      [-0.32, 0],
    ],
    {
      paper,
      thickness: 0.032,
      edgeWidth: 0.02,
      seed: 401,
      back: false,
      contact: null,
      paint: (P) => {
        P.fill(PALETTE.parchmentShadow);
        P.draw((g) => {
          g.strokeStyle = PALETTE.inkSoft;
          g.lineWidth = 0.02;
          g.strokeRect(-0.22, -0.09, 0.44, 0.18);
        });
      },
    }
  );
  baseTab.rotation.x = -Math.PI / 2;
  baseTab.position.y = 0.014;
  trevorFoldPivot.add(baseTab);

  const trevorOutline: number[][] = [
    [-0.16, 0],
    [0.16, 0],
    [0.19, 0.3],
    [0.21, 0.7],
    [0.13, 0.81],
    [0.1, 0.89],
    [0.18, 0.92],
    [0.17, 0.96],
    [0.1, 0.97],
    [0.07, 1.05],
    [-0.07, 1.05],
    [-0.1, 0.97],
    [-0.17, 0.96],
    [-0.18, 0.92],
    [-0.1, 0.89],
    [-0.13, 0.81],
    [-0.22, 0.69],
    [-0.19, 0.3],
  ];

  const trevorFigure = makeCard(trevorOutline, {
    paper,
    thickness: 0.055,
    edgeWidth: 0.038,
    seed: 402,
    back: 'mirror',
    contact: { amount: 0.22, height: 0.18 },
    paint: (P) => {
      P.fill(PALETTE.trevorCoat);
      P.parts((g, ink) => {
        g.fillStyle = ink(PALETTE.trevorHat);
        g.fillRect(-0.17, 0.91, 0.34, 0.055);
        g.fillRect(-0.085, 0.96, 0.17, 0.09);

        g.fillStyle = ink('#ede1c8');
        g.fillRect(-0.07, 0.8, 0.14, 0.11);

        g.fillStyle = ink('#d4c3a4');
        g.fillRect(-0.05, 0.62, 0.1, 0.16);
        g.fillStyle = ink('#efe4cc');
        g.save();
        g.translate(0.14, 0.6);
        g.rotate(-0.35);
        g.fillRect(-0.04, -0.17, 0.08, 0.34);
        g.restore();
      });
      P.draw((g) => {
        g.strokeStyle = 'rgba(18, 15, 13, 0.78)';
        g.lineWidth = 0.018;
        g.beginPath();
        g.moveTo(-0.17, 0.56);
        g.lineTo(0.17, 0.56);
        g.moveTo(0, 0.08);
        g.lineTo(0, 0.78);
        g.stroke();
      });
    },
  });
  trevorFoldPivot.add(trevorFigure);

  // --- 2. TALL, THICK, GAP-FREE INTERLOCKING STONE TOMB WALLS ---
  const mazeWalls: SealStrip[] = [];

  const makeInterlockingWall = (
    w: number,
    h: number,
    x: number,
    z: number,
    yaw: number,
    openAt: number,
    seed: number,
    hasBlockedArch = false
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.01, z);
    pivot.rotation.y = yaw;
    group.add(pivot);

    const wall = makeCard(P2shape.rect(w, h), {
      paper,
      thickness: 0.16,
      edgeWidth: 0.055,
      seed,
      back: (P: {
        fill: (c: string) => void;
        draw: (fn: (g: CanvasRenderingContext2D) => void) => void;
      }) => {
        P.fill(PALETTE.stoneInner);
        P.draw((g) => {
          g.strokeStyle = 'rgba(16, 14, 12, 0.55)';
          g.lineWidth = 0.028;
          for (let y = 0.4; y < h; y += 0.42) {
            g.beginPath();
            g.moveTo(-w / 2, y);
            g.lineTo(w / 2, y);
            g.stroke();
          }
          for (let sx = -w / 2 + 0.45; sx < w / 2; sx += 0.85) {
            g.beginPath();
            g.moveTo(sx, 0);
            g.lineTo(sx, h);
            g.stroke();
          }
          g.fillStyle = '#2d2822';
          g.fillRect(-w / 2, h - 0.18, w, 0.18);
          g.strokeStyle = 'rgba(12, 10, 8, 0.5)';
          g.lineWidth = 0.02;
          for (let hx = -w / 2; hx < w / 2; hx += 0.18) {
            g.beginPath();
            g.moveTo(hx, 0);
            g.lineTo(hx - 0.2, 0.45);
            g.stroke();
          }
        });
      },
      contact: { amount: 0.24, height: 0.48 },
      paint: (P) => {
        P.fill(PALETTE.stoneMid);
        P.parts((g, ink) => {
          g.fillStyle = ink(PALETTE.stoneDark);
          g.fillRect(-w / 2, 0, 0.28, h);
          g.fillRect(w / 2 - 0.28, 0, 0.28, h);
          g.fillRect(-w / 2, h - 0.2, w, 0.2);

          if (hasBlockedArch) {
            g.fillStyle = ink('#302822');
            g.fillRect(-0.74, 0.04, 1.48, 1.48);
          }
        });
        P.draw((g) => {
          g.strokeStyle = 'rgba(26, 22, 18, 0.46)';
          g.lineWidth = 0.026;
          for (let y = 0.42; y < h - 0.2; y += 0.44) {
            g.beginPath();
            g.moveTo(-w / 2, y);
            g.lineTo(w / 2, y);
            g.stroke();
          }
          for (let sx = -w / 2 + 0.55; sx < w / 2 - 0.2; sx += 0.92) {
            g.beginPath();
            g.moveTo(sx, 0);
            g.lineTo(sx, h - 0.2);
            g.stroke();
          }
          if (hasBlockedArch) {
            g.strokeStyle = 'rgba(18, 14, 12, 0.85)';
            g.lineWidth = 0.04;
            g.strokeRect(-0.74, 0.04, 1.48, 1.48);
            for (let bx = -0.5; bx <= 0.5; bx += 0.25) {
              g.beginPath();
              g.moveTo(bx, 0.04);
              g.lineTo(bx, 1.52);
              g.stroke();
            }
          }
        });
      },
    });
    pivot.add(wall);
    mazeWalls.push({ pivot, openAt, restAngle: 0 });
  };

  makeInterlockingWall(3.86, 2.38, -2.45, 2.7, Math.PI / 2, 25.35, 422, true);
  makeInterlockingWall(3.86, 2.38, 2.45, 2.7, -Math.PI / 2, 25.75, 423, true);
  makeInterlockingWall(5.08, 2.38, 0, 4.55, 0, 26.15, 421, true);
  makeInterlockingWall(5.08, 2.42, 0, 0.85, 0, 26.65, 424, true);

  // --- 3. HEAVY TIMBER/IRON CROSSBARS & WAX SEALS ---
  const exitSeals: SealStrip[] = [];

  const makeSealBarrier = (
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    openAt: number,
    seed: number,
    label: string
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.rotation.y = yaw;
    group.add(pivot);

    const card = makeCard(P2shape.rect(w, h), {
      paper,
      thickness: 0.085,
      edgeWidth: 0.04,
      seed,
      back: 'mirror',
      contact: null,
      paint: (P) => {
        P.fill(PALETTE.timber);
        P.parts((g, ink) => {
          g.fillStyle = ink('#26282c');
          g.fillRect(-w * 0.49, 0, w * 0.12, h);
          g.fillRect(w * 0.37, 0, w * 0.12, h);
          g.fillStyle = ink(PALETTE.crimson);
          g.fillRect(-w * 0.37, h * 0.24, w * 0.74, h * 0.52);

          g.fillStyle = ink(PALETTE.crimsonDark);
          g.beginPath();
          g.arc(0, h * 0.5, h * 0.42, 0, Math.PI * 2);
          g.fill();
        });
        P.draw((g) => {
          g.strokeStyle = 'rgba(232, 214, 184, 0.72)';
          g.lineWidth = 0.024;
          g.beginPath();
          g.arc(0, h * 0.5, h * 0.35, 0, Math.PI * 2);
          g.stroke();

          g.save();
          g.fillStyle = PALETTE.parchment;
          g.font = `700 ${Math.min(0.2, h * 0.32)}px ${PAPER_SERIF}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.translate(0, h * 0.5);
          g.scale(1, -1);
          g.fillText(label, 0, 0);
          g.restore();
        });
      },
    });
    pivot.add(card);
    exitSeals.push({ pivot, openAt, restAngle: 0 });
  };

  makeSealBarrier(2.05, 0.58, 0, 0.74, 1.04, 0, 27.35, 442, 'SEALED');
  makeSealBarrier(1.85, 0.52, 0, 0.62, 4.68, 0, 26.5, 441, 'SEALED');
  makeSealBarrier(1.82, 0.52, -2.58, 0.62, 2.7, Math.PI / 2, 26.0, 443, 'SEALED');
  makeSealBarrier(1.82, 0.52, 2.58, 0.62, 2.7, -Math.PI / 2, 26.25, 444, 'SEALED');

  return {
    group,
    trevorGroup,
    trevorFoldPivot,
    mazeWalls,
    exitSeals,
  };
}
