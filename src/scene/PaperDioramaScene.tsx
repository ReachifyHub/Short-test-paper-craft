import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  enableSoftShadows,
  fitShadow,
  LENS_DEFAULTS,
  PAPER_LIGHT,
  paperLights,
  PaperPost,
  paperTextures,
  PaperTexSet,
} from '../papercraft/paperkit-3d.js';
import { smootherstep, windSway } from '../papercraft/paper-motion.js';
import {
  buildBlueprintGroundAndLab,
  BlueprintGroundHandle,
} from './blueprintGround';
import { buildSpencerMansion, MansionHandle } from './mansionModel';
import { buildForestAndMountains, ForestAndMountainsHandle } from './forestAndMountains';
import { buildTrapsAndStandee, TrapsAndStandeeHandle } from './trapsAndStandee';
import { lerpMood, MOOD_DAY, MOOD_DUSK, MOOD_NIGHT, MoodState, PALETTE } from './palette';
import { clamp01, easeInOutCubic, sampleFlapAt, smoothWindow } from '../story/timeline';

const FLAT_ROT = -Math.PI / 2 + 0.015;
const _camTarget = new THREE.Vector3();
const _keyDir = new THREE.Vector3();

function detectSoftwareGlFromRenderer(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|SwANGLE/i.test(gpu);
  } catch {
    return false;
  }
}

function setMeshListGlow(meshes: THREE.Mesh[], intensity: number) {
  for (const m of meshes) {
    const fn = m.userData?.setGlow as ((v: number) => void) | undefined;
    if (fn) fn(intensity);
  }
}

interface StageResources {
  isSoftwareGl: boolean;
  paper: PaperTexSet;
  lights: {
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    sky: THREE.HemisphereLight;
  };
  groundLab: BlueprintGroundHandle;
  mansion: MansionHandle;
  forest: ForestAndMountainsHandle;
  traps: TrapsAndStandeeHandle;
  bgColor: THREE.Color;
  post: PaperPost;
}

function applyMood(res: StageResources, scene: THREE.Scene, m: MoodState) {
  res.lights.key.color.set(m.keyColor);
  res.lights.key.intensity = m.keyIntensity;
  _keyDir.set(m.keyDir[0], m.keyDir[1], m.keyDir[2]).normalize();
  res.lights.key.position
    .copy(res.lights.key.target.position)
    .addScaledVector(_keyDir, 56);

  res.lights.fill.color.set(m.fillColor);
  res.lights.fill.intensity = m.fillIntensity;
  res.lights.sky.color.set(m.skyColor);
  res.lights.sky.groundColor.set(m.groundColor);
  res.lights.sky.intensity = m.skyIntensity;

  PAPER_LIGHT.wrap.value = m.wrap;
  PAPER_LIGHT.leak.value.set(m.leakColor);
  PAPER_LIGHT.trans.value = m.trans;
  PAPER_LIGHT.transTint.value.set(m.transTint);

  res.bgColor.set(m.bgColor);
  scene.background = res.bgColor;

  const o = res.post.o;
  o.exposure = m.exposure;
  o.contrast = m.contrast;
  o.saturation = m.saturation;
  o.tint = m.tint;
  o.shadowTint = m.shadowTint;
  o.shadowLift = m.shadowLift;
  o.haze = m.hazeColor;
  o.hazeStart = m.hazeStart;
  o.hazeEnd = m.hazeEnd;
  o.hazeAmount = m.hazeAmount;
  o.vignette = m.vignette;
  o.vignetteColor = m.vignetteColor;
  o.aoTint = m.aoTint;
  res.post.apply();
}

function evaluateDioramaAtTime(
  res: StageResources,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  t: number,
  width: number,
  height: number
) {
  // ---------------------------------------------------------------------------
  // 1. BEAT-ALIGNED LIGHTING TRANSITION (Day -> Dusk -> Deep Twilight/Night)
  // ---------------------------------------------------------------------------
  let mood: MoodState;
  if (t < 26.2) {
    mood = MOOD_DAY;
  } else if (t < 27.8) {
    const k = smootherstep(26.2, 27.8, t);
    mood = lerpMood(MOOD_DAY, MOOD_DUSK, k);
  } else if (t < 29.6) {
    const k = smootherstep(27.8, 29.6, t);
    mood = lerpMood(MOOD_DUSK, MOOD_NIGHT, k);
  } else {
    mood = MOOD_NIGHT;
  }
  applyMood(res, scene, mood);

  // ---------------------------------------------------------------------------
  // 2. BEAT 1: MOUNTAIN RIDGES, STAGGERED PINES, MANSION, TUNNEL INK LINES
  // ---------------------------------------------------------------------------
  for (const r of res.forest.ridges) {
    const p = sampleFlapAt(t, r.openAt, { size: r.size, jitter: r.jitter });
    r.pivot.rotation.x = FLAT_ROT * (1 - p) + r.restAngle * clamp01(p);
    r.pivot.visible = p > 0.002;
  }

  for (const pine of res.forest.pines) {
    const p = sampleFlapAt(t, pine.openAt, { size: pine.size, jitter: pine.jitter });
    const sway =
      p > 0.9
        ? windSway(t, pine.x, pine.z, { amp: pine.swayAmp, heroHeight: 1.65 }) *
          clamp01(p)
        : 0;
    pine.pivot.rotation.x = FLAT_ROT * (1 - p) + pine.restAngle * clamp01(p) - sway;
    pine.pivot.visible = p > 0.002;
  }

  // Mansion staggered unfolding (2.82s - 3.6s)
  const pRear = sampleFlapAt(t, 2.82, { size: 0.62, jitter: -0.2 });
  const pWest = sampleFlapAt(t, 3.0, { size: 0.56, jitter: 0.15 });
  const pEast = sampleFlapAt(t, 3.06, { size: 0.56, jitter: -0.15 });
  const pCenter = sampleFlapAt(t, 3.22, { size: 0.68, jitter: 0.05 });

  res.mansion.rearPivot.rotation.x = FLAT_ROT * (1 - pRear);
  res.mansion.westPivot.rotation.x = FLAT_ROT * (1 - pWest);
  res.mansion.eastPivot.rotation.x = FLAT_ROT * (1 - pEast);
  res.mansion.centerPivot.rotation.x = FLAT_ROT * (1 - pCenter);

  res.mansion.rearPivot.visible = pRear > 0.002;
  res.mansion.westPivot.visible = pWest > 0.002;
  res.mansion.eastPivot.visible = pEast > 0.002;
  res.mansion.centerPivot.visible = pCenter > 0.002;

  // Front terrace balustrade: unfolds at 3.40s, slides smoothly right during Beat 2 Lab reveal
  const pTerrace = sampleFlapAt(t, 3.4, { size: 0.3, jitter: 0 });
  const slideAside = smoothWindow(t, 14.3, 15.2, 19.0, 20.0);
  res.mansion.cutawayDoorGroup.rotation.x = FLAT_ROT * (1 - pTerrace);
  res.mansion.cutawayDoorGroup.position.x = 3.25 * slideAside;
  res.mansion.cutawayDoorGroup.position.y = 0.02 * slideAside;
  res.mansion.cutawayDoorGroup.visible = pTerrace > 0.002;

  // Hidden passages & underground tunnels dashed ink lines (reveal 4.5s -> 7.6s)
  const tunnelReveal = smootherstep(4.5, 7.6, t);
  const tunnelDimNight = 1 - 0.35 * smootherstep(27.0, 30.0, t);
  res.groundLab.tunnelsMat.opacity = (0.12 + 0.84 * tunnelReveal) * tunnelDimNight;

  // Beat 1 callout card ("HIDDEN PASSAGES")
  const pPassTag = sampleFlapAt(t, 5.2, { size: 0.32, closeAt: 13.6 });
  res.forest.passagesTagPivot.rotation.x = FLAT_ROT * (1 - pPassTag);
  res.forest.passagesTagPivot.visible = pPassTag > 0.002;

  // ---------------------------------------------------------------------------
  // 3. BEAT 2: "MASTERPIECE" PLAQUE -> FLOOR FLAPS OPEN -> SECRET LAB REVEAL
  // ---------------------------------------------------------------------------
  const pMaster = sampleFlapAt(t, 10.4, { size: 0.32, closeAt: 13.95 });
  res.groundLab.masterpieceCardPivot.rotation.x = FLAT_ROT * (1 - pMaster);
  res.groundLab.masterpieceCardPivot.visible = pMaster > 0.002;

  // Gatefold floor flaps hinge open outward (14.30s -> 19.15s)
  const flapL = sampleFlapAt(t, 14.3, { size: 0.52, jitter: -0.1, closeAt: 19.15 });
  const flapR = sampleFlapAt(t, 14.38, { size: 0.52, jitter: 0.1, closeAt: 19.22 });
  const maxFlapAngle = (114 * Math.PI) / 180;
  res.groundLab.leftFlapPivot.rotation.z = maxFlapAngle * flapL;
  res.groundLab.rightFlapPivot.rotation.z = -maxFlapAngle * flapR;

  // Lab glow & sterile interior illumination
  const labOpen = smoothWindow(t, 14.35, 15.2, 18.9, 19.9);
  const labRise = easeInOutCubic(smoothWindow(t, 14.5, 15.4, 18.9, 19.7));
  res.groundLab.labPropsGroup.position.y = -1.86 + -0.28 * (1 - labRise);
  res.groundLab.labPointLight.intensity = 4.6 * labOpen;
  setMeshListGlow(res.groundLab.labGlowMeshes, 1.55 * labOpen);

  // Stamped "SECRET LAB" dossier card
  const pLabCard = sampleFlapAt(t, 15.55, { size: 0.34, closeAt: 19.1 });
  res.groundLab.secretLabCardPivot.rotation.x = FLAT_ROT * (1 - pLabCard);
  res.groundLab.secretLabCardPivot.visible = pLabCard > 0.002;

  // ---------------------------------------------------------------------------
  // 4. BEAT 3: GEORGE TREVOR STANDEE -> SEALED EXITS & DUSK/NIGHT TRANSITION
  // ---------------------------------------------------------------------------
  const pTrevor = sampleFlapAt(t, 24.05, { size: 0.4, jitter: 0.05 });
  res.traps.trevorFoldPivot.rotation.x = FLAT_ROT * (1 - pTrevor);
  res.traps.trevorGroup.visible = pTrevor > 0.002;

  // Trevor slides calmly from courtyard threshold (z=5.65) into courtyard center (z=2.65)
  const trevorWalk = easeInOutCubic(clamp01((t - 24.65) / 2.2));
  res.traps.trevorGroup.position.z = 5.65 - 3.0 * trevorWalk;

  const pTrevorTag = sampleFlapAt(t, 24.3, { size: 0.3, closeAt: 27.15 });
  res.traps.trevorCardPivot.rotation.x = FLAT_ROT * (1 - pTrevorTag);
  res.traps.trevorCardPivot.visible = pTrevorTag > 0.002;

  // Folding paper maze walls & crimson wax-seal strips snap shut around him
  for (const mw of res.traps.mazeWalls) {
    const p = sampleFlapAt(t, mw.openAt, { size: 0.38, jitter: 0.1 });
    mw.pivot.rotation.x = FLAT_ROT * (1 - p);
    mw.pivot.visible = p > 0.002;
  }

  for (const seal of res.traps.exitSeals) {
    const p = sampleFlapAt(t, seal.openAt, { size: 0.28, jitter: -0.15 });
    seal.pivot.rotation.x = FLAT_ROT * (1 - p);
    seal.pivot.visible = p > 0.002;
  }

  // ---------------------------------------------------------------------------
  // 5. GOLDEN CUTOUT WINDOWS (DAYLIGHT -> BEAT 3 IGNITION -> BEAT 4 EXTINGUISH)
  // ---------------------------------------------------------------------------
  const dayGlow = 0.2;
  const duskBoost = 3.1 * smootherstep(26.5, 28.8, t);

  const dimEast = 1 - smootherstep(33.2, 33.85, t);
  const dimWest = 1 - smootherstep(33.8, 34.4, t);
  const dimCenter = 1 - smootherstep(34.35, 34.95, t);
  const dimDoor = 1 - 0.93 * smootherstep(34.75, 35.45, t);

  setMeshListGlow(res.mansion.windowGroups.eastUpper, (dayGlow + duskBoost) * dimEast);
  setMeshListGlow(res.mansion.windowGroups.westUpper, (dayGlow + duskBoost) * dimWest);
  setMeshListGlow(
    res.mansion.windowGroups.centerUpper,
    (dayGlow + duskBoost) * dimCenter
  );
  setMeshListGlow(
    res.mansion.windowGroups.foyerDoor,
    (dayGlow + duskBoost * 1.15) * dimDoor
  );

  const porchGlow =
    smootherstep(26.6, 28.8, t) * (1 - 0.92 * smootherstep(34.0, 35.5, t));
  res.mansion.porchLight.intensity = 4.2 * porchGlow;

  // ---------------------------------------------------------------------------
  // 6. DETERMINISTIC CAMERA TABLEAUS (CALM HOLDS + MEASURED BEAT TRANSITIONS)
  // ---------------------------------------------------------------------------
  let azim = -0.1;
  let pitchDeg = 42;
  let dist = 20.0;
  let tx = 0;
  let ty = 0.9;
  let tz = 0.8;

  if (t < 9.45) {
    const k1 = easeInOutCubic(clamp01(t / 3.8));
    const kHold = clamp01((t - 3.8) / 5.65);
    azim = -0.14 + 0.08 * k1 + 0.02 * kHold;
    pitchDeg = 48 - 10 * k1 - 1.5 * kHold;
    dist = 22.0 - 2.0 * k1 - 0.6 * kHold;
    ty = 0.55 + 0.55 * k1;
    tz = 0.7 - 0.2 * k1;
  } else if (t < 19.0) {
    if (t < 14.0) {
      const k = easeInOutCubic(clamp01((t - 9.45) / 3.2));
      azim = -0.04 + 0.08 * k;
      pitchDeg = 36.5 - 4.0 * k;
      dist = 19.4 - 2.4 * k;
      ty = 1.1 + 0.25 * k;
      tz = 0.5 + 0.4 * k;
    } else {
      const k = easeInOutCubic(clamp01((t - 14.0) / 1.8));
      azim = 0.04 + 0.03 * clamp01((t - 15.8) / 3.2);
      pitchDeg = 32.5 + 11.5 * k;
      dist = 17.0 - 1.2 * k;
      ty = 1.35 - 1.5 * k;
      tz = 0.9 + 1.95 * k;
    }
  } else if (t < 29.6) {
    if (t < 24.0) {
      const k = easeInOutCubic(clamp01((t - 19.0) / 2.2));
      azim = 0.07 - 0.16 * k;
      pitchDeg = 44.0 - 8.5 * k;
      dist = 15.8 + 1.4 * k;
      ty = -0.15 + 1.15 * k;
      tz = 2.85 - 0.65 * k;
    } else {
      const k = easeInOutCubic(clamp01((t - 24.0) / 3.8));
      azim = -0.09 + 0.04 * k;
      pitchDeg = 35.5 + 2.5 * k;
      dist = 17.2 + 0.6 * k;
      ty = 1.0 - 0.15 * k;
      tz = 2.2 + 0.15 * k;
    }
  } else {
    const k = easeInOutCubic(clamp01((t - 29.6) / 3.8));
    azim = -0.05 + 0.13 * k;
    pitchDeg = 38.0 + 13.0 * k;
    dist = 17.8 + 4.4 * k;
    ty = 0.85 - 0.25 * k;
    tz = 2.35 - 0.4 * k;
  }

  const driftAmp = t > 33.4 ? 0.02 : 0.06;
  const bx = Math.sin(t * 0.42) * driftAmp;
  const by = Math.sin(t * 0.58 + 0.9) * driftAmp * 0.5;

  const aspect = width / Math.max(1, height);
  const aspectDistMul = aspect < 0.85 ? 1.54 : aspect < 1.15 ? 1.24 : 1.0;
  const finalDist = dist * aspectDistMul;

  const pitchRad = (pitchDeg * Math.PI) / 180;
  const horiz = finalDist * Math.cos(pitchRad);

  camera.position.set(
    tx + Math.sin(azim) * horiz + bx,
    ty + finalDist * Math.sin(pitchRad) + by,
    tz + Math.cos(azim) * horiz
  );
  _camTarget.set(tx, ty, tz);
  camera.lookAt(_camTarget);
  res.post.focus.copy(_camTarget);

  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  fitShadow(res.lights, _camTarget);
}

export interface PaperDioramaSceneProps {
  t: number;
  width: number;
  height: number;
}

export function PaperDioramaScene({ t, width, height }: PaperDioramaSceneProps) {
  const { gl, scene, camera, invalidate } = useThree();
  const latestTimeRef = useRef(t);
  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  // Synchronously initialize all scene geometries, paper shaders, lights & post chain
  // inside useMemo() so Frame 0 is fully populated before <ThreeCanvas> fires onCreated.
  const resources = useMemo<StageResources>(() => {
    const isSoftwareGl = detectSoftwareGlFromRenderer(gl);

    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.BasicShadowMap;

    const bgColor = new THREE.Color(MOOD_DAY.bgColor);
    scene.background = bgColor;

    const paper = paperTextures(gl, {
      color: PALETTE.parchment,
      seed: 11,
      size: 512,
      unitsPerTile: 6.5,
      normalStrength: 2.3,
      fibres: 1.1,
      mottle: 0.06,
    });

    const lights = paperLights(scene, {
      key: MOOD_DAY.keyColor,
      keyIntensity: MOOD_DAY.keyIntensity,
      keyDir: MOOD_DAY.keyDir,
      fill: MOOD_DAY.fillColor,
      fillIntensity: MOOD_DAY.fillIntensity,
      sky: MOOD_DAY.skyColor,
      ground: MOOD_DAY.groundColor,
      skyIntensity: MOOD_DAY.skyIntensity,
      target: new THREE.Vector3(0, 0.5, 1.0),
      shadowExtent: 20,
      mapSize: isSoftwareGl ? 1024 : 2048,
      distance: 56,
    });

    enableSoftShadows(lights.key, {
      softness: 0.24,
      maxPenumbra: 1.0,
      minPenumbra: 0.02,
      sheet: 0.25,
      blockerSamples: isSoftwareGl ? 8 : 16,
      filterSamples: isSoftwareGl ? 12 : 24,
    });

    const groundLab = buildBlueprintGroundAndLab(gl, paper);
    const mansion = buildSpencerMansion(paper);
    const forest = buildForestAndMountains(paper);
    const traps = buildTrapsAndStandee(paper);

    scene.add(groundLab.group, mansion.group, forest.group, traps.group);

    const perspCam = camera as THREE.PerspectiveCamera;
    const post = new PaperPost(gl, scene, perspCam, {
      ...LENS_DEFAULTS,
      samples: isSoftwareGl ? 0 : 4,
      taps: isSoftwareGl ? 16 : 36,
      focusBand: 0.34,
      ramp: 0.38,
      maxBlur: isSoftwareGl ? 8 : 11,
      nearGain: 1.2,
      farGain: 0.9,
      depthWeight: 0.72,
      ao: 1.05,
      aoRadius: 1.35,
      aoBias: 0.07,
      edgeLine: 0.28,
      edgeLineColor: '#9b8c74',
      grain: 0.014,
      chroma: 0.4,
      sharpen: 0.35,
      greenDesat: 0.14,
    });

    return {
      isSoftwareGl,
      paper,
      lights,
      groundLab,
      mansion,
      forest,
      traps,
      bgColor,
      post,
    };
  }, [gl, scene, camera]);

  // Clean up GPU resources only on unmount
  useEffect(() => {
    return () => {
      scene.remove(
        resources.groundLab.group,
        resources.mansion.group,
        resources.forest.group,
        resources.traps.group,
        resources.lights.key,
        resources.lights.key.target,
        resources.lights.fill,
        resources.lights.fill.target,
        resources.lights.sky
      );
      resources.groundLab.dispose();
      resources.paper.map.dispose();
      resources.paper.normalMap.dispose();
      resources.post.dispose();
    };
  }, [resources, scene]);

  // Update camera projection, diorama poses, lighting, and world matrices in useLayoutEffect
  // BEFORE <ThreeCanvas>'s internal useEffect advances WebGL for this frame.
  useLayoutEffect(() => {
    const w = Math.max(2, Math.round(width));
    const h = Math.max(2, Math.round(height));
    const aspect = w / h;
    const perspCam = camera as THREE.PerspectiveCamera;

    const targetFov = aspect < 0.85 ? 43 : aspect < 1.15 ? 38 : 34;
    if (
      perspCam.fov !== targetFov ||
      Math.abs(perspCam.aspect - aspect) > 1e-4 ||
      perspCam.near !== 0.5 ||
      perspCam.far !== 160
    ) {
      perspCam.fov = targetFov;
      perspCam.aspect = aspect;
      perspCam.near = 0.5;
      perspCam.far = 160;
      perspCam.updateProjectionMatrix();
    }

    if (lastSizeRef.current.w !== w || lastSizeRef.current.h !== h) {
      lastSizeRef.current = { w, h };
      resources.post.setSize(w, h);
    }

    const fov169 = THREE.MathUtils.degToRad(34);
    const fovCur = THREE.MathUtils.degToRad(perspCam.fov);
    resources.post.bandScale =
      aspect < 1 ? Math.tan(fov169 / 2) / Math.tan(fovCur / 2) : 1;
    resources.post.magnify = aspect < 1 ? 0.88 : 1;

    evaluateDioramaAtTime(resources, scene, perspCam, t, w, h);
    latestTimeRef.current = t;
    invalidate();
  }, [t, width, height, resources, scene, camera, invalidate]);

  // Take over R3F render pass (priority 1) strictly to execute the PaperPost DOF + ACES grade chain
  // whenever <ThreeCanvas> advances or invalidates. Zero state updates or time accumulation here.
  useFrame(() => {
    resources.post.render(latestTimeRef.current);
  }, 1);

  return null;
}
