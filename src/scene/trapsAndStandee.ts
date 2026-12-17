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
  trevorCardPivot: THREE.Group;
  mazeWalls: SealStrip[];
  exitSeals: SealStrip[];
}

export function buildTrapsAndStandee(paper: PaperTexSet): TrapsAndStandeeHandle {
  const group = new THREE.Group();

  // --- 1. GEORGE TREVOR SILHOUETTE STANDEE (Double-sided cardstock figure + base tab) ---
  const trevorGroup = new THREE.Group();
  trevorGroup.position.set(0, 0.02, 5.75);
  group.add(trevorGroup);

  const trevorFoldPivot = new THREE.Group();
  trevorGroup.add(trevorFoldPivot);

  // Small oval folded paper tab base under his feet
  const baseTab = makeCard(
    [
      [-0.42, -0.22],
      [0.42, -0.22],
      [0.48, 0],
      [0.42, 0.22],
      [-0.42, 0.22],
      [-0.48, 0],
    ],
    {
      paper,
      thickness: 0.04,
      edgeWidth: 0.025,
      seed: 401,
      back: false,
      contact: null,
      paint: (P) => {
        P.fill(PALETTE.parchmentShadow);
        P.draw((g) => {
          g.strokeStyle = PALETTE.inkSoft;
          g.lineWidth = 0.025;
          g.strokeRect(-0.34, -0.14, 0.68, 0.28);
        });
      },
    }
  );
  baseTab.rotation.x = -Math.PI / 2;
  baseTab.position.y = 0.015;
  trevorFoldPivot.add(baseTab);

  // George Trevor figure silhouette (architect in trenchcoat, fedora hat, rolled blueprint under arm)
  const trevorOutline: number[][] = [
    [-0.24, 0],
    [0.24, 0],
    [0.29, 0.45],
    [0.32, 1.08],
    [0.19, 1.24],
    [0.16, 1.38],
    [0.28, 1.42],
    [0.27, 1.48],
    [0.15, 1.49],
    [0.11, 1.62],
    [-0.11, 1.62],
    [-0.15, 1.49],
    [-0.27, 1.48],
    [-0.28, 1.42],
    [-0.16, 1.38],
    [-0.19, 1.24],
    [-0.34, 1.06],
    [-0.29, 0.45],
  ];

  const trevorFigure = makeCard(trevorOutline, {
    paper,
    thickness: 0.075,
    edgeWidth: 0.055,
    seed: 402,
    back: 'mirror',
    contact: { amount: 0.2, height: 0.25 },
    paint: (P) => {
      P.fill('#363331');
      P.parts((g, ink) => {
        // Hat & high trenchcoat collar
        g.fillStyle = ink('#1e1c1a');
        g.fillRect(-0.27, 1.41, 0.54, 0.08);
        g.fillRect(-0.13, 1.48, 0.26, 0.14);

        // Pale face silhouette
        g.fillStyle = ink('#f0e5ce');
        g.fillRect(-0.11, 1.24, 0.22, 0.17);

        // Coat lapel highlight & rolled blueprint scroll under arm
        g.fillStyle = ink('#d6c6a7');
        g.fillRect(-0.08, 0.96, 0.16, 0.24);
        g.fillStyle = ink('#efe4cc');
        g.save();
        g.translate(0.22, 0.92);
        g.rotate(-0.35);
        g.fillRect(-0.06, -0.26, 0.12, 0.52);
        g.restore();
      });
      P.draw((g) => {
        // Hand-inked coat folds, belt & crosshatching
        g.strokeStyle = 'rgba(22, 18, 16, 0.72)';
        g.lineWidth = 0.024;
        g.beginPath();
        g.moveTo(-0.26, 0.88);
        g.lineTo(0.26, 0.88);
        g.moveTo(0, 0.12);
        g.lineTo(0, 1.2);
        g.stroke();
      });
    },
  });
  trevorFoldPivot.add(trevorFigure);

  // Stamped "GEORGE TREVOR" paper standee nameplate beside him
  const trevorCardPivot = new THREE.Group();
  trevorCardPivot.position.set(-1.35, 0.02, 5.45);
  trevorCardPivot.rotation.y = 0.25;
  const trevorLabelCard = makeCard(P2shape.rect(2.15, 0.85), {
    paper,
    thickness: 0.05,
    edgeWidth: 0.035,
    seed: 405,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.parchment);
      P.draw((g) => {
        g.strokeStyle = 'rgba(36, 32, 28, 0.55)';
        g.lineWidth = 0.024;
        g.strokeRect(-0.98, 0.08, 1.96, 0.69);

        g.save();
        g.fillStyle = PALETTE.ink;
        g.font = `700 0.2px ${PAPER_SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.translate(0, 0.53);
        g.scale(1, -1);
        g.fillText('GEORGE TREVOR', 0, 0);
        g.restore();

        g.save();
        g.fillStyle = PALETTE.inkSoft;
        g.font = `italic 600 0.14px ${PAPER_SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.translate(0, 0.24);
        g.scale(1, -1);
        g.fillText('Invited Back to the Estate', 0, 0);
        g.restore();
      });
    },
  });
  trevorCardPivot.add(trevorLabelCard);
  group.add(trevorCardPivot);

  // --- 2. FOLDING PAPER MAZE WALLS BOXING TREVOR IN (Beat 3 -> Beat 4) ---
  const mazeWalls: SealStrip[] = [];

  const makeMazeWall = (
    w: number,
    h: number,
    x: number,
    z: number,
    yaw: number,
    openAt: number,
    seed: number,
    hasGate = false
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.01, z);
    pivot.rotation.y = yaw;
    group.add(pivot);

    const holes = hasGate
      ? [
          [
            [-0.78, 0.05],
            [0.78, 0.05],
            [0.78, 1.48],
            [-0.78, 1.48],
          ],
        ]
      : null;

    const wall = makeCard(P2shape.rect(w, h), {
      paper,
      thickness: 0.085,
      edgeWidth: 0.05,
      seed,
      back: 'mirror',
      holes,
      contact: { amount: 0.18, height: 0.35 },
      paint: (P) => {
        P.fill(PALETTE.stoneMid);
        P.draw((g) => {
          g.strokeStyle = 'rgba(36, 30, 26, 0.45)';
          g.lineWidth = 0.024;
          for (let y = 0.38; y < h; y += 0.42) {
            g.beginPath();
            g.moveTo(-w / 2, y);
            g.lineTo(w / 2, y);
            g.stroke();
          }
          for (let sx = -w / 2 + 0.5; sx < w / 2; sx += 0.9) {
            g.beginPath();
            g.moveTo(sx, 0);
            g.lineTo(sx, h);
            g.stroke();
          }
          // Stone coping cap
          g.fillStyle = PALETTE.stoneDark;
          g.fillRect(-w / 2, h - 0.16, w, 0.16);
        });
      },
    });
    pivot.add(wall);
    mazeWalls.push({ pivot, openAt, restAngle: 0 });
  };

  // Perimeter maze & courtyard enclosure walls boxing Trevor at (0, 2.55)
  makeMazeWall(5.8, 2.05, 0, 5.25, 0, 26.85, 421, true); // Front gate wall with central doorway
  makeMazeWall(4.3, 2.1, -3.95, 3.1, Math.PI / 2, 27.05, 422, true); // West enclosure wall with exit doorway
  makeMazeWall(4.3, 2.1, 3.95, 3.1, -Math.PI / 2, 27.15, 423, true); // East enclosure wall with exit doorway
  makeMazeWall(2.75, 1.95, -2.0, 2.25, 0.44, 27.3, 424, false); // Inner West maze baffle
  makeMazeWall(2.75, 1.95, 2.0, 2.25, -0.44, 27.4, 425, false); // Inner East maze baffle
  makeMazeWall(3.6, 1.85, -3.95, -1.6, Math.PI / 2, 27.5, 426, false); // West wing seal baffle
  makeMazeWall(3.6, 1.85, 3.95, -1.6, -Math.PI / 2, 27.6, 427, false); // East wing seal baffle

  // --- 3. CRIMSON WAX-SEAL & CROSSBAR STRIPS SNAPPING SHUT OVER EVERY EXIT ---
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
      thickness: 0.065,
      edgeWidth: 0.04,
      seed,
      back: 'mirror',
      contact: null,
      paint: (P) => {
        P.fill(PALETTE.timber);
        P.parts((g, ink) => {
          // Crossed crimson wax-sealed barricade strip
          g.fillStyle = ink(PALETTE.crimson);
          g.fillRect(-w * 0.48, h * 0.25, w * 0.96, h * 0.5);

          // Embossed circular wax seal center disc
          g.fillStyle = ink(PALETTE.crimsonDark);
          g.beginPath();
          g.arc(0, h * 0.5, h * 0.38, 0, Math.PI * 2);
          g.fill();
        });
        P.draw((g) => {
          g.strokeStyle = 'rgba(240, 224, 196, 0.78)';
          g.lineWidth = 0.025;
          g.beginPath();
          g.arc(0, h * 0.5, h * 0.32, 0, Math.PI * 2);
          g.stroke();

          g.save();
          g.fillStyle = PALETTE.parchment;
          g.font = `700 ${Math.min(0.22, h * 0.32)}px ${PAPER_SERIF}`;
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

  // Seal #1: Across Front Courtyard Gate
  makeSealBarrier(1.85, 0.62, 0, 0.52, 5.36, 0, 27.65, 441, 'SEALED');
  // Seal #2: Across Mansion Main Foyer Door
  makeSealBarrier(1.75, 0.62, 0, 0.58, 0.98, 0, 27.95, 442, 'EXIT SEALED');
  // Seal #3: West Corridor Exit
  makeSealBarrier(1.8, 0.58, -3.75, 0.62, 3.1, Math.PI / 2, 28.25, 443, 'SEALED');
  // Seal #4: East Corridor Exit
  makeSealBarrier(1.8, 0.58, 3.75, 0.62, 3.1, -Math.PI / 2, 28.5, 444, 'SEALED');

  return {
    group,
    trevorGroup,
    trevorFoldPivot,
    trevorCardPivot,
    mazeWalls,
    exitSeals,
  };
}
