import * as THREE from 'three';
import { makeCard, PaperTexSet } from '../papercraft/paperkit-3d.js';
import { shape as P2shape } from '../papercraft/paperkit-2d.js';
import { PALETTE } from './palette';

export interface MansionHandle {
  group: THREE.Group;
  centerPivot: THREE.Group;
  westPivot: THREE.Group;
  eastPivot: THREE.Group;
  rearPivot: THREE.Group;
  cutawayDoorGroup: THREE.Group;
  /** 4 separate window groups for sequential Beat 4 dimming */
  windowGroups: {
    eastUpper: THREE.Mesh[];
    westUpper: THREE.Mesh[];
    centerUpper: THREE.Mesh[];
    foyerDoor: THREE.Mesh[];
  };
  /** Warm interior point light spilling onto courtyard steps */
  porchLight: THREE.PointLight;
}

function drawMullionedWindow(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  arched = false
) {
  g.save();
  g.fillStyle = PALETTE.windowUnlit;
  g.beginPath();
  if (arched) {
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w / 2, y + h - w * 0.45);
    g.arc(x, y + h - w * 0.45, w / 2, Math.PI, 0, true);
    g.lineTo(x + w / 2, y);
  } else {
    g.rect(x - w / 2, y, w, h);
  }
  g.closePath();
  g.fill();

  // Dark ink frame & muntins
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 0.04;
  g.stroke();
  g.lineWidth = 0.024;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y + h);
  g.moveTo(x - w / 2, y + h * 0.38);
  g.lineTo(x + w / 2, y + h * 0.38);
  g.moveTo(x - w / 2, y + h * 0.68);
  g.lineTo(x + w / 2, y + h * 0.68);
  g.stroke();
  g.restore();
}

function drawAshlarStone(g: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number) {
  g.save();
  g.strokeStyle = 'rgba(36, 32, 28, 0.22)';
  g.lineWidth = 0.022;
  const rows = Math.max(4, Math.floor(h / 0.45));
  const rowH = h / rows;
  for (let r = 1; r < rows; r++) {
    const ry = y0 + r * rowH;
    g.beginPath();
    g.moveTo(x0, ry);
    g.lineTo(x0 + w, ry);
    g.stroke();
    const offset = r % 2 === 0 ? 0.35 : 0.7;
    for (let cx = x0 + offset; cx < x0 + w - 0.15; cx += 0.85) {
      g.beginPath();
      g.moveTo(cx, ry - rowH);
      g.lineTo(cx, ry);
      g.stroke();
    }
  }
  // Crosshatched base damp shading
  g.strokeStyle = 'rgba(36, 32, 28, 0.26)';
  g.lineWidth = 0.018;
  for (let sx = x0 + 0.1; sx < x0 + w; sx += 0.16) {
    g.beginPath();
    g.moveTo(sx, y0);
    g.lineTo(sx - 0.18, y0 + 0.38);
    g.stroke();
  }
  g.restore();
}

export function buildSpencerMansion(paper: PaperTexSet): MansionHandle {
  const group = new THREE.Group();

  // --- 1. CENTRAL FOYER & GABLED PORTICO ---
  const centerPivot = new THREE.Group();
  centerPivot.position.set(0, 0, 0.45);
  group.add(centerPivot);

  const gableOutline: number[][] = [
    [-2.15, 0],
    [2.15, 0],
    [2.15, 3.35],
    [0, 5.15],
    [-2.15, 3.35],
  ];
  const centerFacade = makeCard(gableOutline, {
    paper,
    thickness: 0.1,
    edgeWidth: 0.06,
    seed: 101,
    back: 'kraft',
    glowColor: PALETTE.windowGlow,
    glow: 0.25,
    paint: (P) => {
      P.fill(PALETTE.stoneLight);
      P.parts((g, ink) => {
        // Stone plinth & cornice molding
        g.fillStyle = ink(PALETTE.stoneMid);
        g.fillRect(-2.15, 0, 4.3, 0.45);
        g.fillRect(-2.15, 3.2, 4.3, 0.22);

        // Recessed central doorway arch
        g.fillStyle = ink(PALETTE.timber);
        g.beginPath();
        g.moveTo(-0.72, 0);
        g.lineTo(-0.72, 1.35);
        g.arc(0, 1.35, 0.72, Math.PI, 0, true);
        g.lineTo(0.72, 0);
        g.closePath();
        g.fill();

        // Stone quoins on corners
        g.fillStyle = ink(PALETTE.stoneMid);
        for (let q = 0; q < 6; q++) {
          const qy = 0.52 + q * 0.44;
          const qw = q % 2 === 0 ? 0.34 : 0.22;
          g.fillRect(-2.12, qy, qw, 0.32);
          g.fillRect(2.12 - qw, qy, qw, 0.32);
        }
      });
      P.draw((g) => {
        drawAshlarStone(g, -2.05, 0.45, 4.1, 2.75);
        // Rose / lancet gable window + upper flanking windows
        drawMullionedWindow(g, 0, 3.55, 0.72, 0.96, true);
        drawMullionedWindow(g, -1.35, 1.75, 0.62, 1.15, true);
        drawMullionedWindow(g, 1.35, 1.75, 0.62, 1.15, true);
        // Arched transom above main doorway
        g.fillStyle = PALETTE.windowUnlit;
        g.beginPath();
        g.arc(0, 1.35, 0.54, 0, Math.PI, false);
        g.fill();
        g.strokeStyle = PALETTE.ink;
        g.lineWidth = 0.035;
        g.stroke();
      });
      P.glow((gc) => {
        gc.beginPath();
        gc.arc(0, 3.92, 0.32, 0, Math.PI * 2);
        gc.fill();
        gc.fillRect(-0.3, 3.58, 0.6, 0.42);
        gc.fillRect(-1.62, 1.78, 0.54, 1.05);
        gc.fillRect(1.08, 1.78, 0.54, 1.05);
      });
    },
  });
  centerPivot.add(centerFacade);

  // Separate glowing door/transom overlay for independent Beat 4 dimming
  const foyerDoorGlowCard = makeCard(P2shape.rect(1.12, 1.35), {
    paper,
    thickness: 0.04,
    edgeWidth: 0.03,
    seed: 102,
    back: 'kraft',
    glowColor: PALETTE.windowGlow,
    glow: 0.25,
    paint: (P) => {
      P.fill(PALETTE.timber);
      P.draw((g) => {
        g.strokeStyle = PALETTE.ink;
        g.lineWidth = 0.03;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, 1.35);
        g.stroke();
        // Warm foyer sidelights
        g.fillStyle = PALETTE.windowUnlit;
        g.fillRect(-0.46, 0.24, 0.22, 0.72);
        g.fillRect(0.24, 0.24, 0.22, 0.72);
      });
      P.glow((gc) => {
        gc.fillRect(-0.44, 0.26, 0.18, 0.68);
        gc.fillRect(0.26, 0.26, 0.18, 0.68);
      });
    },
  });
  foyerDoorGlowCard.position.set(0, 0.02, 0.06);
  centerPivot.add(foyerDoorGlowCard);

  // Portico Pediment & Columns (forward 0.45 units so facade has real 3D relief)
  const porticoColumns = makeCard(P2shape.rect(2.45, 2.2), {
    paper,
    thickness: 0.07,
    edgeWidth: 0.04,
    seed: 103,
    back: 'kraft',
    holes: [
      [
        [-0.75, 0],
        [0.75, 0],
        [0.75, 1.82],
        [-0.75, 1.82],
      ],
    ],
    paint: (P) => {
      P.fill(PALETTE.stoneLight);
      P.draw((g) => {
        g.strokeStyle = PALETTE.inkSoft;
        g.lineWidth = 0.025;
        g.strokeRect(-1.18, 1.84, 2.36, 0.28);
        // Column flutes
        for (const cx of [-0.98, 0.98]) {
          g.beginPath();
          g.moveTo(cx - 0.06, 0.08);
          g.lineTo(cx - 0.06, 1.78);
          g.moveTo(cx + 0.06, 0.08);
          g.lineTo(cx + 0.06, 1.78);
          g.stroke();
        }
      });
    },
  });
  porticoColumns.position.set(0, 0, 0.42);
  centerPivot.add(porticoColumns);

  // Sloped Central Roof + Chimney
  const makeRoofSlope = (w: number, d: number, seed: number) =>
    makeCard(P2shape.rect(w, d), {
      paper,
      thickness: 0.07,
      edgeWidth: 0.045,
      seed,
      back: 'kraft',
      paint: (P) => {
        P.fill(PALETTE.roofSlate);
        P.draw((g) => {
          g.strokeStyle = 'rgba(22, 26, 32, 0.55)';
          g.lineWidth = 0.024;
          for (let y = 0.22; y < d; y += 0.26) {
            g.beginPath();
            g.moveTo(-w / 2, y);
            g.lineTo(w / 2, y);
            g.stroke();
          }
        });
      },
    });

  const centerRoof = makeRoofSlope(4.4, 3.6, 105);
  centerRoof.rotation.x = -Math.PI / 2 + 0.14;
  centerRoof.position.set(0, 3.9, -0.08);
  centerPivot.add(centerRoof);

  // Tall Stone Chimney Cutout
  const chimney = makeCard(P2shape.rect(0.75, 1.65), {
    paper,
    thickness: 0.1,
    edgeWidth: 0.04,
    seed: 106,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.stoneDark);
      P.draw((g) => {
        drawAshlarStone(g, -0.35, 0.1, 0.7, 1.45);
        g.fillStyle = PALETTE.roofSlateDark;
        g.fillRect(-0.42, 1.48, 0.84, 0.14);
      });
    },
  });
  chimney.position.set(1.25, 3.65, -1.2);
  centerPivot.add(chimney);

  // Cutaway Front Courtyard Low Terrace Wall (slides aside during Beat 2 Lab reveal)
  const cutawayDoorGroup = new THREE.Group();
  cutawayDoorGroup.position.set(0, 0, 0.92);
  group.add(cutawayDoorGroup);

  const terraceBalustrade = makeCard(P2shape.rect(3.8, 0.62), {
    paper,
    thickness: 0.08,
    edgeWidth: 0.045,
    seed: 107,
    back: 'kraft',
    holes: [
      [
        [-1.35, 0.14],
        [-0.85, 0.14],
        [-0.85, 0.44],
        [-1.35, 0.44],
      ],
      [
        [0.85, 0.14],
        [1.35, 0.14],
        [1.35, 0.44],
        [0.85, 0.44],
      ],
    ],
    paint: (P) => {
      P.fill(PALETTE.stoneMid);
      P.draw((g) => {
        g.strokeStyle = PALETTE.inkSoft;
        g.lineWidth = 0.025;
        g.strokeRect(-1.86, 0.46, 3.72, 0.12);
      });
    },
  });
  cutawayDoorGroup.add(terraceBalustrade);

  // --- 2. WEST WING (hinged at base along z = 0.15) ---
  const westPivot = new THREE.Group();
  westPivot.position.set(-3.95, 0, 0.15);
  group.add(westPivot);

  const buildWingWall = (seed: number) =>
    makeCard(P2shape.rect(3.7, 3.15), {
      paper,
      thickness: 0.09,
      edgeWidth: 0.055,
      seed,
      back: 'kraft',
      glowColor: PALETTE.windowGlow,
      glow: 0.25,
      paint: (P) => {
        P.fill(PALETTE.stoneLight);
        P.parts((g, ink) => {
          g.fillStyle = ink(PALETTE.stoneMid);
          g.fillRect(-1.85, 0, 3.7, 0.4);
          g.fillRect(-1.85, 2.95, 3.7, 0.2);
          g.fillRect(-1.85, 1.52, 3.7, 0.12);
        });
        P.draw((g) => {
          drawAshlarStone(g, -1.8, 0.4, 3.6, 2.55);
          // 4 tall gothic mansion windows (2 upper, 2 lower)
          drawMullionedWindow(g, -1.02, 1.84, 0.58, 0.92, true);
          drawMullionedWindow(g, 0.42, 1.84, 0.58, 0.92, true);
          drawMullionedWindow(g, -1.02, 0.55, 0.58, 0.85, false);
          drawMullionedWindow(g, 0.42, 0.55, 0.58, 0.85, false);
        });
        P.glow((gc) => {
          gc.fillRect(-1.28, 1.88, 0.52, 0.82);
          gc.fillRect(0.16, 1.88, 0.52, 0.82);
          gc.fillRect(-1.28, 0.58, 0.52, 0.78);
          gc.fillRect(0.16, 0.58, 0.52, 0.78);
        });
      },
    });

  const westWall = buildWingWall(111);
  westPivot.add(westWall);

  const westSideWall = makeCard(P2shape.rect(3.75, 3.15), {
    paper,
    thickness: 0.08,
    edgeWidth: 0.05,
    seed: 112,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.stoneMid);
      P.draw((g) => {
        drawAshlarStone(g, -1.82, 0.2, 3.64, 2.8);
        drawMullionedWindow(g, 0, 1.75, 0.65, 0.95, true);
      });
    },
  });
  westSideWall.rotation.y = -Math.PI / 2;
  westSideWall.position.set(-1.82, 0, -1.88);
  westPivot.add(westSideWall);

  const westRoof = makeRoofSlope(3.95, 3.9, 113);
  westRoof.rotation.x = -Math.PI / 2 + 0.34;
  westRoof.position.set(-0.05, 2.95, -0.05);
  westPivot.add(westRoof);

  // --- 3. EAST WING (hinged at base along z = 0.15) ---
  const eastPivot = new THREE.Group();
  eastPivot.position.set(3.95, 0, 0.15);
  group.add(eastPivot);

  const eastWall = buildWingWall(121);
  eastPivot.add(eastWall);

  const eastSideWall = makeCard(P2shape.rect(3.75, 3.15), {
    paper,
    thickness: 0.08,
    edgeWidth: 0.05,
    seed: 122,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.stoneMid);
      P.draw((g) => {
        drawAshlarStone(g, -1.82, 0.2, 3.64, 2.8);
        drawMullionedWindow(g, 0, 1.75, 0.65, 0.95, true);
      });
    },
  });
  eastSideWall.rotation.y = Math.PI / 2;
  eastSideWall.position.set(1.82, 0, -1.88);
  eastPivot.add(eastSideWall);

  const eastRoof = makeRoofSlope(3.95, 3.9, 123);
  eastRoof.rotation.x = -Math.PI / 2 + 0.34;
  eastRoof.position.set(0.05, 2.95, -0.05);
  eastPivot.add(eastRoof);

  // East Conservatory Turret Spire
  const turret = makeCard(
    [
      [-0.65, 0],
      [0.65, 0],
      [0.65, 3.45],
      [0, 4.65],
      [-0.65, 3.45],
    ],
    {
      paper,
      thickness: 0.08,
      edgeWidth: 0.045,
      seed: 125,
      back: 'kraft',
      paint: (P) => {
        P.fill(PALETTE.stoneMid);
        P.parts((g, ink) => {
          g.fillStyle = ink(PALETTE.roofSlateDark);
          g.beginPath();
          g.moveTo(-0.7, 3.4);
          g.lineTo(0.7, 3.4);
          g.lineTo(0, 4.65);
          g.closePath();
          g.fill();
        });
        P.draw((g) => {
          drawAshlarStone(g, -0.6, 0.2, 1.2, 3.1);
          drawMullionedWindow(g, 0, 2.15, 0.42, 0.78, true);
        });
      },
    }
  );
  turret.position.set(1.38, 0, 0.22);
  eastPivot.add(turret);

  // --- 4. REAR CLOISTER / BACK WALL (frames mansion depth from higher Beat 4 camera) ---
  const rearPivot = new THREE.Group();
  rearPivot.position.set(0, 0, -3.7);
  group.add(rearPivot);

  const rearWall = makeCard(P2shape.rect(11.4, 3.35), {
    paper,
    thickness: 0.09,
    edgeWidth: 0.05,
    seed: 131,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.stoneDark);
      P.draw((g) => {
        drawAshlarStone(g, -5.6, 0.1, 11.2, 3.1);
      });
    },
  });
  rearPivot.add(rearWall);

  // Porch warm lamp pool light (ignites gently in Beat 3 dusk/night, dims in Beat 4)
  const porchLight = new THREE.PointLight('#ffbb66', 0, 9.5, 1.8);
  porchLight.position.set(0, 1.65, 1.35);
  group.add(porchLight);

  return {
    group,
    centerPivot,
    westPivot,
    eastPivot,
    rearPivot,
    cutawayDoorGroup,
    windowGroups: {
      eastUpper: [eastWall],
      westUpper: [westWall],
      centerUpper: [centerFacade],
      foyerDoor: [foyerDoorGlowCard],
    },
    porchLight,
  };
}
