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
  tunnelSeamMeshes: THREE.Mesh[];
  windowGroups: {
    eastUpper: THREE.Mesh[];
    westUpper: THREE.Mesh[];
    centerUpper: THREE.Mesh[];
    foyerDoor: THREE.Mesh[];
  };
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

  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 0.042;
  g.stroke();
  g.lineWidth = 0.024;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y + h);
  g.moveTo(x - w / 2, y + h * 0.36);
  g.lineTo(x + w / 2, y + h * 0.36);
  g.moveTo(x - w / 2, y + h * 0.68);
  g.lineTo(x + w / 2, y + h * 0.68);
  g.stroke();
  g.restore();
}

function drawAshlarStone(g: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number) {
  g.save();
  g.strokeStyle = 'rgba(32, 28, 24, 0.25)';
  g.lineWidth = 0.024;
  const rows = Math.max(5, Math.floor(h / 0.46));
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
  g.strokeStyle = 'rgba(28, 24, 20, 0.32)';
  g.lineWidth = 0.02;
  for (let sx = x0 + 0.1; sx < x0 + w; sx += 0.16) {
    g.beginPath();
    g.moveTo(sx, y0);
    g.lineTo(sx - 0.22, y0 + 0.48);
    g.stroke();
  }
  g.restore();
}

export function buildSpencerMansion(paper: PaperTexSet): MansionHandle {
  const group = new THREE.Group();

  // --- 1. LOOMING CENTRAL FOYER & GABLED PORTICO ---
  const centerPivot = new THREE.Group();
  centerPivot.position.set(0, 0, 0.45);
  group.add(centerPivot);

  const gableOutline: number[][] = [
    [-2.25, 0],
    [2.25, 0],
    [2.25, 4.25],
    [0, 6.45],
    [-2.25, 4.25],
  ];
  const centerFacade = makeCard(gableOutline, {
    paper,
    thickness: 0.12,
    edgeWidth: 0.065,
    seed: 101,
    back: 'kraft',
    glowColor: PALETTE.windowGlow,
    glow: 0.22,
    paint: (P) => {
      P.fill(PALETTE.stoneLight);
      P.parts((g, ink) => {
        g.fillStyle = ink(PALETTE.stoneDark);
        g.fillRect(-2.22, 0, 4.44, 0.42);
        g.fillRect(-2.22, 4.08, 4.44, 0.2);

        g.fillStyle = ink(PALETTE.roofSlate);
        g.beginPath();
        g.moveTo(-2.25, 4.25);
        g.lineTo(2.25, 4.25);
        g.lineTo(0, 6.45);
        g.closePath();
        g.fill();

        g.fillStyle = ink(PALETTE.stoneMid);
        g.fillRect(-2.12, 0.42, 0.38, 3.66);
        g.fillRect(1.74, 0.42, 0.38, 3.66);

        g.fillStyle = ink('#30261e');
        g.beginPath();
        g.moveTo(-0.82, 0);
        g.lineTo(-0.82, 1.85);
        g.arc(0, 1.85, 0.82, Math.PI, 0, true);
        g.lineTo(0.82, 0);
        g.closePath();
        g.fill();

        g.fillStyle = ink(PALETTE.timber);
        g.fillRect(-0.68, 0, 0.65, 2.15);
        g.fillRect(0.03, 0, 0.65, 2.15);
      });
      P.draw((g) => {
        drawAshlarStone(g, -2.0, 0.45, 4.0, 3.6);
        drawMullionedWindow(g, -1.38, 2.48, 0.6, 1.15, true);
        drawMullionedWindow(g, 1.38, 2.48, 0.6, 1.15, true);
        drawMullionedWindow(g, 0, 2.65, 0.78, 1.2, true);
        drawMullionedWindow(g, 0, 4.78, 0.48, 0.76, true);
      });
      P.glow((gc) => {
        gc.fillRect(-1.62, 2.54, 0.48, 1.0);
        gc.fillRect(1.14, 2.54, 0.48, 1.0);
        gc.fillRect(-0.32, 2.7, 0.64, 1.06);
        gc.fillRect(-0.19, 4.82, 0.38, 0.64);
      });
    },
  });
  centerPivot.add(centerFacade);

  const porchCrown = makeCard(
    [
      [-1.42, 0],
      [1.42, 0],
      [1.42, 2.42],
      [0, 3.32],
      [-1.42, 2.42],
    ],
    {
      paper,
      thickness: 0.085,
      edgeWidth: 0.045,
      seed: 102,
      back: 'kraft',
      holes: [[[-0.78, 0], [0.78, 0], [0.78, 1.95], [-0.78, 1.95]]],
      paint: (P) => {
        P.fill(PALETTE.stoneMid);
        P.parts((g, ink) => {
          g.fillStyle = ink(PALETTE.roofSlateDark);
          g.beginPath();
          g.moveTo(-1.42, 2.42);
          g.lineTo(1.42, 2.42);
          g.lineTo(0, 3.32);
          g.closePath();
          g.fill();
          g.fillStyle = ink(PALETTE.stoneLight);
          g.fillRect(-1.26, 0.14, 0.32, 2.25);
          g.fillRect(0.94, 0.14, 0.32, 2.25);
        });
      },
    }
  );
  porchCrown.position.set(0, 0, 0.4);
  centerPivot.add(porchCrown);

  const foyerDoorGlowCard = makeCard(P2shape.rect(1.36, 2.08), {
    paper,
    thickness: 0.04,
    edgeWidth: 0.02,
    seed: 103,
    back: false,
    glowColor: '#ffcc6e',
    glow: 0.25,
    paint: (P) => {
      P.fill(PALETTE.timber);
      P.parts((g, ink) => {
        g.fillStyle = ink('#261b14');
        g.fillRect(-0.04, 0, 0.08, 2.08);
        g.fillStyle = ink(PALETTE.windowUnlit, 'print');
        g.fillRect(-0.56, 1.18, 0.42, 0.64);
        g.fillRect(0.14, 1.18, 0.42, 0.64);
        g.fillStyle = ink(PALETTE.bronze);
        g.fillRect(-0.14, 0.88, 0.08, 0.12);
        g.fillRect(0.06, 0.88, 0.08, 0.12);
      });
      P.glow((gc) => {
        gc.fillRect(-0.54, 1.2, 0.38, 0.6);
        gc.fillRect(0.16, 1.2, 0.38, 0.6);
      });
    },
  });
  foyerDoorGlowCard.position.set(0, 0.02, 0.1);
  centerPivot.add(foyerDoorGlowCard);

  const roofCap = makeCard(
    [
      [-2.1, 0],
      [2.1, 0],
      [1.7, 2.4],
      [-1.7, 2.4],
    ],
    {
      paper,
      thickness: 0.09,
      edgeWidth: 0.045,
      seed: 104,
      back: 'kraft',
      paint: (P) => {
        P.fill(PALETTE.roofSlateDark);
        P.draw((g) => {
          g.strokeStyle = 'rgba(20, 22, 26, 0.5)';
          g.lineWidth = 0.035;
          for (let y = 0.25; y < 2.2; y += 0.3) {
            g.beginPath();
            g.moveTo(-1.95, y);
            g.lineTo(1.95, y);
            g.stroke();
          }
        });
      },
    }
  );
  roofCap.position.set(0, 4.25, -0.05);
  roofCap.rotation.x = -Math.PI / 3.4;
  centerPivot.add(roofCap);

  const chimney = makeCard(P2shape.rect(0.7, 2.15), {
    paper,
    thickness: 0.11,
    edgeWidth: 0.04,
    seed: 105,
    back: 'mirror',
    paint: (P) => {
      P.fill(PALETTE.stoneDark);
      P.parts((g, ink) => {
        g.fillStyle = ink('#2a2520');
        g.fillRect(-0.38, 1.92, 0.76, 0.22);
      });
    },
  });
  chimney.position.set(-1.35, 3.85, -0.65);
  centerPivot.add(chimney);

  const cutawayDoorGroup = new THREE.Group();
  group.add(cutawayDoorGroup);

  const stepsCard = makeCard(P2shape.rect(2.2, 0.42), {
    paper,
    thickness: 0.11,
    edgeWidth: 0.035,
    seed: 106,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.stoneMid);
      P.parts((g, ink) => {
        g.fillStyle = ink(PALETTE.stoneDark);
        g.fillRect(-1.08, 0, 2.16, 0.14);
        g.fillRect(-1.08, 0.26, 2.16, 0.14);
      });
    },
  });
  stepsCard.position.set(0, 0, 0.96);
  cutawayDoorGroup.add(stepsCard);

  // --- 2. WEST WING ---
  const westPivot = new THREE.Group();
  westPivot.position.set(-4.15, 0, 0.1);
  group.add(westPivot);

  const westWall = makeCard(
    [
      [-1.9, 0],
      [1.9, 0],
      [1.9, 2.95],
      [0.3, 3.95],
      [-1.9, 2.95],
    ],
    {
      paper,
      thickness: 0.11,
      edgeWidth: 0.055,
      seed: 111,
      back: 'kraft',
      glowColor: PALETTE.windowGlow,
      glow: 0.2,
      paint: (P) => {
        P.fill(PALETTE.stoneLight);
        P.parts((g, ink) => {
          g.fillStyle = ink(PALETTE.stoneDark);
          g.fillRect(-1.88, 0, 3.76, 0.36);
          g.fillStyle = ink(PALETTE.roofSlate);
          g.beginPath();
          g.moveTo(-1.9, 2.95);
          g.lineTo(1.9, 2.95);
          g.lineTo(0.3, 3.95);
          g.closePath();
          g.fill();
        });
        P.draw((g) => {
          drawAshlarStone(g, -1.78, 0.4, 3.56, 2.5);
          drawMullionedWindow(g, -1.1, 1.72, 0.56, 0.98);
          drawMullionedWindow(g, 0.05, 1.72, 0.56, 0.98);
          drawMullionedWindow(g, 1.15, 1.72, 0.56, 0.98);
          drawMullionedWindow(g, -1.1, 0.62, 0.52, 0.8);
          drawMullionedWindow(g, 0.05, 0.62, 0.52, 0.8);
          drawMullionedWindow(g, 1.15, 0.62, 0.52, 0.8);
        });
        P.glow((gc) => {
          gc.fillRect(-1.32, 1.78, 0.44, 0.84);
          gc.fillRect(-0.17, 1.78, 0.44, 0.84);
          gc.fillRect(0.93, 1.78, 0.44, 0.84);
          gc.fillRect(-1.3, 0.66, 0.4, 0.7);
          gc.fillRect(-0.15, 0.66, 0.4, 0.7);
        });
      },
    }
  );
  westPivot.add(westWall);

  const westSideWall = makeCard(P2shape.rect(3.8, 2.95), {
    paper,
    thickness: 0.095,
    edgeWidth: 0.045,
    seed: 112,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.stoneMid);
      P.draw((g) => {
        drawAshlarStone(g, -1.78, 0.2, 3.56, 2.6);
        drawMullionedWindow(g, -0.95, 1.5, 0.52, 0.92);
        drawMullionedWindow(g, 0.85, 1.5, 0.52, 0.92);
      });
    },
  });
  westSideWall.rotation.y = Math.PI / 2;
  westSideWall.position.set(-1.86, 0, -1.9);
  westPivot.add(westSideWall);

  // --- 3. EAST WING + GOTHIC TURRET ---
  const eastPivot = new THREE.Group();
  eastPivot.position.set(4.15, 0, 0.1);
  group.add(eastPivot);

  const eastWall = makeCard(
    [
      [-1.9, 0],
      [1.9, 0],
      [1.9, 2.95],
      [-0.3, 3.95],
      [-1.9, 2.95],
    ],
    {
      paper,
      thickness: 0.11,
      edgeWidth: 0.055,
      seed: 121,
      back: 'kraft',
      glowColor: PALETTE.windowGlow,
      glow: 0.2,
      paint: (P) => {
        P.fill(PALETTE.stoneLight);
        P.parts((g, ink) => {
          g.fillStyle = ink(PALETTE.stoneDark);
          g.fillRect(-1.88, 0, 3.76, 0.36);
          g.fillStyle = ink(PALETTE.roofSlate);
          g.beginPath();
          g.moveTo(-1.9, 2.95);
          g.lineTo(1.9, 2.95);
          g.lineTo(-0.3, 3.95);
          g.closePath();
          g.fill();
        });
        P.draw((g) => {
          drawAshlarStone(g, -1.78, 0.4, 3.56, 2.5);
          drawMullionedWindow(g, -1.15, 1.72, 0.56, 0.98);
          drawMullionedWindow(g, -0.05, 1.72, 0.56, 0.98);
          drawMullionedWindow(g, 1.1, 1.72, 0.56, 0.98);
          drawMullionedWindow(g, -1.15, 0.62, 0.52, 0.8);
          drawMullionedWindow(g, -0.05, 0.62, 0.52, 0.8);
          drawMullionedWindow(g, 1.1, 0.62, 0.52, 0.8);
        });
        P.glow((gc) => {
          gc.fillRect(-1.37, 1.78, 0.44, 0.84);
          gc.fillRect(-0.27, 1.78, 0.44, 0.84);
          gc.fillRect(0.88, 1.78, 0.44, 0.84);
          gc.fillRect(-1.35, 0.66, 0.4, 0.7);
          gc.fillRect(0.9, 0.66, 0.4, 0.7);
        });
      },
    }
  );
  eastPivot.add(eastWall);

  const eastSideWall = makeCard(P2shape.rect(3.8, 2.95), {
    paper,
    thickness: 0.095,
    edgeWidth: 0.045,
    seed: 122,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.stoneMid);
      P.draw((g) => {
        drawAshlarStone(g, -1.78, 0.2, 3.56, 2.6);
        drawMullionedWindow(g, -0.85, 1.5, 0.52, 0.92);
        drawMullionedWindow(g, 0.95, 1.5, 0.52, 0.92);
      });
    },
  });
  eastSideWall.rotation.y = -Math.PI / 2;
  eastSideWall.position.set(1.86, 0, -1.9);
  eastPivot.add(eastSideWall);

  const turret = makeCard(
    [
      [-0.72, 0],
      [0.72, 0],
      [0.72, 4.2],
      [0, 5.75],
      [-0.72, 4.2],
    ],
    {
      paper,
      thickness: 0.095,
      edgeWidth: 0.045,
      seed: 125,
      back: 'kraft',
      paint: (P) => {
        P.fill(PALETTE.stoneMid);
        P.parts((g, ink) => {
          g.fillStyle = ink(PALETTE.roofSlateDark);
          g.beginPath();
          g.moveTo(-0.72, 4.2);
          g.lineTo(0.72, 4.2);
          g.lineTo(0, 5.75);
          g.closePath();
          g.fill();
        });
        P.draw((g) => {
          drawAshlarStone(g, -0.62, 0.25, 1.24, 3.85);
          drawMullionedWindow(g, 0, 2.65, 0.44, 0.88, true);
        });
      },
    }
  );
  turret.position.set(1.42, 0, 0.24);
  eastPivot.add(turret);

  // --- 4. REAR CLOISTER / BACK WALL ---
  const rearPivot = new THREE.Group();
  rearPivot.position.set(0, 0, -3.85);
  group.add(rearPivot);

  const rearWall = makeCard(P2shape.rect(11.7, 4.15), {
    paper,
    thickness: 0.1,
    edgeWidth: 0.05,
    seed: 131,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.stoneDark);
      P.draw((g) => {
        drawAshlarStone(g, -5.75, 0.1, 11.5, 3.85);
      });
    },
  });
  rearPivot.add(rearWall);

  // --- 5. SEMI-TRANSLUCENT UNDERGROUND TUNNEL SEAM STRIPS ---
  const tunnelSeamMeshes: THREE.Mesh[] = [];
  const makeTunnelSeam = (w: number, h: number, x: number, z: number, yaw: number, seed: number) => {
    const seam = makeCard(P2shape.rect(w, h), {
      paper,
      thickness: 0.03,
      edgeWidth: 0.02,
      seed,
      back: 'mirror',
      contact: null,
      glowColor: '#d94836',
      glow: 0,
      paint: (P) => {
        P.fill(PALETTE.stoneDark);
        P.draw((g) => {
          g.strokeStyle = 'rgba(218, 92, 62, 0.85)';
          g.lineWidth = 0.035;
          g.setLineDash([0.18, 0.14]);
          g.beginPath();
          g.moveTo(-w * 0.48, h * 0.52);
          g.lineTo(w * 0.48, h * 0.52);
          g.stroke();
        });
        P.glow((gc) => {
          gc.fillRect(-w * 0.46, h * 0.36, w * 0.92, h * 0.32);
        });
      },
    });
    seam.position.set(x, 0.02, z);
    seam.rotation.y = yaw;
    group.add(seam);
    tunnelSeamMeshes.push(seam);
  };
  makeTunnelSeam(3.6, 0.28, -4.05, 0.24, 0, 141);
  makeTunnelSeam(3.6, 0.28, 4.05, 0.24, 0, 142);
  makeTunnelSeam(3.4, 0.28, -5.96, -1.8, Math.PI / 2, 143);

  const porchLight = new THREE.PointLight('#ffbb66', 0, 10.5, 1.75);
  porchLight.position.set(0, 2.15, 1.45);
  group.add(porchLight);

  return {
    group,
    centerPivot,
    westPivot,
    eastPivot,
    rearPivot,
    cutawayDoorGroup,
    tunnelSeamMeshes,
    windowGroups: {
      eastUpper: [eastWall],
      westUpper: [westWall],
      centerUpper: [centerFacade],
      foyerDoor: [foyerDoorGlowCard],
    },
    porchLight,
  };
}
