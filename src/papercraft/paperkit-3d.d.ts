import * as THREE from 'three';
import { PrintHelper } from './paperkit-2d';

export { FlapSpring, Spring, windSway } from './paper-motion';

export interface PaperTexSet {
  sheet: HTMLCanvasElement;
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  unitsPerTile: number;
}

export const PAPER_LIGHT: {
  wrap: { value: number };
  leak: { value: THREE.Color };
  trans: { value: number };
  transTint: { value: THREE.Color };
};

export function paperTextures(
  renderer: THREE.WebGLRenderer,
  opts?: {
    color?: string;
    seed?: number;
    size?: number;
    unitsPerTile?: number;
    normalStrength?: number;
    fibres?: number;
    mottle?: number;
  }
): PaperTexSet;

export function paperMaterial(opts?: {
  color?: string | number;
  map?: THREE.Texture | null;
  normalMap?: THREE.Texture | null;
  normalScale?: number;
  side?: THREE.Side;
  emissive?: string | number | null;
  emissiveIntensity?: number;
  vertexColors?: boolean;
  alphaTest?: number;
}): THREE.MeshLambertMaterial;

export function cloneMaterial<T extends THREE.Material>(m: T): T;
export function edgeColorFor(printColor: string, core?: string): string;

export function makeCard(
  pts: number[][],
  opts?: {
    paint?: ((P: PrintHelper) => void) | null;
    paper: PaperTexSet;
    thickness?: number;
    edgeWidth?: number;
    edgeColor?: string;
    ink?: string;
    keyline?: boolean;
    contact?: { amount: number; height: number; color?: string } | null;
    pxPerUnit?: number;
    backRes?: number;
    seed?: number;
    back?: 'kraft' | 'mirror' | ((P: PrintHelper) => void) | false;
    tone?: number;
    geomPts?: number[][] | null;
    materials?: THREE.Material[] | null;
    folds?: string[] | ((x0: number, y0: number, x1: number, y1: number) => boolean);
    rimLight?: [number, number];
    glowColor?: string;
    glow?: number;
    effects?: number;
    holes?: number[][][] | null;
  }
): THREE.Mesh;

export function crossCard(pts: number[][], opts?: Record<string, unknown>): THREE.Group;

export function enableSoftShadows(
  light: THREE.DirectionalLight,
  opts?: {
    softness?: number;
    maxPenumbra?: number;
    minPenumbra?: number;
    sheet?: number;
    blockerSamples?: number;
    filterSamples?: number;
  }
): boolean;

export function paperLights(
  scene: THREE.Scene,
  opts?: {
    key?: string;
    keyIntensity?: number;
    keyDir?: [number, number, number];
    fill?: string;
    fillIntensity?: number;
    fillDir?: [number, number, number];
    sky?: string;
    ground?: string;
    skyIntensity?: number;
    target?: THREE.Vector3;
    shadowExtent?: number;
    mapSize?: number;
    distance?: number;
  }
): { key: THREE.DirectionalLight; fill: THREE.DirectionalLight; sky: THREE.HemisphereLight };

export function fitShadow(
  lights: { key: THREE.DirectionalLight; fill: THREE.DirectionalLight; sky: THREE.HemisphereLight },
  center: THREE.Vector3
): void;

export const LENS_DEFAULTS: Record<string, unknown>;

export class PaperPost {
  o: Record<string, unknown>;
  focus: THREE.Vector3;
  bandScale?: number;
  magnify?: number;
  view: number;
  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    opts?: Record<string, unknown>
  );
  apply(): void;
  setSize(w: number, h: number): void;
  render(time?: number): void;
  dispose(): void;
}
