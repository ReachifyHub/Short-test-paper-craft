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
import {
  lerpMood,
  MOOD_DARK_END,
  MOOD_DAY,
  MOOD_DUSK,
  MOOD_LAB,
  MOOD_NIGHT,
  MoodState,
  PALETTE,
} from './palette';
import {
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  sampleFlapAt,
  smoothWindow,
} from '../story/timeline';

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

function deterministicFlicker(t: number, start: number, end: number, seedPhase: number): number {
  if (t < start) return 1;
  if (t >= end) return 0;
  const u = (t - start) / Math.max(0.001, end - start);
  const pulse =
    0.5 +
    0.32 * Math.sin(t * 28.0 + seedPhase) +
    0.18 * Math.cos(t * 53.0 + seedPhase * 1.7);
  const drop = 1 - smootherstep(0.18, 1.0, u);
  return clamp01(drop * (0.42 + 0.78 * clamp01(pulse)));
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
  const inLabShot = t >= 11.8 && t < 19.0;

  let mood: MoodState;
  if (t < 11.8) {
    mood = MOOD_DAY;
  } else if (t < 19.0) {
    const kLab = smootherstep(11.8, 12.25, t);
    mood = lerpMood(MOOD_DAY, MOOD_LAB, kLab);
  } else if (t < 24.0) {
    const kDusk = smootherstep(19.0, 23.6, t);
    mood = lerpMood(lerpMood(MOOD_DAY, MOOD_DUSK, 0.45), MOOD_DUSK, kDusk);
  } else if (t < 29.5) {
    const kNight = smootherstep(24.2, 28.4, t);
    mood = lerpMood(MOOD_DUSK, MOOD_NIGHT, kNight);
  } else if (t < 33.2) {
    mood = MOOD_NIGHT;
  } else {
    const kEnd = smootherstep(33.2, 36.2, t);
    mood = lerpMood(MOOD_NIGHT, MOOD_DARK_END, kEnd);
  }
  applyMood(res, scene, mood);

  for (const r of res.forest.ridges) {
    const p = sampleFlapAt(t, r.openAt, { size: r.size, jitter: r.jitter });
    r.pivot.rotation.x = FLAT_ROT * (1 - p) + r.restAngle * clamp01(p);
    r.pivot.visible = p > 0.002;
  }

  for (const pine of res.forest.pines) {
    const p = sampleFlapAt(t, pine.openAt, { size: pine.size, jitter: pine.jitter });
    const sway =
      p > 0.9
        ? windSway(t, pine.x, pine.z, { amp: pine.swayAmp, heroHeight: 1.75 }) *
          clamp01(p)
        : 0;
    pine.pivot.rotation.x = FLAT_ROT * (1 - p) + pine.restAngle * clamp01(p) - sway;
    pine.pivot.visible = p > 0.002;
  }

  const fogFadeIn = smootherstep(1.3, 2.8, t);
  const fogFadeOut = 1 - smootherstep(24.8, 26.2, t);
  for (const fog of res.forest.fogLayers) {
    fog.mesh.visible = !inLabShot && fogFadeIn > 0.01 && fogFadeOut > 0.01;
    fog.mesh.position.x = fog.baseX + Math.sin(t * fog.speed + fog.phase) * fog.amp;
    fog.mat.opacity = fog.baseOpacity * fogFadeIn * fogFadeOut;
  }

  const pRear = sampleFlapAt(t, 2.6, { size: 0.62, jitter: -0.2 });
  const pWest = sampleFlapAt(t, 2.78, { size: 0.56, jitter: 0.15 });
  const pEast = sampleFlapAt(t, 2.86, { size: 0.56, jitter: -0.15 });
  const pCenter = sampleFlapAt(t, 3.05, { size: 0.68, jitter: 0.05 });

  res.mansion.rearPivot.rotation.x = FLAT_ROT * (1 - pRear);
  res.mansion.westPivot.rotation.x = FLAT_ROT * (1 - pWest);
  res.mansion.eastPivot.rotation.x = FLAT_ROT * (1 - pEast);
  res.mansion.centerPivot.rotation.x = FLAT_ROT * (1 - pCenter);

  res.mansion.rearPivot.visible = pRear > 0.002;
  res.mansion.westPivot.visible = pWest > 0.002;
  res.mansion.eastPivot.visible = pEast > 0.002;
  res.mansion.centerPivot.visible = pCenter > 0.002;

  const pTerrace = sampleFlapAt(t, 3.25, { size: 0.3, jitter: 0 });
  res.mansion.cutawayDoorGroup.rotation.x = FLAT_ROT * (1 - pTerrace);
  res.mansion.cutawayDoorGroup.position.set(0, 0, 0);
  res.mansion.cutawayDoorGroup.visible = pTerrace > 0.002 && !inLabShot;

  const tunnelReveal = smootherstep(4.2, 6.2, t);
  const tunnelDimNight = 1 - 0.5 * smootherstep(26.5, 31.0, t);
  res.groundLab.tunnelsMat.opacity = (0.14 + 0.84 * tunnelReveal) * tunnelDimNight;
  res.groundLab.tunnelsMesh.visible = !inLabShot;

  const seamActive = t >= 3.35 && !inLabShot;
  for (const seam of res.mansion.tunnelSeamMeshes) {
    seam.visible = seamActive;
  }
  const seamGlow = smoothWindow(t, 4.25, 5.1, 8.6, 9.2);
  setMeshListGlow(res.mansion.tunnelSeamMeshes, 1.95 * seamGlow);

  res.groundLab.pitCoverMesh.visible = !inLabShot;
  res.groundLab.labCutawayGroup.visible = inLabShot;

  if (inLabShot) {
    const labFadeIn = smootherstep(11.85, 12.45, t);
    const stripHum = 0.88 + 0.12 * Math.sin(t * 37.0) * Math.cos(t * 11.3);
    const vatPulse = 0.9 + 0.1 * Math.sin(t * 2.6 + 0.4);
    res.groundLab.labPointLight.intensity = 6.8 * labFadeIn * stripHum;
    res.groundLab.labBackLight.intensity = 4.2 * labFadeIn * vatPulse;
    setMeshListGlow(res.groundLab.labStripMeshes, 1.95 * labFadeIn * stripHum);
    setMeshListGlow(res.groundLab.labGlowMeshes, 0.88 * labFadeIn * vatPulse);
  } else {
    res.groundLab.labPointLight.intensity = 0;
    res.groundLab.labBackLight.intensity = 0;
    setMeshListGlow(res.groundLab.labStripMeshes, 0);
    setMeshListGlow(res.groundLab.labGlowMeshes, 0);
  }

  const pTrevor = t >= 18.85 ? sampleFlapAt(t, 18.85, { size: 0.34, jitter: 0.05 }) : 0;
  res.traps.trevorFoldPivot.rotation.x = FLAT_ROT * (1 - pTrevor);
  res.traps.trevorGroup.visible = pTrevor > 0.002 && !inLabShot;

  const trevorWalk = easeInOutCubic(clamp01((t - 19.1) / 4.8));
  res.traps.trevorGroup.position.z = 4.22 - 2.27 * trevorWalk;

  for (const mw of res.traps.mazeWalls) {
    const p = sampleFlapAt(t, mw.openAt, { size: 0.34, jitter: 0.08 });
    mw.pivot.rotation.x = FLAT_ROT * (1 - p);
    mw.pivot.visible = p > 0.002 && !inLabShot;
  }

  for (const seal of res.traps.exitSeals) {
    const p = sampleFlapAt(t, seal.openAt, { size: 0.25, jitter: -0.1 });
    seal.pivot.rotation.x = FLAT_ROT * (1 - p);
    seal.pivot.visible = p > 0.002 && !inLabShot;
  }

  const dayGlow = inLabShot ? 0.0 : 0.16;
  const duskIgnite = smootherstep(24.6, 27.2, t);
  const startFlutter =
    t >= 24.6 && t < 26.2 ? 0.72 + 0.28 * Math.sin(t * 23.0 + 1.1) : 1.0;
  const warmAmber = 2.05 * duskIgnite * startFlutter;

  const dimEast = deterministicFlicker(t, 32.0, 32.75, 0.7);
  const dimWest = deterministicFlicker(t, 32.75, 33.55, 2.1);
  const dimCenter = deterministicFlicker(t, 33.55, 34.45, 3.8);
  const dimDoor =
    t < 34.55
      ? 1.0
      : t < 35.95
        ? deterministicFlicker(t, 34.55, 35.95, 5.2) * 0.92 +
          0.16 * (1 - smootherstep(35.3, 36.05, t))
        : 0.0;

  setMeshListGlow(res.mansion.windowGroups.eastUpper, (dayGlow + warmAmber) * dimEast);
  setMeshListGlow(res.mansion.windowGroups.westUpper, (dayGlow + warmAmber) * dimWest);
  setMeshListGlow(
    res.mansion.windowGroups.centerUpper,
    (dayGlow + warmAmber) * dimCenter
  );
  setMeshListGlow(
    res.mansion.windowGroups.foyerDoor,
    (dayGlow + warmAmber * 1.1) * dimDoor
  );

  const porchGlow = duskIgnite * dimDoor;
  res.mansion.porchLight.intensity = 4.6 * porchGlow;

  const aspect = width / Math.max(1, height);
  const isPortrait = aspect < 0.85;
  const portSpread = isPortrait ? 1.32 : aspect < 1.15 ? 1.14 : 1.0;

  let camX = 0;
  let camY = 4;
  let camZ = 12;
  let tx = 0;
  let ty = 1.0;
  let tz = 0.6;
  let focusX = 0;
  let focusY = 1.0;
  let focusZ = 0.6;

  if (t < 4.2) {
    // SHOT 1: Low skim across MAIN FOYER / WEST WING pushing forward & tilting up
    const k = easeInOutCubic(clamp01(t / 4.2));
    camX = (-2.9 + 1.75 * k) * (isPortrait ? 0.85 : 1.0);
    camY = 1.05 + 1.35 * k;
    camZ = (11.6 - 2.6 * k) * portSpread;
    tx = -1.2 + 1.1 * k;
    ty = 0.45 + 1.25 * k;
    tz = 1.0 - 0.55 * k;
    focusX = tx;
    focusY = ty;
    focusZ = tz;
  } else if (t < 9.0) {
    // SHOT 2: Smooth lateral tracking dolly across front/side edge
    const k = easeInOutCubic(clamp01((t - 4.2) / 4.8));
    camX = (-5.6 + 10.6 * k) * (isPortrait ? 0.9 : 1.0);
    camY = 2.45 + 0.35 * Math.sin(k * Math.PI);
    camZ = (7.45 - 0.55 * k) * portSpread;
    tx = -1.1 + 2.2 * k;
    ty = 0.85 + 0.1 * k;
    tz = 1.15;
    focusX = tx;
    focusY = 0.55;
    focusZ = 1.3;
  } else if (t < 11.8) {
    // SHOT 3: Hard cut to low heroic angle looking UP at towering mansion entrance
    const k = easeOutCubic(clamp01((t - 9.0) / 2.8));
    camX = (0.72 - 0.42 * k) * (isPortrait ? 0.85 : 1.0);
    camY = 0.96 + 0.22 * k;
    camZ = (6.35 - 1.35 * k) * (isPortrait ? 1.22 : 1.0);
    tx = 0.0;
    ty = 2.35 + 0.35 * k;
    tz = 0.45;
    focusX = 0.0;
    focusY = 1.85;
    focusZ = 0.5;
  } else if (t < 19.0) {
    // SHOT 4: Vertical plunge straight down past foundation rim into wide eye-level subterranean lab
    const plungeK = easeOutCubic(clamp01((t - 11.8) / 1.45));
    const creepK = easeInOutCubic(clamp01((t - 12.8) / 6.2));
    camX = -0.62 + 0.88 * creepK;
    camY = 0.72 - 1.94 * plungeK - 0.14 * creepK;
    camZ = (isPortrait ? 5.32 : 5.25) - 0.15 * plungeK - 0.92 * creepK;
    tx = 0.0;
    ty = 0.05 - 1.42 * plungeK - 0.05 * creepK;
    tz = 1.85 - 0.13 * creepK;
    focusX = 0.0;
    focusY = -1.38;
    focusZ = 1.72;
  } else if (t < 24.0) {
    // SHOT 5: Hard cut back to ground in dusk, low behind-the-shoulder 3/4 tracking Trevor
    const k = easeInOutCubic(clamp01((t - 19.0) / 5.0));
    const trZ = res.traps.trevorGroup.position.z;
    camX = (1.58 - 0.35 * k) * (isPortrait ? 0.92 : 1.0);
    camY = 1.24 - 0.12 * k;
    camZ = trZ + (2.45 - 0.35 * k) * (isPortrait ? 1.18 : 1.0);
    tx = 0.0;
    ty = 1.65 + 0.25 * k;
    tz = 0.45;
    focusX = 0.0;
    focusY = 0.75;
    focusZ = trZ;
  } else if (t < 29.5) {
    // SHOT 6: Claustrophobic low 3/4 eye-level angle hovering behind Trevor as tomb walls slam shut
    const k = easeInOutCubic(clamp01((t - 24.0) / 5.5));
    const trZ = res.traps.trevorGroup.position.z;
    camX = -1.58 + 0.22 * k;
    camY = 1.14 - 0.08 * k;
    camZ = trZ + (2.25 - 0.35 * k) * (isPortrait ? 1.12 : 1.0);
    tx = 0.32;
    ty = 1.08 + 0.08 * k;
    tz = 0.88;
    focusX = 0.0;
    focusY = 0.72;
    focusZ = trZ - 0.35;
  } else {
    // SHOT 7: Smooth vertical crane pull-back rising out of sealed tomb to reveal 4-wall maze
    const k = easeOutCubic(clamp01((t - 29.5) / 4.4));
    const tail = clamp01((t - 33.9) / 2.7);
    camX = -1.36 + 2.02 * k + 0.14 * tail;
    camY = 1.12 + 7.6 * k + 1.15 * tail;
    camZ = (3.85 + 5.75 * k + 0.85 * tail) * (isPortrait ? 1.28 : 1.0);
    tx = 0.0;
    ty = 1.1 - 0.55 * k;
    tz = 1.0 + 1.2 * k;
    focusX = 0.0;
    focusY = 0.55;
    focusZ = 2.15;
  }

  const breathAmp = t > 33.8 ? 0.01 : inLabShot ? 0.022 : 0.035;
  const bx = Math.sin(t * 0.65) * breathAmp;
  const by = Math.sin(t * 0.85 + 1.1) * breathAmp * 0.55;

  camera.up.set(0, 1, 0);
  camera.position.set(camX + bx, camY + by, camZ);
  _camTarget.set(tx, ty, tz);
  camera.lookAt(_camTarget);
  res.post.focus.set(focusX, focusY, focusZ);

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
      focusBand: 0.36,
      ramp: 0.4,
      maxBlur: isSoftwareGl ? 7 : 10,
      nearGain: 1.1,
      farGain: 0.9,
      depthWeight: 0.7,
      ao: 1.08,
      aoRadius: 1.35,
      aoBias: 0.07,
      edgeLine: 0.26,
      edgeLineColor: '#8d7d66',
      grain: 0.015,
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
      resources.forest.dispose();
      resources.paper.map.dispose();
      resources.paper.normalMap.dispose();
      resources.post.dispose();
    };
  }, [resources, scene]);

  useLayoutEffect(() => {
    const w = Math.max(2, Math.round(width));
    const h = Math.max(2, Math.round(height));
    const aspect = w / h;
    const perspCam = camera as THREE.PerspectiveCamera;

    const baseFov = aspect < 0.85 ? 45 : aspect < 1.15 ? 40 : 36;
    const targetFov = t >= 11.8 && t < 19.0 ? baseFov + 12 : baseFov;
    if (
      perspCam.fov !== targetFov ||
      Math.abs(perspCam.aspect - aspect) > 1e-4 ||
      perspCam.near !== 0.25 ||
      perspCam.far !== 160
    ) {
      perspCam.fov = targetFov;
      perspCam.aspect = aspect;
      perspCam.near = 0.25;
      perspCam.far = 160;
      perspCam.updateProjectionMatrix();
    }

    if (lastSizeRef.current.w !== w || lastSizeRef.current.h !== h) {
      lastSizeRef.current = { w, h };
      resources.post.setSize(w, h);
    }

    const fov169 = THREE.MathUtils.degToRad(36);
    const fovCur = THREE.MathUtils.degToRad(perspCam.fov);
    resources.post.bandScale =
      aspect < 1 ? Math.tan(fov169 / 2) / Math.tan(fovCur / 2) : 1;
    resources.post.magnify = aspect < 1 ? 0.9 : 1;

    evaluateDioramaAtTime(resources, scene, perspCam, t, w, h);
    latestTimeRef.current = t;
    invalidate();
  }, [t, width, height, resources, scene, camera, invalidate]);

  useFrame(() => {
    resources.post.render(latestTimeRef.current);
  }, 1);

  return null;
}
