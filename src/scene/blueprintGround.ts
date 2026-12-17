import * as THREE from 'three';
import {
  makeCard,
  paperMaterial,
  PaperTexSet,
} from '../papercraft/paperkit-3d.js';
import {
  PAPER_SERIF,
  paperSheet,
  rng,
  shape as P2shape,
} from '../papercraft/paperkit-2d.js';
import { PALETTE } from './palette';

export const SHEET_W = 42;
export const SHEET_D = 34;
export const PIT_X0 = -4.2;
export const PIT_X1 = 4.2;
export const PIT_Z0 = 0.9;
export const PIT_Z1 = 5.4;
export const PIT_DEPTH = 2.55;

export interface BlueprintGroundHandle {
  group: THREE.Group;
  pitCoverMesh: THREE.Mesh;
  labCutawayGroup: THREE.Group;
  tunnelsMat: THREE.MeshBasicMaterial;
  tunnelsMesh: THREE.Mesh;
  labGlowMeshes: THREE.Mesh[];
  labStripMeshes: THREE.Mesh[];
  labPointLight: THREE.PointLight;
  labBackLight: THREE.PointLight;
  dispose: () => void;
}

function createBlueprintCanvas(wPx: number, hPx: number, seed = 42): HTMLCanvasElement {
  const sheet = paperSheet({
    size: 1024,
    color: PALETTE.parchment,
    seed,
    fibres: 1.25,
    mottle: 0.08,
    grain: 0.05,
    inclusions: 1.4,
  });
  const c = document.createElement('canvas');
  c.width = wPx;
  c.height = hPx;
  const g = c.getContext('2d')!;
  const r = rng(seed * 313 + 7);

  const pat = g.createPattern(sheet, 'repeat');
  if (pat) {
    g.fillStyle = pat;
    g.fillRect(0, 0, wPx, hPx);
  } else {
    g.fillStyle = PALETTE.parchment;
    g.fillRect(0, 0, wPx, hPx);
  }

  const edgeGrad = g.createRadialGradient(
    wPx * 0.5,
    hPx * 0.48,
    wPx * 0.16,
    wPx * 0.5,
    hPx * 0.5,
    wPx * 0.65
  );
  edgeGrad.addColorStop(0, 'rgba(245, 236, 214, 0.12)');
  edgeGrad.addColorStop(1, 'rgba(110, 88, 58, 0.28)');
  g.fillStyle = edgeGrad;
  g.fillRect(0, 0, wPx, hPx);

  const toPx = (wx: number, wz: number): [number, number] => [
    ((wx + SHEET_W / 2) / SHEET_W) * wPx,
    ((wz + SHEET_D / 2) / SHEET_D) * hPx,
  ];

  const inkLine = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    alpha = 0.45,
    width = 1.6,
    dash: number[] | null = null
  ) => {
    const [px0, py0] = toPx(x0, z0);
    const [px1, py1] = toPx(x1, z1);
    g.save();
    g.strokeStyle = `rgba(36, 32, 28, ${alpha})`;
    g.lineWidth = width;
    g.lineCap = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath();
    g.moveTo(px0, py0);
    const mx = (px0 + px1) * 0.5 + (r() - 0.5) * 1.4;
    const my = (py0 + py1) * 0.5 + (r() - 0.5) * 1.4;
    g.quadraticCurveTo(mx, my, px1, py1);
    g.stroke();
    g.restore();
  };

  for (let x = -20; x <= 20; x += 2) {
    inkLine(x, -16, x, 16, x % 4 === 0 ? 0.14 : 0.06, x % 4 === 0 ? 1.2 : 0.8);
  }
  for (let z = -16; z <= 16; z += 2) {
    inkLine(-20, z, 20, z, z % 4 === 0 ? 0.14 : 0.06, z % 4 === 0 ? 1.2 : 0.8);
  }

  const drawCrease = (x0: number, z0: number, x1: number, z1: number) => {
    const [px0, py0] = toPx(x0, z0);
    const [px1, py1] = toPx(x1, z1);
    g.save();
    g.strokeStyle = 'rgba(92, 74, 52, 0.28)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(px0, py0);
    g.lineTo(px1, py1);
    g.stroke();
    g.strokeStyle = 'rgba(252, 246, 232, 0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(px0 + 2, py0 + 2);
    g.lineTo(px1 + 2, py1 + 2);
    g.stroke();
    g.restore();
  };
  drawCrease(0, -17, 0, 17);
  drawCrease(-21, 0, 21, 0);

  const inkRect = (x0: number, z0: number, x1: number, z1: number, alpha = 0.52, lw = 2.1) => {
    inkLine(x0, z0, x1, z0, alpha, lw);
    inkLine(x1, z0, x1, z1, alpha, lw);
    inkLine(x1, z1, x0, z1, alpha, lw);
    inkLine(x0, z1, x0, z0, alpha, lw);
  };

  inkRect(-2.25, -3.7, 2.25, 0.55, 0.62, 2.6);
  inkRect(-6.05, -3.7, -2.25, 0.25, 0.56, 2.3);
  inkRect(2.25, -3.7, 6.05, 0.25, 0.56, 2.3);
  inkRect(-2.45, 0.85, 2.45, 4.55, 0.44, 2.0);
  inkRect(-5.6, -2.1, -2.4, -0.5, 0.32, 1.5);
  inkRect(2.4, -2.1, 5.6, -0.5, 0.32, 1.5);

  const drawTicks = (x0: number, z0: number, x1: number, z1: number) => {
    inkLine(x0, z0, x1, z1, 0.36, 1.3);
    if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) {
      inkLine(x0, z0 - 0.25, x0, z0 + 0.25, 0.45, 1.5);
      inkLine(x1, z1 - 0.25, x1, z1 + 0.25, 0.45, 1.5);
    } else {
      inkLine(x0 - 0.25, z0, x0 + 0.25, z0, 0.45, 1.5);
      inkLine(x1 - 0.25, z1, x1 + 0.25, z1, 0.45, 1.5);
    }
  };
  drawTicks(-6.0, 6.3, 6.0, 6.3);
  drawTicks(-7.3, -3.7, -7.3, 4.55);

  const [tx, ty] = toPx(13.5, 11.2);
  g.save();
  g.strokeStyle = 'rgba(36, 32, 28, 0.55)';
  g.lineWidth = 2.2;
  g.strokeRect(tx - 210, ty - 95, 420, 190);
  g.lineWidth = 1.1;
  g.strokeRect(tx - 202, ty - 87, 404, 174);
  g.fillStyle = 'rgba(36, 32, 28, 0.8)';
  g.font = `600 26px ${PAPER_SERIF}`;
  g.textAlign = 'center';
  g.fillText('SPENCER ESTATE · ARCLAY', tx, ty - 34);
  g.font = `italic 400 20px ${PAPER_SERIF}`;
  g.fillText('ARCHITECT: GEORGE TREVOR', tx, ty + 6);
  g.font = `400 17px ${PAPER_SERIF}`;
  g.fillStyle = 'rgba(132, 35, 35, 0.82)';
  g.fillText('SHEET IV — FOUNDATION & SUB-LEVEL', tx, ty + 48);
  g.restore();

  const [cx, cy] = toPx(-13.8, 10.6);
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = 'rgba(36, 32, 28, 0.52)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 56, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(0, 0, 44, 0, Math.PI * 2);
  g.stroke();
  for (let a = 0; a < 4; a++) {
    g.save();
    g.rotate((a * Math.PI) / 2);
    g.beginPath();
    g.moveTo(0, -52);
    g.lineTo(8, -10);
    g.lineTo(0, 0);
    g.closePath();
    g.fillStyle = a === 0 ? 'rgba(132, 35, 35, 0.72)' : 'rgba(36, 32, 28, 0.55)';
    g.fill();
    g.restore();
  }
  g.font = `600 20px ${PAPER_SERIF}`;
  g.fillStyle = 'rgba(36, 32, 28, 0.75)';
  g.textAlign = 'center';
  g.fillText('N', 0, -68);
  g.restore();

  const labelText = (text: string, wx: number, wz: number, sizePx = 22, alpha = 0.62) => {
    const [px, py] = toPx(wx, wz);
    g.save();
    g.fillStyle = `rgba(36, 32, 28, ${alpha})`;
    g.font = `600 ${sizePx}px ${PAPER_SERIF}`;
    g.textAlign = 'center';
    g.fillText(text, px, py);
    g.restore();
  };
  labelText('WEST WING', -4.2, -1.8, 22, 0.52);
  labelText('MAIN FOYER', 0, 1.95, 22, 0.56);
  labelText('EAST WING', 4.2, -1.8, 22, 0.52);
  labelText('SCALE 1 : 120  ·  ARCLAY SECTOR', 0, 7.1, 20, 0.56);

  return c;
}

function createHiddenTunnelsCanvas(wPx: number, hPx: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = wPx;
  c.height = hPx;
  const g = c.getContext('2d')!;

  const toPx = (wx: number, wz: number): [number, number] => [
    ((wx + SHEET_W / 2) / SHEET_W) * wPx,
    ((wz + SHEET_D / 2) / SHEET_D) * hPx,
  ];

  const drawTunnel = (pts: [number, number][], crimson = false) => {
    g.save();
    g.strokeStyle = crimson ? 'rgba(166, 42, 34, 0.92)' : 'rgba(54, 42, 32, 0.85)';
    g.lineWidth = crimson ? 4.2 : 3.2;
    g.setLineDash([14, 11]);
    g.lineCap = 'round';
    g.beginPath();
    pts.forEach(([wx, wz], idx) => {
      const [px, py] = toPx(wx, wz);
      if (idx === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    });
    g.stroke();

    const [lx, ly] = toPx(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    g.setLineDash([]);
    g.fillStyle = crimson ? 'rgba(166, 42, 34, 0.95)' : 'rgba(54, 42, 32, 0.88)';
    g.beginPath();
    g.arc(lx, ly, 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  drawTunnel([
    [-4.1, -1.6],
    [-6.9, -1.6],
    [-6.9, 2.8],
    [-2.5, 2.8],
  ]);
  drawTunnel([
    [4.1, -1.6],
    [6.9, -1.6],
    [6.9, 2.8],
    [2.5, 2.8],
  ]);
  drawTunnel(
    [
      [-2.8, 3.1],
      [-2.8, -4.2],
      [0, -4.2],
    ],
    true
  );
  drawTunnel(
    [
      [2.8, 3.1],
      [2.8, -4.2],
      [0, -4.2],
    ],
    true
  );
  drawTunnel(
    [
      [-3.8, 3.1],
      [0, 3.1],
      [0, 7.6],
    ],
    true
  );

  const note = (text: string, wx: number, wz: number, crimson = false) => {
    const [px, py] = toPx(wx, wz);
    g.save();
    g.fillStyle = crimson ? 'rgba(148, 38, 32, 0.92)' : 'rgba(36, 30, 26, 0.86)';
    g.font = `italic 600 22px ${PAPER_SERIF}`;
    g.textAlign = 'center';
    g.fillText(text, px, py);
    g.restore();
  };
  note('HIDDEN PASSAGE', -7.8, 0.2);
  note('SECRET CORRIDOR', 7.8, 0.2);
  note('SUBTERRANEAN TUNNEL', 0, 5.95, true);

  return c;
}

export function buildBlueprintGroundAndLab(
  renderer: THREE.WebGLRenderer,
  paper: PaperTexSet
): BlueprintGroundHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const aniso = renderer.capabilities.getMaxAnisotropy();

  const deskGeo = new THREE.BoxGeometry(64, 1.0, 54);
  const deskMat = new THREE.MeshStandardMaterial({
    color: PALETTE.deskBg,
    roughness: 0.92,
    metalness: 0.04,
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.position.y = -PIT_DEPTH - 0.56;
  desk.receiveShadow = true;
  group.add(desk);
  disposables.push(deskGeo, deskMat);

  const bpCanvas = createBlueprintCanvas(2048, 1664, 42);
  const bpTex = new THREE.CanvasTexture(bpCanvas);
  bpTex.colorSpace = THREE.SRGBColorSpace;
  bpTex.anisotropy = aniso;
  disposables.push(bpTex);

  const sheetShape = new THREE.Shape([
    new THREE.Vector2(-SHEET_W / 2, -SHEET_D / 2),
    new THREE.Vector2(SHEET_W / 2, -SHEET_D / 2),
    new THREE.Vector2(SHEET_W / 2, SHEET_D / 2),
    new THREE.Vector2(-SHEET_W / 2, SHEET_D / 2),
  ]);
  const holePath = new THREE.Path([
    new THREE.Vector2(PIT_X0, -PIT_Z1),
    new THREE.Vector2(PIT_X1, -PIT_Z1),
    new THREE.Vector2(PIT_X1, -PIT_Z0),
    new THREE.Vector2(PIT_X0, -PIT_Z0),
  ]);
  sheetShape.holes.push(holePath);

  const groundGeo = new THREE.ExtrudeGeometry(sheetShape, {
    depth: 0.18,
    bevelEnabled: false,
    curveSegments: 1,
  });
  const posAttr = groundGeo.attributes.position;
  const uvAttr = groundGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const u = (x + SHEET_W / 2) / SHEET_W;
    const v = 1 - (-y + SHEET_D / 2) / SHEET_D;
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate(0, -0.18, 0);

  const groundTopMat = paperMaterial({
    map: bpTex,
    normalMap: paper.normalMap,
    normalScale: 0.35,
  });
  const groundEdgeMat = paperMaterial({
    color: PALETTE.stoneDark,
    map: paper.map,
    normalMap: paper.normalMap,
    normalScale: 0.25,
  });
  const groundMesh = new THREE.Mesh(groundGeo, [groundTopMat, groundEdgeMat]);
  groundMesh.receiveShadow = true;
  groundMesh.castShadow = false;
  group.add(groundMesh);
  disposables.push(groundGeo, groundTopMat, groundEdgeMat);

  const pitW = PIT_X1 - PIT_X0;
  const pitD = PIT_Z1 - PIT_Z0;
  const coverGeo = new THREE.BoxGeometry(pitW, 0.18, pitD);
  const cPos = coverGeo.attributes.position;
  const cUv = coverGeo.attributes.uv;
  for (let i = 0; i < cPos.count; i++) {
    const wx = cPos.getX(i);
    const wz = (PIT_Z0 + PIT_Z1) / 2 + cPos.getZ(i);
    cUv.setXY(i, (wx + SHEET_W / 2) / SHEET_W, 1 - (wz + SHEET_D / 2) / SHEET_D);
  }
  cUv.needsUpdate = true;
  const pitCoverMesh = new THREE.Mesh(coverGeo, groundTopMat);
  pitCoverMesh.position.set(0, -0.09, (PIT_Z0 + PIT_Z1) / 2);
  pitCoverMesh.receiveShadow = true;
  group.add(pitCoverMesh);
  disposables.push(coverGeo);

  const tunnelsCanvas = createHiddenTunnelsCanvas(2048, 1664);
  const tunnelsTex = new THREE.CanvasTexture(tunnelsCanvas);
  tunnelsTex.colorSpace = THREE.SRGBColorSpace;
  tunnelsTex.anisotropy = aniso;
  const tunnelsGeo = new THREE.PlaneGeometry(SHEET_W, SHEET_D);
  tunnelsGeo.rotateX(-Math.PI / 2);
  const tunnelsMat = new THREE.MeshBasicMaterial({
    map: tunnelsTex,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tunnelsMesh = new THREE.Mesh(tunnelsGeo, tunnelsMat);
  tunnelsMesh.position.y = 0.016;
  tunnelsMesh.renderOrder = 2;
  group.add(tunnelsMesh);
  disposables.push(tunnelsTex, tunnelsGeo, tunnelsMat);

  // Dark Architectural Cross-Section Subterranean Lab (NO cereal-box flaps, NO red wall circle, NO placards)
  const labCutawayGroup = new THREE.Group();
  group.add(labCutawayGroup);

  const labFloorCard = makeCard(P2shape.rect(pitW + 0.06, pitD + 0.06), {
    paper,
    thickness: 0.09,
    edgeWidth: 0.04,
    back: false,
    contact: null,
    folds: ['bottom', 'top', 'left', 'right'],
    paint: (P) => {
      P.fill(PALETTE.labFloor);
      P.draw((g) => {
        g.strokeStyle = 'rgba(136, 208, 204, 0.14)';
        g.lineWidth = 0.025;
        for (let x = -pitW / 2; x <= pitW / 2; x += 0.7) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x, pitD);
          g.stroke();
        }
        for (let y = 0; y <= pitD; y += 0.75) {
          g.beginPath();
          g.moveTo(-pitW / 2, y);
          g.lineTo(pitW / 2, y);
          g.stroke();
        }
      });
    },
  });
  labFloorCard.rotation.x = -Math.PI / 2;
  labFloorCard.position.set(0, -PIT_DEPTH, PIT_Z1);
  labCutawayGroup.add(labFloorCard);

  const ceilingCard = makeCard(P2shape.rect(pitW + 0.04, 3.45), {
    paper,
    thickness: 0.08,
    edgeWidth: 0.04,
    back: false,
    contact: null,
    paint: (P) => {
      P.fill('#161c24');
      P.draw((g) => {
        g.strokeStyle = 'rgba(10, 14, 20, 0.65)';
        g.lineWidth = 0.04;
        for (let y = 0.5; y < 3.45; y += 0.6) {
          g.beginPath();
          g.moveTo(-pitW / 2, y);
          g.lineTo(pitW / 2, y);
          g.stroke();
        }
      });
    },
  });
  ceilingCard.rotation.x = Math.PI / 2;
  ceilingCard.position.set(0, -0.18, PIT_Z0);
  labCutawayGroup.add(ceilingCard);

  const labGlowMeshes: THREE.Mesh[] = [];
  const labStripMeshes: THREE.Mesh[] = [];

  const makeSteelGirder = (zPos: number, seed: number) => {
    const girder = makeCard(P2shape.rect(pitW - 0.05, 0.34), {
      paper,
      thickness: 0.1,
      edgeWidth: 0.035,
      seed,
      back: 'mirror',
      contact: null,
      paint: (P) => {
        P.fill(PALETTE.labSteel);
        P.draw((g) => {
          g.fillStyle = '#141a22';
          g.fillRect(-pitW / 2, 0.02, pitW, 0.07);
          g.fillRect(-pitW / 2, 0.25, pitW, 0.07);
          g.fillStyle = 'rgba(180, 200, 215, 0.35)';
          for (let rx = -pitW * 0.46; rx < pitW * 0.46; rx += 0.42) {
            g.beginPath();
            g.arc(rx, 0.17, 0.025, 0, Math.PI * 2);
            g.fill();
          }
        });
      },
    });
    girder.position.set(0, -0.52, zPos);
    return girder;
  };
  labCutawayGroup.add(makeSteelGirder(1.75, 25));
  labCutawayGroup.add(makeSteelGirder(2.95, 26));
  labCutawayGroup.add(makeSteelGirder(4.1, 27));

  for (const [sx, sz, sSeed] of [
    [-2.0, 2.35, 28],
    [0.0, 2.35, 29],
    [2.0, 2.35, 30],
    [-1.4, 3.55, 31],
    [1.4, 3.55, 32],
  ] as Array<[number, number, number]>) {
    const strip = makeCard(P2shape.rect(1.35, 0.12), {
      paper,
      thickness: 0.04,
      edgeWidth: 0.015,
      seed: sSeed,
      back: 'mirror',
      contact: null,
      glowColor: '#c4f2ef',
      glow: 0,
      paint: (P) => {
        P.fill('#2e3c47');
        P.glow((gc) => {
          gc.fillRect(-0.62, 0.02, 1.24, 0.08);
        });
      },
    });
    strip.rotation.x = Math.PI / 2;
    strip.position.set(sx, -0.24, sz);
    labCutawayGroup.add(strip);
    labStripMeshes.push(strip);
  }

  const buildPitWall = (
    w: number,
    h: number,
    seed: number,
    hasPipes: boolean,
    hasStairs: boolean
  ) =>
    makeCard(P2shape.rect(w, h), {
      paper,
      thickness: 0.09,
      edgeWidth: 0.04,
      seed,
      back: false,
      contact: { amount: 0.34, height: 0.55, color: '#080e16' },
      folds: ['bottom'],
      paint: (P) => {
        P.fill(PALETTE.labWall);
        P.draw((g) => {
          g.strokeStyle = 'rgba(10, 15, 22, 0.55)';
          g.lineWidth = 0.032;
          for (let x = -w / 2 + 0.9; x < w / 2; x += 1.05) {
            g.beginPath();
            g.moveTo(x, 0);
            g.lineTo(x, h);
            g.stroke();
          }
          for (let y = 0.45; y < h; y += 0.65) {
            g.beginPath();
            g.moveTo(-w / 2, y);
            g.lineTo(w / 2, y);
            g.stroke();
          }
          if (hasPipes) {
            g.strokeStyle = '#384654';
            g.lineWidth = 0.09;
            g.beginPath();
            g.moveTo(-w / 2, h * 0.78);
            g.lineTo(w / 2, h * 0.78);
            g.moveTo(-w / 2, h * 0.64);
            g.lineTo(w / 2, h * 0.64);
            g.stroke();
          }
          if (hasStairs) {
            g.fillStyle = '#111720';
            g.fillRect(-3.65, 0, 1.15, h * 0.78);
            g.strokeStyle = 'rgba(110, 160, 155, 0.28)';
            g.lineWidth = 0.03;
            g.strokeRect(-3.65, 0, 1.15, h * 0.78);
          }
        });
      },
    });

  const backWall = buildPitWall(pitW, PIT_DEPTH, 21, true, true);
  backWall.position.set(0, -PIT_DEPTH, PIT_Z0 + 0.04);
  labCutawayGroup.add(backWall);

  const leftWall = buildPitWall(pitD, PIT_DEPTH, 23, true, false);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(PIT_X0 + 0.04, -PIT_DEPTH, (PIT_Z0 + PIT_Z1) / 2);
  labCutawayGroup.add(leftWall);

  const rightWall = buildPitWall(pitD, PIT_DEPTH, 24, true, false);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(PIT_X1 - 0.04, -PIT_DEPTH, (PIT_Z0 + PIT_Z1) / 2);
  labCutawayGroup.add(rightWall);

  const makeSpecimenVat = (xPos: number, zPos: number, seed: number, isHero = false) => {
    const vatW = isHero ? 1.12 : 0.96;
    const vatH = isHero ? 2.02 : 1.88;
    const vat = makeCard(P2shape.rect(vatW, vatH), {
      paper,
      pxPerUnit: 160,
      thickness: 0.095,
      edgeWidth: 0.045,
      seed,
      back: 'mirror',
      glowColor: isHero ? '#9be8c2' : PALETTE.labCyan,
      glow: 0,
      paint: (P) => {
        P.fill('#25313d');
        P.parts((g, ink) => {
          g.fillStyle = ink('#303b46');
          g.fillRect(-vatW * 0.48, 0.02, vatW * 0.96, 0.24);
          g.fillRect(-vatW * 0.48, vatH - 0.26, vatW * 0.96, 0.24);

          g.fillStyle = ink('#68a88b', 'print');
          g.fillRect(-vatW * 0.34, 0.26, vatW * 0.68, vatH - 0.52);

          g.fillStyle = ink('#14241e', 'print');
          g.beginPath();
          g.ellipse(0, vatH * 0.54, vatW * 0.14, vatH * 0.21, 0.08, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = ink('#14241e', 'print');
          g.lineWidth = 0.025;
          g.beginPath();
          g.moveTo(-0.04, vatH * 0.35);
          g.quadraticCurveTo(-0.16, vatH * 0.27, -0.09, vatH * 0.18);
          g.moveTo(0.05, vatH * 0.34);
          g.quadraticCurveTo(0.14, vatH * 0.26, 0.08, vatH * 0.17);
          g.stroke();

          g.strokeStyle = ink('#131b22', 'print');
          g.lineWidth = 0.032;
          g.strokeRect(-vatW * 0.34, 0.26, vatW * 0.68, vatH - 0.52);
          for (let y = 0.42; y < vatH - 0.35; y += 0.18) {
            g.beginPath();
            g.moveTo(-vatW * 0.32, y);
            g.lineTo(-vatW * 0.18, y);
            g.stroke();
          }
        });
        P.glow((gc) => {
          gc.fillRect(-vatW * 0.32, 0.28, vatW * 0.64, vatH - 0.56);
          gc.save();
          gc.globalCompositeOperation = 'destination-out';
          gc.fillStyle = '#000';
          gc.beginPath();
          gc.ellipse(0, vatH * 0.54, vatW * 0.15, vatH * 0.22, 0.08, 0, Math.PI * 2);
          gc.fill();
          gc.lineWidth = 0.04;
          gc.strokeStyle = '#000';
          gc.beginPath();
          gc.moveTo(-0.04, vatH * 0.35);
          gc.quadraticCurveTo(-0.16, vatH * 0.27, -0.09, vatH * 0.18);
          gc.moveTo(0.05, vatH * 0.34);
          gc.quadraticCurveTo(0.14, vatH * 0.26, 0.08, vatH * 0.17);
          gc.stroke();
          gc.restore();
        });
      },
    });
    vat.position.set(xPos, -PIT_DEPTH + 0.03, zPos);
    labGlowMeshes.push(vat);
    return vat;
  };

  labCutawayGroup.add(makeSpecimenVat(-2.1, 1.88, 31, false));
  labCutawayGroup.add(makeSpecimenVat(0.0, 1.72, 32, true));
  labCutawayGroup.add(makeSpecimenVat(2.1, 1.88, 33, false));

  const makeForegroundDesk = (xPos: number, zPos: number, seed: number) => {
    const deskCard = makeCard(P2shape.rect(1.75, 0.94), {
      paper,
      thickness: 0.075,
      edgeWidth: 0.035,
      seed,
      back: 'mirror',
      glowColor: PALETTE.labAmber,
      glow: 0,
      paint: (P) => {
        P.fill('#1c2229');
        P.parts((g, ink) => {
          g.fillStyle = ink('#273038');
          g.fillRect(-0.84, 0.48, 1.68, 0.09);
          g.fillStyle = ink('#12161b');
          g.fillRect(-0.46, 0.57, 0.13, 0.26);
          g.fillRect(-0.35, 0.74, 0.18, 0.07);
          g.beginPath();
          g.moveTo(0.18, 0.57);
          g.lineTo(0.38, 0.57);
          g.lineTo(0.31, 0.76);
          g.lineTo(0.25, 0.76);
          g.closePath();
          g.fill();
          g.fillStyle = ink(PALETTE.labAmber, 'print');
          g.fillRect(0.48, 0.57, 0.24, 0.14);
        });
        P.glow((gc) => {
          gc.fillRect(0.5, 0.59, 0.2, 0.1);
        });
      },
    });
    deskCard.position.set(xPos, -PIT_DEPTH + 0.03, zPos);
    labGlowMeshes.push(deskCard);
    return deskCard;
  };
  labCutawayGroup.add(makeForegroundDesk(-1.55, 3.25, 35));
  labCutawayGroup.add(makeForegroundDesk(1.55, 3.45, 36));

  const labPointLight = new THREE.PointLight('#bcece8', 0, 16, 1.35);
  labPointLight.position.set(0, -0.58, 3.25);
  group.add(labPointLight);

  const labBackLight = new THREE.PointLight('#8ce0b8', 0, 12, 1.45);
  labBackLight.position.set(0, -1.35, 1.5);
  group.add(labBackLight);

  return {
    group,
    pitCoverMesh,
    labCutawayGroup,
    tunnelsMat,
    tunnelsMesh,
    labGlowMeshes,
    labStripMeshes,
    labPointLight,
    labBackLight,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
