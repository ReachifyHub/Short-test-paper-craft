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
export const PIT_X0 = -3.8;
export const PIT_X1 = 3.8;
export const PIT_Z0 = 1.1;
export const PIT_Z1 = 5.1;
export const PIT_DEPTH = 1.9;

export interface BlueprintGroundHandle {
  group: THREE.Group;
  leftFlapPivot: THREE.Group;
  rightFlapPivot: THREE.Group;
  tunnelsMat: THREE.MeshBasicMaterial;
  labGlowMeshes: THREE.Mesh[];
  labPointLight: THREE.PointLight;
  labPropsGroup: THREE.Group;
  secretLabCardPivot: THREE.Group;
  masterpieceCardPivot: THREE.Group;
  dispose: () => void;
}

/**
 * Draws the master hand-inked parchment blueprint map across world space (x: [-21..21], z: [-17..17]).
 */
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

  // Tile parchment sheet seamlessly across blueprint
  const pat = g.createPattern(sheet, 'repeat');
  if (pat) {
    g.fillStyle = pat;
    g.fillRect(0, 0, wPx, hPx);
  } else {
    g.fillStyle = PALETTE.parchment;
    g.fillRect(0, 0, wPx, hPx);
  }

  // Soft aged vignette + parchment stain patches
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

  // Coordinate helper: world (x, z) -> canvas pixels
  const toPx = (wx: number, wz: number): [number, number] => [
    ((wx + SHEET_W / 2) / SHEET_W) * wPx,
    ((wz + SHEET_D / 2) / SHEET_D) * hPx,
  ];

  // Helper for hand-inked jittered line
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

  // Faint drafting grid
  for (let x = -20; x <= 20; x += 2) {
    inkLine(x, -16, x, 16, x % 4 === 0 ? 0.14 : 0.06, x % 4 === 0 ? 1.2 : 0.8);
  }
  for (let z = -16; z <= 16; z += 2) {
    inkLine(-20, z, 20, z, z % 4 === 0 ? 0.14 : 0.06, z % 4 === 0 ? 1.2 : 0.8);
  }

  // Fold creases across the tabletop sheet (center spine + horizontal crease)
  const drawCrease = (x0: number, z0: number, x1: number, z1: number) => {
    const [px0, py0] = toPx(x0, z0);
    const [px1, py1] = toPx(x1, z1);
    g.save();
    g.strokeStyle = 'rgba(72, 54, 34, 0.22)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(px0, py0);
    g.lineTo(px1, py1);
    g.stroke();
    g.strokeStyle = 'rgba(255, 248, 232, 0.32)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px0 + 2.5, py0 + 2.5);
    g.lineTo(px1 + 2.5, py1 + 2.5);
    g.stroke();
    g.restore();
  };
  drawCrease(0, -SHEET_D / 2, 0, SHEET_D / 2);
  drawCrease(-SHEET_W / 2, 0.8, SHEET_W / 2, 0.8);

  // Outer double neatline frame
  inkLine(-19.8, -15.8, 19.8, -15.8, 0.65, 2.6);
  inkLine(19.8, -15.8, 19.8, 15.8, 0.65, 2.6);
  inkLine(19.8, 15.8, -19.8, 15.8, 0.65, 2.6);
  inkLine(-19.8, 15.8, -19.8, -15.8, 0.65, 2.6);

  inkLine(-19.4, -15.4, 19.4, -15.4, 0.38, 1.1);
  inkLine(19.4, -15.4, 19.4, 15.4, 0.38, 1.1);
  inkLine(19.4, 15.4, -19.4, 15.4, 0.38, 1.1);
  inkLine(-19.4, 15.4, -19.4, -15.4, 0.38, 1.1);

  // Architectural floorplan walls & corridors etched onto the ground around the mansion footprint
  const drawRoomBox = (x0: number, z0: number, x1: number, z1: number, w = 2.4, a = 0.65) => {
    inkLine(x0, z0, x1, z0, a, w);
    inkLine(x1, z0, x1, z1, a, w);
    inkLine(x1, z1, x0, z1, a, w);
    inkLine(x0, z1, x0, z0, a, w);
  };

  // Mansion floorplan outer footprint & interior chambers
  drawRoomBox(-6.0, -4.4, 6.0, 0.9, 2.8, 0.72);
  drawRoomBox(-5.6, -4.0, -2.1, 0.5, 1.8, 0.55); // West Wing Gallery
  drawRoomBox(2.1, -4.0, 5.6, 0.5, 1.8, 0.55); // East Wing Dining/Study
  drawRoomBox(-2.1, -4.2, 2.1, 0.8, 2.2, 0.65); // Grand Foyer Hall
  drawRoomBox(-1.4, -3.8, 1.4, -1.6, 1.4, 0.45); // Grand Staircase footprint

  // Staircase hatching inside foyer
  for (let s = 0; s < 7; s++) {
    const sz = -3.6 + s * 0.28;
    inkLine(-1.2, sz, 1.2, sz, 0.42, 1.1);
  }

  // Front courtyard & approach stone paver blueprint lines (spans the pit area too!)
  drawRoomBox(-4.2, 0.9, 4.2, 5.6, 1.6, 0.45);
  for (let gx = -3.4; gx <= 3.4; gx += 1.7) {
    inkLine(gx, 1.1, gx, 5.1, 0.25, 1.0);
  }
  for (let gz = 1.9; gz <= 4.3; gz += 0.8) {
    inkLine(-3.8, gz, 3.8, gz, 0.25, 1.0);
  }
  // Approach path toward front gate
  inkLine(-1.4, 5.1, -1.4, 11.2, 0.5, 1.8);
  inkLine(1.4, 5.1, 1.4, 11.2, 0.5, 1.8);
  inkLine(-1.4, 7.6, 1.4, 7.6, 0.3, 1.1, [8, 6]);

  // Dashed seam hints along the cutaway gatefold trapdoor perimeter
  inkLine(PIT_X0, PIT_Z0, PIT_X1, PIT_Z0, 0.4, 1.4, [10, 7]);
  inkLine(PIT_X0, PIT_Z1, PIT_X1, PIT_Z1, 0.4, 1.4, [10, 7]);

  // Dimension ticks & architectural notes
  inkLine(-6.0, 6.2, 6.0, 6.2, 0.38, 1.1);
  inkLine(-6.0, 5.9, -6.0, 6.5, 0.45, 1.3);
  inkLine(6.0, 5.9, 6.0, 6.5, 0.45, 1.3);

  const drawText = (
    txt: string,
    wx: number,
    wz: number,
    pxSize: number,
    alpha = 0.7,
    align: CanvasTextAlign = 'center',
    italic = false
  ) => {
    const [px, py] = toPx(wx, wz);
    g.save();
    g.fillStyle = `rgba(36, 32, 28, ${alpha})`;
    g.font = `${italic ? 'italic ' : ''}600 ${pxSize}px ${PAPER_SERIF}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(txt, px, py);
    g.restore();
  };

  drawText('SCALE 1 : 120  ·  ARCLAY SECTOR', 0, 6.65, 20, 0.58);
  drawText('WEST WING', -4.0, -4.85, 19, 0.55);
  drawText('EAST WING', 4.0, -4.85, 19, 0.55);
  drawText('MAIN FOYER', 0, -4.85, 20, 0.62);

  // Blueprint title block cartouche (bottom-right visible quadrant)
  drawRoomBox(6.8, 5.8, 13.8, 8.8, 2.0, 0.62);
  inkLine(6.8, 6.8, 13.8, 6.8, 0.48, 1.2);
  inkLine(6.8, 7.8, 13.8, 7.8, 0.35, 1.0);
  drawText('SPENCER ESTATE', 10.3, 6.3, 24, 0.78);
  drawText('ARCHITECT: G. TREVOR', 10.3, 7.3, 18, 0.68, 'center', true);
  drawText('REV. IV  ·  CONFIDENTIAL', 10.3, 8.3, 15, 0.58);

  // Compass rose (bottom-left visible quadrant)
  const [cx, cy] = toPx(-9.2, 7.0);
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = 'rgba(36, 32, 28, 0.62)';
  g.lineWidth = 1.8;
  g.beginPath();
  g.arc(0, 0, 44, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(0, 0, 34, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 40 : 24;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.sin(ang) * len, -Math.cos(ang) * len);
    g.stroke();
  }
  g.fillStyle = 'rgba(132, 35, 35, 0.85)';
  g.beginPath();
  g.moveTo(0, -42);
  g.lineTo(-7, -14);
  g.lineTo(7, -14);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(36, 32, 28, 0.78)';
  g.font = `700 18px ${PAPER_SERIF}`;
  g.textAlign = 'center';
  g.fillText('N', 0, -56);
  g.restore();

  return c;
}

/**
 * Draws the dashed hidden-passages & underground tunnels overlay that reveals in Beat 1.
 */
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
    g.strokeStyle = crimson ? 'rgba(138, 34, 34, 0.88)' : 'rgba(36, 30, 26, 0.82)';
    g.lineWidth = crimson ? 4.5 : 3.4;
    g.setLineDash([16, 12]);
    g.lineCap = 'round';
    g.beginPath();
    pts.forEach(([x, z], i) => {
      const [px, py] = toPx(x, z);
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    });
    g.stroke();

    // Small junction nodes
    g.setLineDash([]);
    pts.forEach(([x, z]) => {
      const [px, py] = toPx(x, z);
      g.fillStyle = crimson ? 'rgba(138, 34, 34, 0.85)' : 'rgba(36, 30, 26, 0.75)';
      g.beginPath();
      g.arc(px, py, 5.5, 0, Math.PI * 2);
      g.fill();
    });
    g.restore();
  };

  // Hidden passage loops around the wings & subterranean tunnels leading under courtyard
  drawTunnel([
    [-5.8, -3.5],
    [-7.6, -3.5],
    [-7.6, 2.6],
    [-3.8, 2.6],
  ]);
  drawTunnel([
    [5.8, -3.5],
    [7.6, -3.5],
    [7.6, 2.6],
    [3.8, 2.6],
  ]);
  drawTunnel(
    [
      [0, -4.0],
      [-2.8, -4.0],
      [-2.8, 3.1],
      [2.8, 3.1],
      [2.8, -4.0],
      [0, -4.0],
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

  // Mask out the recessed pit cutout area so dashed lines lead INTO the pit edges
  // without floating in mid-air when the flaps open in Beat 2
  const [pitPx0, pitPy0] = toPx(PIT_X0, PIT_Z0);
  const [pitPx1, pitPy1] = toPx(PIT_X1, PIT_Z1);
  g.clearRect(pitPx0, pitPy0, pitPx1 - pitPx0, pitPy1 - pitPy0);

  // Blueprint annotations for tunnels (placed cleanly outside the pit opening)
  const note = (text: string, wx: number, wz: number, crimson = false) => {
    const [px, py] = toPx(wx, wz);
    g.save();
    g.fillStyle = crimson ? 'rgba(132, 35, 35, 0.92)' : 'rgba(36, 30, 26, 0.86)';
    g.font = `italic 600 22px ${PAPER_SERIF}`;
    g.textAlign = 'center';
    g.fillText(text, px, py);
    g.restore();
  };
  note('HIDDEN PASSAGE', -7.8, 0.2);
  note('SECRET CORRIDOR', 7.8, 0.2);
  note('SUBTERRANEAN TUNNEL', 0, 5.85, true);

  return c;
}

export function buildBlueprintGroundAndLab(
  renderer: THREE.WebGLRenderer,
  paper: PaperTexSet
): BlueprintGroundHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const aniso = renderer.capabilities.getMaxAnisotropy();

  // 1. Dark walnut/charcoal tabletop base underneath everything
  const deskGeo = new THREE.BoxGeometry(64, 1.0, 54);
  const deskMat = new THREE.MeshStandardMaterial({
    color: PALETTE.deskBg,
    roughness: 0.88,
    metalness: 0.05,
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.position.y = -PIT_DEPTH - 0.56;
  desk.receiveShadow = true;
  group.add(desk);
  disposables.push(deskGeo, deskMat);

  // 2. Main Parchment Blueprint Floor WITH real rectangular pit cutout!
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
  // Hole in XY before rotateX(-PI/2) -> note rotateX(-PI/2) maps (x, y) -> (x, 0, -y), so y = -z
  const holePath = new THREE.Path([
    new THREE.Vector2(PIT_X0, -PIT_Z1),
    new THREE.Vector2(PIT_X1, -PIT_Z1),
    new THREE.Vector2(PIT_X1, -PIT_Z0),
    new THREE.Vector2(PIT_X0, -PIT_Z0),
  ]);
  sheetShape.holes.push(holePath);

  const groundGeo = new THREE.ExtrudeGeometry(sheetShape, {
    depth: 0.16,
    bevelEnabled: false,
    curveSegments: 1,
  });
  // Normalize planar UVs to [0..1] across SHEET_W x SHEET_D so blueprint canvas aligns perfectly
  const posAttr = groundGeo.attributes.position;
  const uvAttr = groundGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i); // maps to -z after rotateX(-PI/2)
    const u = (x + SHEET_W / 2) / SHEET_W;
    const v = 1 - (-y + SHEET_D / 2) / SHEET_D;
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate(0, -0.16, 0);

  const groundTopMat = paperMaterial({
    map: bpTex,
    normalMap: paper.normalMap,
    normalScale: 0.35,
  });
  const groundEdgeMat = paperMaterial({
    color: PALETTE.parchmentShadow,
    map: paper.map,
    normalMap: paper.normalMap,
    normalScale: 0.25,
  });
  const groundMesh = new THREE.Mesh(groundGeo, [groundTopMat, groundEdgeMat]);
  groundMesh.receiveShadow = true;
  groundMesh.castShadow = false;
  group.add(groundMesh);
  disposables.push(groundGeo, groundTopMat, groundEdgeMat);

  // 3. Dashed Hidden Passages / Tunnels Overlay (on blueprint surface, y = 0.015)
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

  // 4. Hinged Double-Gatefold Blueprint Flaps covering the Pit [PIT_X0..PIT_X1, PIT_Z0..PIT_Z1]
  const pitW = PIT_X1 - PIT_X0; // 7.6
  const pitD = PIT_Z1 - PIT_Z0; // 4.0
  const halfPitW = pitW / 2; // 3.8

  const createFlapMesh = (side: 'left' | 'right') => {
    const xStart = side === 'left' ? PIT_X0 : 0;
    const flapGeo = new THREE.BoxGeometry(halfPitW, 0.09, pitD);
    // Align top face UVs with exact blueprint region so seam is virtually invisible when closed!
    const fPos = flapGeo.attributes.position;
    const fNrm = flapGeo.attributes.normal;
    const fUv = flapGeo.attributes.uv;
    for (let i = 0; i < fPos.count; i++) {
      const ny = fNrm.getY(i);
      if (ny > 0.5) {
        const lx = fPos.getX(i);
        const lz = fPos.getZ(i);
        const wx = xStart + halfPitW / 2 + lx;
        const wz = (PIT_Z0 + PIT_Z1) / 2 + lz;
        const u = (wx + SHEET_W / 2) / SHEET_W;
        const v = 1 - (wz + SHEET_D / 2) / SHEET_D;
        fUv.setXY(i, u, v);
      } else if (ny < -0.5) {
        const lx = fPos.getX(i);
        const lz = fPos.getZ(i);
        fUv.setXY(i, (lx + halfPitW / 2) / halfPitW, 1 - (lz + pitD / 2) / pitD);
      }
    }
    fUv.needsUpdate = true;

    const topMat = paperMaterial({
      map: bpTex,
      normalMap: paper.normalMap,
      normalScale: 0.35,
    });

    // Hand-inked kraft backing texture for the gatefold underside when flaps swing open
    const backCanvas = document.createElement('canvas');
    backCanvas.width = 512;
    backCanvas.height = 512;
    const bg = backCanvas.getContext('2d')!;
    bg.drawImage(paper.sheet, 0, 0, 512, 512);
    bg.fillStyle = 'rgba(164, 140, 102, 0.36)';
    bg.fillRect(0, 0, 512, 512);
    bg.strokeStyle = 'rgba(42, 34, 26, 0.42)';
    bg.lineWidth = 3;
    bg.strokeRect(22, 22, 468, 468);
    bg.strokeStyle = 'rgba(42, 34, 26, 0.18)';
    bg.lineWidth = 1.5;
    for (let i = 48; i < 470; i += 42) {
      bg.beginPath();
      bg.moveTo(22, i);
      bg.lineTo(490, i);
      bg.stroke();
    }
    bg.save();
    bg.translate(256, 256);
    bg.scale(-1, 1);
    bg.fillStyle = 'rgba(42, 34, 26, 0.55)';
    bg.font = `italic 600 22px ${PAPER_SERIF}`;
    bg.textAlign = 'center';
    bg.fillText(side === 'left' ? 'SUB-LEVEL FLAP A' : 'SUB-LEVEL FLAP B', 0, -10);
    bg.font = `500 16px ${PAPER_SERIF}`;
    bg.fillText('SPENCER ARCHIVE · CONFIDENTIAL', 0, 22);
    bg.restore();

    const backTex = new THREE.CanvasTexture(backCanvas);
    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.anisotropy = aniso;
    disposables.push(backTex);

    const backMat = paperMaterial({
      map: backTex,
      normalMap: paper.normalMap,
      normalScale: 0.45,
    });
    const sideM = paperMaterial({
      color: PALETTE.stoneDark,
      map: paper.map,
    });
    // BoxGeometry material order: +x, -x, +y (top), -y (bottom/underside), +z, -z
    const mesh = new THREE.Mesh(flapGeo, [
      sideM,
      sideM,
      topMat,
      backMat,
      sideM,
      sideM,
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    disposables.push(flapGeo, topMat, backMat, sideM);
    return mesh;
  };

  const leftFlapPivot = new THREE.Group();
  leftFlapPivot.position.set(PIT_X0, -0.04, (PIT_Z0 + PIT_Z1) / 2);
  const leftFlapMesh = createFlapMesh('left');
  leftFlapMesh.position.set(halfPitW / 2, 0, 0);
  leftFlapPivot.add(leftFlapMesh);
  group.add(leftFlapPivot);

  const rightFlapPivot = new THREE.Group();
  rightFlapPivot.position.set(PIT_X1, -0.04, (PIT_Z0 + PIT_Z1) / 2);
  const rightFlapMesh = createFlapMesh('right');
  rightFlapMesh.position.set(-halfPitW / 2, 0, 0);
  rightFlapPivot.add(rightFlapMesh);
  group.add(rightFlapPivot);

  // 5. Recessed Subterranean Biological Lab Chamber (y = -PIT_DEPTH .. 0)
  const labGroup = new THREE.Group();
  group.add(labGroup);

  // Lab floor with tiled concrete & hazard border
  const labFloorCard = makeCard(P2shape.rect(pitW + 0.04, pitD + 0.04), {
    paper,
    thickness: 0.08,
    edgeWidth: 0.04,
    back: false,
    contact: null,
    folds: ['bottom', 'top', 'left', 'right'],
    paint: (P) => {
      P.fill(PALETTE.labFloor);
      P.draw((g) => {
        g.strokeStyle = 'rgba(166, 216, 180, 0.22)';
        g.lineWidth = 0.025;
        for (let x = -pitW / 2; x <= pitW / 2; x += 0.63) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x, pitD);
          g.stroke();
        }
        for (let y = 0; y <= pitD; y += 0.66) {
          g.beginPath();
          g.moveTo(-pitW / 2, y);
          g.lineTo(pitW / 2, y);
          g.stroke();
        }
        // Subtle hazard border along front & back
        g.fillStyle = 'rgba(166, 216, 180, 0.14)';
        g.fillRect(-pitW / 2, 0.15, pitW, 0.18);
        g.fillRect(-pitW / 2, pitD - 0.33, pitW, 0.18);
      });
    },
  });
  labFloorCard.rotation.x = -Math.PI / 2;
  labFloorCard.position.set(0, -PIT_DEPTH, PIT_Z1);
  labGroup.add(labFloorCard);

  // Pit Inner Retaining Walls (4 sides, height = PIT_DEPTH)
  const buildPitWall = (
    w: number,
    h: number,
    seed: number,
    hasPipes: boolean,
    hasStairs: boolean
  ) =>
    makeCard(P2shape.rect(w, h), {
      paper,
      thickness: 0.08,
      edgeWidth: 0.04,
      seed,
      back: false,
      contact: { amount: 0.25, height: 0.45, color: '#0d1420' },
      folds: ['bottom'],
      paint: (P) => {
        P.fill(PALETTE.labWall);
        P.draw((g) => {
          // Crosshatched subterranean concrete panels
          g.strokeStyle = 'rgba(12, 18, 28, 0.45)';
          g.lineWidth = 0.03;
          for (let x = -w / 2 + 0.9; x < w / 2; x += 0.95) {
            g.beginPath();
            g.moveTo(x, 0);
            g.lineTo(x, h);
            g.stroke();
          }
          if (hasPipes) {
            g.strokeStyle = PALETTE.bronze;
            g.lineWidth = 0.1;
            g.beginPath();
            g.moveTo(-w / 2, h * 0.68);
            g.lineTo(w / 2, h * 0.68);
            g.moveTo(-w / 2, h * 0.52);
            g.lineTo(w / 2, h * 0.52);
            g.stroke();
          }
          if (hasStairs) {
            // Descending access stairwell cutout painted into the back lab wall
            g.fillStyle = '#18202b';
            g.fillRect(-1.05, 0, 2.1, h * 0.88);
            g.strokeStyle = 'rgba(180, 220, 195, 0.35)';
            g.lineWidth = 0.04;
            g.strokeRect(-1.05, 0, 2.1, h * 0.88);
            for (let st = 0; st < 6; st++) {
              const sy = st * 0.24 + 0.12;
              g.fillStyle = '#3c4959';
              g.fillRect(-0.95, sy, 1.9, 0.1);
            }
            // Octagonal crimson containment crest above doorway
            g.fillStyle = PALETTE.crimson;
            g.beginPath();
            g.arc(1.9, h * 0.65, 0.26, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = PALETTE.parchment;
            g.lineWidth = 0.03;
            g.stroke();
          }
        });
        if (hasStairs) {
          P.glow((gc) => {
            // Glowing sterile ceiling light strip & stairwell threshold glow
            gc.fillRect(-3.1, h * 0.84, 1.6, 0.12);
            gc.fillRect(1.5, h * 0.84, 1.6, 0.12);
          });
        }
      },
      glowColor: PALETTE.labGlow,
      glow: 0,
    });

  const backWall = buildPitWall(pitW, PIT_DEPTH, 21, true, true);
  backWall.position.set(0, -PIT_DEPTH, PIT_Z0 + 0.04);
  labGroup.add(backWall);

  const frontWall = buildPitWall(pitW, PIT_DEPTH, 22, true, false);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, -PIT_DEPTH, PIT_Z1 - 0.04);
  labGroup.add(frontWall);

  const leftWall = buildPitWall(pitD, PIT_DEPTH, 23, true, false);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(PIT_X0 + 0.04, -PIT_DEPTH, (PIT_Z0 + PIT_Z1) / 2);
  labGroup.add(leftWall);

  const rightWall = buildPitWall(pitD, PIT_DEPTH, 24, true, false);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(PIT_X1 - 0.04, -PIT_DEPTH, (PIT_Z0 + PIT_Z1) / 2);
  labGroup.add(rightWall);

  // Lab Props Group inside the pit (3 Bio-Containment Vats + Lab Console)
  const labPropsGroup = new THREE.Group();
  labPropsGroup.position.set(0, -PIT_DEPTH + 0.04, 0);
  labGroup.add(labPropsGroup);

  const labGlowMeshes: THREE.Mesh[] = [backWall];

  const makeSpecimenVat = (xPos: number, zPos: number, seed: number) => {
    const vat = makeCard(P2shape.rect(0.95, 1.48), {
      paper,
      thickness: 0.08,
      edgeWidth: 0.045,
      seed,
      back: 'mirror',
      glowColor: PALETTE.labGlow,
      glow: 0,
      paint: (P) => {
        P.fill('#394856');
        P.parts((g, ink) => {
          // Bronze base & cap
          g.fillStyle = ink(PALETTE.bronze);
          g.fillRect(-0.44, 0.02, 0.88, 0.2);
          g.fillRect(-0.44, 1.24, 0.88, 0.2);
          // Glass cylinder pane
          g.fillStyle = ink('#7db392', 'print');
          g.fillRect(-0.32, 0.24, 0.64, 0.98);
          // Inked specimen silhouette suspended inside
          g.fillStyle = ink('#1c3029', 'print');
          g.beginPath();
          g.ellipse(0, 0.72, 0.14, 0.34, 0.12, 0, Math.PI * 2);
          g.fill();
          // Vertical ink bars & measurement ticks
          g.strokeStyle = ink('#1a232b', 'print');
          g.lineWidth = 0.03;
          g.strokeRect(-0.32, 0.24, 0.64, 0.98);
          for (let y = 0.38; y < 1.15; y += 0.16) {
            g.beginPath();
            g.moveTo(-0.3, y);
            g.lineTo(-0.18, y);
            g.stroke();
          }
        });
        P.glow((gc) => {
          gc.fillRect(-0.3, 0.26, 0.6, 0.94);
        });
      },
    });
    vat.position.set(xPos, 0, zPos);
    labGlowMeshes.push(vat);
    return vat;
  };

  labPropsGroup.add(makeSpecimenVat(-2.2, 2.35, 31));
  labPropsGroup.add(makeSpecimenVat(-0.9, 2.05, 32));
  labPropsGroup.add(makeSpecimenVat(1.85, 2.35, 33));

  // Lab Workbench cutout
  const bench = makeCard(P2shape.rect(2.1, 0.92), {
    paper,
    thickness: 0.07,
    edgeWidth: 0.04,
    seed: 35,
    back: 'mirror',
    glowColor: PALETTE.labAmber,
    glow: 0,
    paint: (P) => {
      P.fill('#4c453e');
      P.parts((g, ink) => {
        g.fillStyle = ink(PALETTE.stoneDark);
        g.fillRect(-1.0, 0.44, 2.0, 0.12);
        // Microscope & specimen vials
        g.fillStyle = ink(PALETTE.bronze);
        g.fillRect(-0.55, 0.56, 0.14, 0.28);
        g.fillRect(-0.42, 0.72, 0.22, 0.08);
        g.fillStyle = ink(PALETTE.labAmber, 'print');
        g.fillRect(0.25, 0.56, 0.48, 0.26);
        g.strokeStyle = ink('#221c18', 'print');
        g.lineWidth = 0.03;
        g.strokeRect(0.25, 0.56, 0.48, 0.26);
      });
      P.glow((gc) => {
        gc.fillRect(0.27, 0.58, 0.44, 0.22);
      });
    },
  });
  bench.position.set(0.45, 0, 3.35);
  labGlowMeshes.push(bench);
  labPropsGroup.add(bench);

  // Subterranean lab point light
  const labPointLight = new THREE.PointLight('#a6e8bf', 0, 10, 1.8);
  labPointLight.position.set(0, -0.55, 3.1);
  group.add(labPointLight);

  // 6. Stamped Physical Paper Dossier Card: "SECRET LAB" (pops up at pit rim in Beat 2)
  const secretLabCardPivot = new THREE.Group();
  secretLabCardPivot.position.set(2.45, 0.02, 5.45);
  secretLabCardPivot.rotation.y = -0.18;
  const secretLabCard = makeCard(P2shape.rect(2.55, 1.25), {
    paper,
    thickness: 0.06,
    edgeWidth: 0.04,
    seed: 55,
    back: 'kraft',
    paint: (P) => {
      P.fill('#e6d9bd');
      P.draw((g) => {
        // Stamped index card border & ruled lines
        g.strokeStyle = 'rgba(36, 32, 28, 0.55)';
        g.lineWidth = 0.03;
        g.strokeRect(-1.16, 0.09, 2.32, 1.07);
        g.strokeStyle = 'rgba(36, 32, 28, 0.24)';
        g.lineWidth = 0.018;
        g.beginPath();
        g.moveTo(-1.02, 0.42);
        g.lineTo(1.02, 0.42);
        g.moveTo(-1.02, 0.26);
        g.lineTo(0.45, 0.26);
        g.stroke();

        // Crimson ink stamp box
        g.save();
        g.translate(-0.08, 0.76);
        g.rotate(-0.05);
        g.strokeStyle = 'rgba(138, 32, 32, 0.9)';
        g.lineWidth = 0.045;
        g.strokeRect(-0.92, -0.22, 1.84, 0.44);
        g.fillStyle = 'rgba(138, 32, 32, 0.95)';
        g.font = `700 0.28px ${PAPER_SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.scale(1, -1);
        g.fillText('SECRET LAB', 0, 0);
        g.restore();

        // Small sub-caption + crimson wax dot
        g.save();
        g.fillStyle = 'rgba(36, 32, 28, 0.8)';
        g.font = `italic 600 0.14px ${PAPER_SERIF}`;
        g.textAlign = 'left';
        g.translate(-0.96, 0.34);
        g.scale(1, -1);
        g.fillText('O. E. SPENCER · SUB-LEVEL B', 0, 0);
        g.restore();

        g.fillStyle = PALETTE.crimson;
        g.beginPath();
        g.arc(0.88, 0.25, 0.13, 0, Math.PI * 2);
        g.fill();
      });
    },
  });
  secretLabCardPivot.add(secretLabCard);
  group.add(secretLabCardPivot);

  // 7. Architect's Drafting Plaque: "MASTERPIECE" (unfolds softly in Beat 2 start)
  const masterpieceCardPivot = new THREE.Group();
  masterpieceCardPivot.position.set(-4.2, 0.02, 5.45);
  masterpieceCardPivot.rotation.y = 0.22;
  const masterpieceCard = makeCard(P2shape.rect(2.4, 1.05), {
    paper,
    thickness: 0.055,
    edgeWidth: 0.038,
    seed: 57,
    back: 'kraft',
    paint: (P) => {
      P.fill(PALETTE.parchment);
      P.draw((g) => {
        g.strokeStyle = 'rgba(36, 32, 28, 0.6)';
        g.lineWidth = 0.028;
        g.strokeRect(-1.08, 0.08, 2.16, 0.89);

        g.save();
        g.fillStyle = PALETTE.ink;
        g.font = `700 0.21px ${PAPER_SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.translate(0, 0.66);
        g.scale(1, -1);
        g.fillText('TREVOR DESIGN', 0, 0);
        g.restore();

        g.save();
        g.fillStyle = PALETTE.inkSoft;
        g.font = `italic 600 0.15px ${PAPER_SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.translate(0, 0.34);
        g.scale(1, -1);
        g.fillText('A Mountain Masterpiece', 0, 0);
        g.restore();
      });
    },
  });
  masterpieceCardPivot.add(masterpieceCard);
  group.add(masterpieceCardPivot);

  return {
    group,
    leftFlapPivot,
    rightFlapPivot,
    tunnelsMat,
    labGlowMeshes,
    labPointLight,
    labPropsGroup,
    secretLabCardPivot,
    masterpieceCardPivot,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
