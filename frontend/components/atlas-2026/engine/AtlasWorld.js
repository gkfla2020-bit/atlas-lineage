// ATLAS Lineage · 2026 NOW — the 3D world (vanilla three.js, framework-agnostic).
// Used by the React component (Atlas2026.jsx) and by the design-canvas prototype.
// Heights, sizes and positions are layout only. They never encode revenue, rank or value.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PATHS, GROUPS, US, US_EVENTS, t as strings, dateToDecimal, groupById, hoverText,
} from '../data/lineage';
import { usIslandLayout, builtAt } from '@/lib/world3d/us-buildings';

/* ───────────────────────── tokens (mirrored in DESIGN-SPEC.md) ───────────────────────── */

export const PALETTE = {
  night: '#05080f', horizon: '#0b1526', sea: '#060b16',
  cyan: '#3ee8ff', blue: '#4d7cff', amber: '#ffb000', lavender: '#b7a6ff', red: '#e0766b', grey: '#8a94a6', paper: '#efe6d2',
  towerDim: '#1b2537', plate: '#0a1222', glassEdge: '#5b7db3', ink: '#e8eef7', ink2: '#a9b5c8',
};
const STATE_COLOR = { still: PALETTE.cyan, last: PALETTE.lavender, ended: PALETTE.red, gap: PALETTE.grey, us: PALETTE.paper };

export const T_SURFACE = 2026 + 11 / 12; // "today" = end of Nov 2026; the surface plane
export const T_CHAMBER_TOP = 1998 + 2.6 / 3; // where lines leave the chamber

export const BANDS = [
  { key: 'y1998', from: 1998, to: 1999, y0: -20, y1: -17 },
  { key: 'y1999', from: 1999, to: 2000, y0: -17, y1: -14.5 },
  { key: 'y2000', from: 2000, to: 2001, y0: -14.5, y1: -9.5 },
  { key: 'y2026', from: 2001, to: T_SURFACE, y0: -9.5, y1: 0 },
];
export const BLOCK = { w: 58, d: 42, bottom: -20 };
const SEA_Y = -24;
export const BASE_FOV = 40;
const CHAMBER = { x: 0, y: -18.6, z: 0, r: 2.7, h: 2.4 };
const BUNDLE_R = 0.85;
const FAN = { t0: 2000.0, len: 1.6 };
export const US_CENTER = new THREE.Vector3(54, 0, -14); // a second island behind-right of the city, same ground level, across the sea

// Camera presets: a viewing direction, a look-at point and the points that must fit on screen.
// The distance (and a small lateral shift) is solved per viewport so presets frame well at any aspect.
export const CAMERAS = {
  world: { dir: [-0.45, 0.4, 0.8], target: [4, 2, 0] },
  groups: { dir: [-0.54, 0.56, 0.63], target: [0, 0, 1] },
  underground: { dir: [-0.62, 0.06, 0.78], target: [0, -9, 0] },
  us: { dir: [-0.5, 0.72, 0.5], target: [0, 0, 0] }, // relative to the island; filled in below
};
export const MOTION = {
  presetMs: 760, focusMs: 820, insetMs: 420, yearTweenMs: 450, labelFadeMs: 200,
  idleDriftDegPerSec: 2.1, playYearsPerSec: { early: 1.1, late: 3.4 }, reducedPlayStepMs: 700,
  // Cinema (Watch only): a slower flight on an arc, then while the card holds a slow orbit and push-in, like a documentary camera.
  cinemaFlightMs: 1900, cinemaPullBackMs: 2600, cinemaArc: 0.16, cinemaOrbitDegPerSec: 2.4, cinemaPushPerSec: 0.012, cinemaPushMin: 0.88,
};

/* ───────────────────────── layout ───────────────────────── */

const COLS = 12, ROWS = 9, PITCH = 3.6, FOOT = 2.5;
function slotXZ(c, r) {
  const x = (c - (COLS - 1) / 2) * PITCH + ((c > 3) + (c > 7) - 1) * 1.4;
  const z = (r - (ROWS - 1) / 2) * PITCH + ((r > 2) + (r > 5) - 1) * 1.4;
  return [x, z];
}
const hash01 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// Fixed, scattered layout slots. Groups take them in alphabetical order (GROUPS is alphabetical).
const NAMED_SLOTS = [[1, 1], [5, 1], [10, 0], [3, 4], [8, 3], [11, 5], [0, 6], [6, 6], [9, 8], [2, 8]];
// Empty plazas above the lines that never reach the surface, and spots beside the city for pieces that
// reach 2026 without an ATLAS group. Assigned in archive order, so the layout follows the data (ATLAS Lineage port).
const PLAZA_LIST = [[7, 7], [3, 2], [5, 4], [9, 5], [1, 7], [10, 2], [4, 7], [8, 1]];
const BESIDE_LIST = [[14, 19.2], [22, 19.2], [6, 19.2], [-2, 19.2]];
const PLAZA_SLOTS = Object.fromEntries(PATHS.filter((p) => !p.group && p.state !== 'still').map((p, i) => [p.id, PLAZA_LIST[i % PLAZA_LIST.length]]));
const BESIDE_CITY = Object.fromEntries(PATHS.filter((p) => !p.group && p.state === 'still').map((p, i) => [p.id, BESIDE_LIST[i % BESIDE_LIST.length]])); // front margin of the plate
// U.S. pier: ordinal positions by filed-event date (near → far = earlier → later).
const US_ORDER = [...US].sort((a, b) => dateToDecimal(a.date) - dateToDecimal(b.date) || a.en.localeCompare(b.en));

/* ───────────────────────── helpers ───────────────────────── */

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smootherstep = (x) => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const smoothstep = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);
const UP = new THREE.Vector3(0, 1, 0);
/** Seconds over which a held cinema shot reaches its full drift speed. */
const CINEMA_EASE_S = 0.8;
const lerp = (a, b, k) => a + (b - a) * k;

export function yearToY(tYear) {
  if (tYear <= BANDS[0].from) return BANDS[0].y0;
  for (const b of BANDS) if (tYear <= b.to) return lerp(b.y0, b.y1, (tYear - b.from) / (b.to - b.from));
  return 0;
}
export const displayYear = (p) => (p >= T_SURFACE - 1e-4 ? 2026 : Math.max(1998, Math.min(2026, Math.ceil(p - 1e-6) - 1)));
export const progressForYear = (y) => (y >= 2026 ? T_SURFACE : y + 1);

// Canvas-drawn label font. Pass opts.monoFont (e.g. the resolved --al-mono value) when fonts come from next/font.
let MONO = '"JetBrains Mono", "Noto Sans KR", ui-monospace, SFMono-Regular, Menlo, monospace';

/* ───────────────────────── label textures (canvas 2D → sprite) ───────────────────────── */

function drawLabel({ title, sub, color = PALETTE.ink, border = null, accent = null, kind = 'tag', size = 13, slim = false }) {
  const dpr = 2;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const titleFont = `${kind === 'kicker' ? 600 : 500} ${size}px ${MONO}`;
  const subFont = `400 ${Math.max(12, size - 1)}px ${MONO}`;
  const ls = kind === 'kicker' ? '0.08em' : '0px';
  const measure = (txt, font) => { ctx.font = font; if ('letterSpacing' in ctx) ctx.letterSpacing = ls; return ctx.measureText(txt).width; };
  const padX = kind === 'plain' ? 2 : 8, padY = kind === 'plain' ? 2 : slim ? 3 : 5, dot = accent ? 12 : 0, gap = 4;
  const tw = measure(title, titleFont);
  const sw = sub ? measure(sub, subFont) : 0;
  const lineH = Math.round(size * 1.35), subH = sub ? Math.round((size - 1) * 1.35) : 0;
  const w = Math.ceil(Math.max(tw, sw) + padX * 2 + dot), h = Math.ceil(lineH + (sub ? subH + gap : 0) + padY * 2);
  c.width = w * dpr; c.height = h * dpr;
  ctx.scale(dpr, dpr);
  if (kind === 'tag' || kind === 'hover') {
    ctx.fillStyle = kind === 'hover' ? 'rgba(6,10,20,0.92)' : 'rgba(5,8,15,0.74)';
    roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 4); ctx.fill();
    ctx.strokeStyle = kind === 'hover' ? hexA(border || PALETTE.cyan, 0.8) : 'rgba(170,190,220,0.22)';
    ctx.lineWidth = 1; ctx.stroke();
  }
  if (accent) { ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(padX + 3.5, padY + lineH / 2, 3.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.textBaseline = 'middle';
  if (kind === 'plain') { ctx.shadowColor = 'rgba(5,8,15,0.95)'; ctx.shadowBlur = 6; }
  ctx.font = titleFont; if ('letterSpacing' in ctx) ctx.letterSpacing = ls;
  ctx.fillStyle = color; ctx.fillText(title, padX + dot, padY + lineH / 2 + 0.5);
  if (sub) {
    ctx.font = subFont; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillStyle = PALETTE.ink2; ctx.fillText(sub, padX + dot, padY + lineH + gap + subH / 2 + 0.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  return { tex, w, h };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

function gridTexture(w, d, minor = 1, major = 4, alphaMinor = 0.05, alphaMajor = 0.11, color = '150,180,230') {
  const px = 24, c = document.createElement('canvas');
  c.width = w * px; c.height = d * px;
  const ctx = c.getContext('2d');
  for (let i = 0; i <= w; i += minor) { ctx.fillStyle = `rgba(${color},${i % major === 0 ? alphaMajor : alphaMinor})`; ctx.fillRect(i * px - 0.5, 0, 1, c.height); }
  for (let j = 0; j <= d; j += minor) { ctx.fillStyle = `rgba(${color},${j % major === 0 ? alphaMajor : alphaMinor})`; ctx.fillRect(0, j * px - 0.5, c.width, 1); }
  const g = ctx.createRadialGradient(c.width / 2, c.height / 2, 0, c.width / 2, c.height / 2, c.width * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.85)');
  ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

/* ───────────────────────── the world ───────────────────────── */

export function createAtlasWorld(canvas, opts = {}) {
  const cb = {
    onSelect: opts.onSelect || (() => {}), onHover: opts.onHover || (() => {}), onYear: opts.onYear || (() => {}),
    onPlay: opts.onPlay || (() => {}), onView: opts.onView || (() => {}), onReady: opts.onReady || (() => {}),
    onError: opts.onError || ((e) => console.error(e)), onSnapshot: opts.onSnapshot || (() => {}),
  };
  const reduced = opts.reducedMotion ?? (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const still = !!opts.still || !!opts.snapshot;
  if (opts.monoFont) MONO = opts.monoFont;
  let lang = opts.lang || 'en';
  let mobile = !!opts.mobile;

  /* ───────────── state ───────────── */
  let selected = opts.selected || null;
  let hovered = null;
  let progress = progressForYear(opts.year ?? 2026);
  let shownYear = displayYear(progress);
  let pTween = null, playing = false, playTimer = null;
  let activeView = opts.view || 'world';
  let insets = { right: 0, bottom: 0, ...(opts.insets || {}) }, insetNow = { ...insets }, insetTween = null;
  let size = { w: 1, h: 1 };
  let dirty = true, disposed = false, visible = true;


  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserveDrawingBuffer });
  } catch (e) { cb.onError(e); return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.night);
  scene.fog = new THREE.FogExp2(PALETTE.night, 0.0052);
  const overlay = new THREE.Scene(); // labels: drawn after bloom, crisp, always on top
  const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.5, 1600);
  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.14;
  pmrem.dispose(); track(envTex);

  /* lights */
  scene.add(new THREE.HemisphereLight(0x33476e, 0x05080f, 0.5));
  const moon = new THREE.DirectionalLight(0xb9ccff, 0.85); moon.position.set(-40, 70, 30); scene.add(moon);

  /* sky dome */
  const sky = new THREE.Mesh(track(new THREE.SphereGeometry(900, 32, 16)), track(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#03060c') }, horizon: { value: new THREE.Color(PALETTE.horizon) }, bottom: { value: new THREE.Color(PALETTE.night) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vDir; void main(){ float h = vDir.y; vec3 c = h > 0.0 ? mix(horizon, top, pow(smoothstep(0.0, 0.55, h), 0.7)) : mix(horizon, bottom, smoothstep(0.0, 0.2, -h)); gl_FragColor = vec4(c, 1.0); }',
  })));
  sky.renderOrder = -10; scene.add(sky);

  /* sea */
  const sea = new THREE.Mesh(track(new THREE.PlaneGeometry(2400, 2400)), track(new THREE.MeshStandardMaterial({ color: PALETTE.sea, roughness: 0.75, metalness: 0.05 })));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y; scene.add(sea);
  const seaGrid = new THREE.Mesh(track(new THREE.PlaneGeometry(260, 260)), track(new THREE.MeshBasicMaterial({
    map: track(gridTexture(130, 130, 2, 10, 0.035, 0.07)), transparent: true, depthWrite: false, opacity: 0.55, blending: THREE.AdditiveBlending,
  })));
  seaGrid.rotation.x = -Math.PI / 2; seaGrid.position.set(30, SEA_Y + 0.02, 14); scene.add(seaGrid);

  /* ── underground: no box, just a slim year ruler and a scan outline for the playing year ── */
  const strata = new THREE.Group(); scene.add(strata);
  const tickYears = [2005, 2010, 2015, 2020, 2025];
  const RX = -BLOCK.w / 2, RZ = BLOCK.d / 2; // ruler hangs from the plate's front-left corner
  {
    const pts = [RX, 0, RZ, RX, BANDS[0].y0, RZ];
    for (const b of BANDS) pts.push(RX, b.y0, RZ, RX - 1.4, b.y0, RZ);
    for (const yr of tickYears) { const y = yearToY(yr); pts.push(RX, y, RZ, RX - 0.7, y, RZ); }
    const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    strata.add(new THREE.LineSegments(g, track(new THREE.LineBasicMaterial({ color: PALETTE.glassEdge, transparent: true, opacity: 0.7 }))));
  }
  const scanMat = track(new THREE.LineBasicMaterial({ color: PALETTE.cyan, transparent: true, opacity: 0.32 }));
  const scanGeo = track(new THREE.BufferGeometry());
  scanGeo.setAttribute('position', new THREE.Float32BufferAttribute([RX, 0, RZ, -RX, 0, RZ, -RX, 0, -RZ, RX, 0, -RZ], 3));
  const scan = new THREE.LineLoop(scanGeo, scanMat); scan.visible = false; strata.add(scan);

  /* ── the Daewoo chamber ── */
  const chamber = new THREE.Group(); chamber.position.set(CHAMBER.x, CHAMBER.y, CHAMBER.z); scene.add(chamber);
  const chamberGeo = track(new THREE.CylinderGeometry(CHAMBER.r, CHAMBER.r, CHAMBER.h, 8, 1));
  const chamberShell = new THREE.Mesh(chamberGeo, track(new THREE.MeshStandardMaterial({
    color: '#2a1a02', emissive: PALETTE.amber, emissiveIntensity: 0.32, roughness: 0.55, metalness: 0.0, transparent: true, opacity: 0.42, depthWrite: false,
  })));
  chamberShell.userData.id = 'chamber'; chamberShell.renderOrder = 2;
  const chamberCoreMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.amber).multiplyScalar(1.15), transparent: true, opacity: 0.85 }));
  const chamberCore = new THREE.Mesh(track(new THREE.CylinderGeometry(1.5, 1.5, 1.3, 8, 1)), chamberCoreMat);
  const chamberEdgesMat = track(new THREE.LineBasicMaterial({ color: new THREE.Color(PALETTE.amber).multiplyScalar(2.2), transparent: true, opacity: 0.9 }));
  const chamberEdges = new THREE.LineSegments(track(new THREE.EdgesGeometry(chamberGeo)), chamberEdgesMat);
  const chamberLight = new THREE.PointLight(PALETTE.amber, 18, 16, 1.6);
  chamber.add(chamberShell, chamberCore, chamberEdges, chamberLight);
  // soft volumetric shaft rising from the chamber
  const shaftMat = track(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { color: { value: new THREE.Color(PALETTE.amber) }, strength: { value: 0.1 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 color; uniform float strength; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - vUv.y, 1.6); float rim = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(color * strength * f * rim, 1.0); }',
  }));
  const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(2.2, 1.5, 7, 24, 1, true)), shaftMat);
  shaft.position.set(CHAMBER.x, CHAMBER.y + CHAMBER.h / 2 + 3.5, CHAMBER.z); shaft.renderOrder = 3; scene.add(shaft);

  /* ── above ground: plate + city ── */
  const plateGeo = track(new THREE.BoxGeometry(BLOCK.w, 1.2, BLOCK.d));
  const plate = new THREE.Mesh(plateGeo, track(new THREE.MeshStandardMaterial({ color: PALETTE.plate, roughness: 0.7, metalness: 0.1, transparent: true, opacity: 0.74, depthWrite: false })));
  plate.position.y = -0.6; plate.renderOrder = 7; scene.add(plate);
  const plateEdges = new THREE.LineSegments(track(new THREE.EdgesGeometry(plateGeo)), track(new THREE.LineBasicMaterial({ color: '#6f95cc', transparent: true, opacity: 0.5 })));
  plateEdges.position.copy(plate.position); scene.add(plateEdges);
  const plateGrid = new THREE.Mesh(track(new THREE.PlaneGeometry(BLOCK.w, BLOCK.d)), track(new THREE.MeshBasicMaterial({
    map: track(gridTexture(BLOCK.w, BLOCK.d, 1, 4, 0.045, 0.1)), transparent: true, depthWrite: false, opacity: 0.8, blending: THREE.AdditiveBlending,
  })));
  plateGrid.rotation.x = -Math.PI / 2; plateGrid.position.y = 0.01; plateGrid.renderOrder = 8; scene.add(plateGrid);

  // slots → towers (102), plazas (6)
  const plazaKeys = new Set(Object.values(PLAZA_SLOTS).map(([c, r]) => `${c},${r}`));
  const namedIndex = new Map(NAMED_SLOTS.map(([c, r], i) => [`${c},${r}`, i]));
  const towers = []; // { x, z, h, groupId|null, pathId|null }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const key = `${c},${r}`;
    if (plazaKeys.has(key)) continue;
    const [x, z] = slotXZ(c, r);
    const gi = namedIndex.get(key);
    const group = gi !== undefined ? GROUPS[gi] : null;
    // The 10 named groups share one height; the 92 with no record are low blocks. Height marks only
    // whether the archive has a record — never revenue, rank or value.
    towers.push({ x, z, h: group ? 11 : 1.3 + hash01(c, r) * 1.3, foot: group ? FOOT : 1.8, groupId: group?.id || null, pathId: group ? PATHS.find((p) => p.group === group.id).id : null });
  }
  if (towers.length !== 102) console.warn('expected 102 towers, got', towers.length);

  const towerGeo = track(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const aLit = new Float32Array(towers.length), aSel = new Float32Array(towers.length);
  towerGeo.setAttribute('aLit', new THREE.InstancedBufferAttribute(aLit, 1));
  towerGeo.setAttribute('aSel', new THREE.InstancedBufferAttribute(aSel, 1));
  function makeTowerMaterial(base, litHex, dimHex) {
    const mat = track(new THREE.MeshStandardMaterial({ color: base, roughness: 0.5, metalness: 0.4 }));
    const uniforms = { uLitColor: { value: new THREE.Color(litHex) }, uDimColor: { value: new THREE.Color(dimHex) } };
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aLit; attribute float aSel; varying float vLit; varying float vSel; varying vec3 vWPos; varying vec3 vONormal; varying vec3 vOPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit; vSel = aSel; vONormal = normal; vOPos = position; vWPos = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uLitColor; uniform vec3 uDimColor; varying float vLit; varying float vSel; varying vec3 vWPos; varying vec3 vONormal; varying vec3 vOPos;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.45 + 0.55 * smoothstep(0.0, 1.0, vOPos.y);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {
            float top = step(0.5, vONormal.y);
            float side = 1.0 - step(0.5, abs(vONormal.y));
            float u = abs(vONormal.x) > 0.5 ? vOPos.z : vOPos.x;
            float edge = smoothstep(0.42, 0.5, abs(u)) * side;
            float floors = step(0.62, fract(vWPos.y * 1.6)) * side * (1.0 - edge) * step(0.08, vOPos.y);
            float mull = 1.0 - smoothstep(0.04, 0.07, abs(fract(u * 4.0 + 0.5) - 0.5));
            floors *= (1.0 - mull);
            float lit = vLit * (0.1 + 1.1 * floors + 1.4 * edge + 1.5 * top) * (0.6 + 0.4 * vOPos.y);
            float dim = (1.0 - vLit) * (0.07 * top + 0.05 * edge + 0.11 * floors);
            totalEmissiveRadiance += uLitColor * lit * (1.0 + 0.9 * vSel) + uDimColor * dim;
          }`);
    };
    return mat;
  }
  const towerMat = makeTowerMaterial(PALETTE.towerDim, PALETTE.cyan, '#7f97c2');
  const towerMesh = new THREE.InstancedMesh(towerGeo, towerMat, towers.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  towers.forEach((tw, i) => { m4.compose(p3.set(tw.x, 0, tw.z), q, s3.set(tw.foot, tw.h, tw.foot)); towerMesh.setMatrixAt(i, m4); });
  towerMesh.instanceMatrix.needsUpdate = true; towerMesh.computeBoundingSphere();
  scene.add(towerMesh);
  const towerOfPath = new Map(towers.map((tw, i) => [tw.pathId, i]).filter(([k]) => k));

  /* ── lineage lines ── */
  const pathXZ = new Map();
  for (const p of PATHS) {
    if (p.group) { const tw = towers[towerOfPath.get(p.id)]; pathXZ.set(p.id, [tw.x, tw.z]); }
    else if (BESIDE_CITY[p.id]) pathXZ.set(p.id, BESIDE_CITY[p.id]);
    else pathXZ.set(p.id, slotXZ(...PLAZA_SLOTS[p.id]));
  }
  // bundle order follows target angle so the fan-out does not cross itself
  const byAngle = [...PATHS].sort((a, b) => {
    const [ax, az] = pathXZ.get(a.id), [bx, bz] = pathXZ.get(b.id);
    return Math.atan2(az - CHAMBER.z, ax - CHAMBER.x) - Math.atan2(bz - CHAMBER.z, bx - CHAMBER.x);
  });
  const bundleXZ = new Map(byAngle.map((p, i) => {
    const a = (i / byAngle.length) * Math.PI * 2 - Math.PI;
    return [p.id, [CHAMBER.x + Math.cos(a) * BUNDLE_R, CHAMBER.z + Math.sin(a) * BUNDLE_R]];
  }));

  const lines = []; // { path, line, ts[], tEnd, marker, color, baseBoost, label }
  const lineGroup = new THREE.Group(); scene.add(lineGroup);
  const markerGroup = new THREE.Group(); scene.add(markerGroup);
  const cAmber = new THREE.Color(PALETTE.amber), cBlue = new THREE.Color(PALETTE.blue), cCyan = new THREE.Color(PALETTE.cyan), cFade = new THREE.Color('#0b1220');

  for (const p of PATHS) {
    const surface = p.state === 'still';
    const tEnd = dateToDecimal(p.date);
    const [bx, bz] = bundleXZ.get(p.id), [tx, tz] = pathXZ.get(p.id);
    const stateCol = new THREE.Color(STATE_COLOR[p.state]);
    const ts = [];
    for (let tt = T_CHAMBER_TOP; tt < tEnd - 1e-6;) {
      ts.push(tt);
      tt += tt < FAN.t0 - 0.1 ? 0.08 : tt < FAN.t0 + FAN.len + 0.2 ? 0.03 : 0.25;
    }
    ts.push(tEnd);
    const pos = [], col = [];
    ts.forEach((tt, i) => {
      const f = smootherstep((tt - FAN.t0) / FAN.len);
      const y = surface && i === ts.length - 1 ? 0.02 : yearToY(tt);
      pos.push(lerp(bx, tx, f), y, lerp(bz, tz, f));
      let c;
      if (p.state === 'still') c = cBlue.clone().lerp(cCyan, smoothstep(2000.6, 2008, tt));
      else c = stateCol.clone();
      c = cAmber.clone().lerp(c, smoothstep(FAN.t0 - 0.15, FAN.t0 + FAN.len * 0.8, tt));
      if (p.state === 'gap') c.lerp(cFade, smoothstep(tEnd - 2.4, tEnd, tt));
      col.push(c.r, c.g, c.b);
    });
    const geo = track(new LineGeometry()); geo.setPositions(pos); geo.setColors(col);
    const baseBoost = { still: 1.2, last: 1.1, ended: 1.05, gap: 0.95 }[p.state];
    const mat = track(new LineMaterial({
      color: new THREE.Color(baseBoost, baseBoost, baseBoost), linewidth: 2.4, vertexColors: true, transparent: true, opacity: 1,
      dashed: p.state === 'gap', dashSize: 0.55, gapSize: 0.42, worldUnits: false,
    }));
    const line = new Line2(geo, mat); line.computeLineDistances(); line.userData.id = p.id; line.renderOrder = 6;
    lineGroup.add(line);

    // end marks
    const end = new THREE.Vector3(pos[pos.length - 3], pos[pos.length - 2], pos[pos.length - 1]);
    let marker = null, labelAnchor = end.clone(), towerTopY = null;
    if (p.state === 'still') {
      const ringMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.cyan).multiplyScalar(1.8), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      marker = new THREE.Group();
      const ring = new THREE.Mesh(track(new THREE.RingGeometry(1.05, 1.32, 48)), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(end.x, 0.04, end.z);
      marker.add(ring); marker.userData.mats = [ringMat];
      if (!p.group) { // beacon beside the city
        const postMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.cyan).multiplyScalar(2.0), transparent: true, opacity: 0 }));
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 1.8, 8)), postMat); post.position.set(end.x, 0.9, end.z); post.userData.id = p.id;
        const cap = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.32)), postMat); cap.position.set(end.x, 2.0, end.z); cap.userData.id = p.id;
        marker.add(post, cap); marker.userData.mats.push(postMat); marker.userData.pick = [post, cap];
        labelAnchor.set(end.x, 2.4, end.z);
      } else {
        towerTopY = towers[towerOfPath.get(p.id)].h;
        labelAnchor.set(end.x, towerTopY + 0.3, end.z);
      }
    } else if (p.state === 'last') {
      const mat2 = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.lavender).multiplyScalar(1.7), transparent: true, opacity: 0 }));
      marker = new THREE.Mesh(track(new THREE.TorusGeometry(0.5, 0.07, 8, 40)), mat2); marker.rotation.x = Math.PI / 2; marker.position.copy(end);
      marker.userData.mats = [mat2]; marker.userData.id = p.id;
    } else if (p.state === 'ended') {
      const mat2 = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.red).multiplyScalar(1.6), transparent: true, opacity: 0 }));
      marker = new THREE.Group();
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 28)), mat2); cap.position.copy(end);
      const bar = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.09, 0.09)), mat2); bar.position.copy(end).add(new THREE.Vector3(0, 0.2, 0));
      cap.userData.id = p.id; bar.userData.id = p.id;
      marker.add(cap, bar); marker.userData.mats = [mat2]; marker.userData.pick = [cap];
    }
    if (marker) markerGroup.add(marker);
    lines.push({ path: p, line, mat, ts, tEnd, marker, baseBoost, end, labelAnchor, towerTopY, label: null, hidden: false });
  }

  /* ── across the sea: the U.S. island — each building is its own filed events, one floor per event ── */
  // docs/design/us-island/v1: two blocks across a street (still filing in 2026 / filings ended), date order near → far.
  const usGroup = new THREE.Group(); usGroup.position.copy(US_CENTER); scene.add(usGroup);
  const US_LAYOUT = usIslandLayout(US_ORDER);
  const IS = US_LAYOUT.isle;
  const ISLE = { w: IS.x1 - IS.x0, l: IS.z1 - IS.z0, cx: (IS.x0 + IS.x1) / 2, cz: (IS.z0 + IS.z1) / 2, h: Math.max(...US_LAYOUT.buildings.map((b) => b.height)) };
  const isleGeo = track(new THREE.BoxGeometry(ISLE.w, 1.2, ISLE.l));
  const isle = new THREE.Mesh(isleGeo, track(new THREE.MeshStandardMaterial({ color: '#0c1321', roughness: 0.6, metalness: 0.2 })));
  isle.position.set(ISLE.cx, -0.6, ISLE.cz); usGroup.add(isle);
  const isleEdges = new THREE.LineSegments(track(new THREE.EdgesGeometry(isleGeo)), track(new THREE.LineBasicMaterial({ color: '#a59d88', transparent: true, opacity: 0.45 })));
  isleEdges.position.copy(isle.position); usGroup.add(isleEdges);
  const isleGrid = new THREE.Mesh(track(new THREE.PlaneGeometry(ISLE.w, ISLE.l)), track(new THREE.MeshBasicMaterial({
    map: track(gridTexture(Math.round(ISLE.w), Math.round(ISLE.l), 1, 4, 0.04, 0.09, '230,215,185')), transparent: true, depthWrite: false, opacity: 0.8, blending: THREE.AdditiveBlending,
  })));
  isleGrid.rotation.x = -Math.PI / 2; isleGrid.position.set(ISLE.cx, 0.01, ISLE.cz); usGroup.add(isleGrid);
  { // the cross street between the blocks, with a dashed centre line
    const st = US_LAYOUT.street, zc = (st.z0 + st.z1) / 2;
    const road = new THREE.Mesh(track(new THREE.PlaneGeometry(ISLE.w, st.z1 - st.z0)), track(new THREE.MeshBasicMaterial({ color: '#111c30', transparent: true, opacity: 0.9, depthWrite: false })));
    road.rotation.x = -Math.PI / 2; road.position.set(ISLE.cx, 0.02, zc); usGroup.add(road);
    const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([IS.x0 + 0.4, 0.03, zc, IS.x1 - 0.4, 0.03, zc], 3));
    const mid = new THREE.Line(g, track(new THREE.LineDashedMaterial({ color: '#a59d88', dashSize: 0.7, gapSize: 0.6, transparent: true, opacity: 0.5 })));
    mid.computeLineDistances(); usGroup.add(mid);
  }
  const usLight = new THREE.PointLight(PALETTE.paper, 10, 34, 1.4); usLight.position.set(ISLE.cx - 4, 10, ISLE.cz + 2); usGroup.add(usLight);

  // Instanced parts: floors and the merger bridge (paper windows), acquisition annexes (cyan), latest-filing crowns (amber),
  // bands (rename amber, Chapter 11 red). Every part belongs to one building (owner) and stands from its event's year.
  const US_LIT = { body: 0.2, annex: 0.12, crown: 0.3 };
  function usParts(n, base, litHex, dimHex) {
    const g = track(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
    const lit = new Float32Array(Math.max(1, n)), sel = new Float32Array(Math.max(1, n));
    g.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 1));
    g.setAttribute('aSel', new THREE.InstancedBufferAttribute(sel, 1));
    const mesh = new THREE.InstancedMesh(g, makeTowerMaterial(base, litHex, dimHex), Math.max(1, n));
    mesh.count = n; usGroup.add(mesh);
    return { g, lit, sel, mesh, parts: [] };
  }
  const usBody = [], usAnnex = [], usCrown = [], usBand = [], usGhost = [], usRing = [];
  US_LAYOUT.buildings.forEach((b, bi) => {
    b.floors.forEach((f, fi) => {
      if (!f.ghost) usBody.push({ bi, fi, kind: 'floor', lit: f.lit });
      if (f.annex) usAnnex.push({ bi, fi, kind: 'annex' });
      if (f.band) usBand.push({ bi, fi, color: f.band === 'rename' ? PALETTE.amber : PALETTE.red });
      if (f.bridge) { usBody.push({ bi, fi, kind: 'bridge', lit: true }); usRing.push({ bi, fi }); }
      if (f.ghost) usGhost.push({ bi, fi });
    });
    if (b.crown) usCrown.push({ bi, kind: 'crown' });
  });
  const bodyM = usParts(usBody.length, '#24221d', PALETTE.paper, '#8f8a7c');
  const annexM = usParts(usAnnex.length, '#1e2628', '#8fd3dc', '#6f8f99');
  const crownM = usParts(usCrown.length, '#2a2210', PALETTE.amber, '#8f7a4c');
  usBody.forEach((pt, i) => { bodyM.lit[i] = pt.lit ? US_LIT.body : 0; });
  annexM.lit.fill(US_LIT.annex); crownM.lit.fill(US_LIT.crown);
  const bandM = new THREE.InstancedMesh(track(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), track(new THREE.MeshBasicMaterial({ color: '#ffffff' })), Math.max(1, usBand.length));
  bandM.count = usBand.length; usGroup.add(bandM);
  usBand.forEach((pt, i) => bandM.setColorAt(i, new THREE.Color(pt.color).multiplyScalar(1.15)));
  if (bandM.instanceColor) bandM.instanceColor.needsUpdate = true;
  // liquidation floors: a dashed outline only, nothing drawn as standing
  for (const gh of usGhost) {
    const f = US_LAYOUT.buildings[gh.bi].floors[gh.fi];
    const mat = track(new THREE.LineDashedMaterial({ color: PALETTE.grey, dashSize: 0.32, gapSize: 0.24, transparent: true, opacity: 0, depthWrite: false }));
    const obj = new THREE.LineSegments(track(new THREE.EdgesGeometry(track(new THREE.BoxGeometry(f.w, f.h, f.d).translate(0, f.h / 2, 0)))), mat);
    obj.computeLineDistances(); obj.visible = false; usGroup.add(obj);
    gh.obj = obj; gh.mat = mat;
  }
  // the merger bridge ends in a ring at the island's edge, toward the company it merged into (named in the tag)
  for (const rg of usRing) {
    const mat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.paper).multiplyScalar(0.9), transparent: true, opacity: 0 }));
    const obj = new THREE.Mesh(track(new THREE.TorusGeometry(0.34, 0.05, 8, 32)), mat);
    obj.rotation.y = Math.PI / 2; obj.visible = false; usGroup.add(obj);
    rg.obj = obj; rg.mat = mat;
  }
  const usItems = US_ORDER.map((u, i) => ({ u, index: i, b: US_LAYOUT.buildings[i], anchor: new THREE.Vector3(), tagAt: new THREE.Vector3(), top: 0, label: null }));
  const usDimOthers = () => !!selected && selected.startsWith('us-');
  /** Build every U.S. part to the year being shown: floors stack as they are built, so nothing floats. */
  function applyUS(p) {
    const tops = new Float32Array(US_LAYOUT.buildings.length);
    const floorY = US_LAYOUT.buildings.map((b, bi) => {
      let y = 0;
      const ys = b.floors.map((f) => { const k = builtAt(f.year, p); const at = { y, k }; y += f.h * k; return at; });
      const ck = b.crown ? builtAt(b.crown.year, p) : 0;
      tops[bi] = y + (b.crown ? b.crown.h * ck : 0);
      return { ys, crownY: y, ck };
    });
    const put = (mesh, i, x, y, z, w, h, d, k) => {
      if (k < 0.001) m4.compose(p3.set(x, y, z), q, s3.set(1e-4, 1e-4, 1e-4));
      else m4.compose(p3.set(x, y, z), q, s3.set(w, h * k, d));
      mesh.setMatrixAt(i, m4);
    };
    usBody.forEach((pt, i) => {
      const b = US_LAYOUT.buildings[pt.bi], f = b.floors[pt.fi], { y, k } = floorY[pt.bi].ys[pt.fi];
      if (pt.kind === 'floor') put(bodyM.mesh, i, b.x + f.x, y, b.z + f.z, f.w, f.h, f.d, k);
      else { const L = f.bridge.length; put(bodyM.mesh, i, b.x + f.x - f.w / 2 - L / 2, y + f.h * 0.45 * k, b.z + f.z, L, 0.28, 0.28, k > 0.6 ? 1 : 0); }
    });
    usAnnex.forEach((pt, i) => {
      const b = US_LAYOUT.buildings[pt.bi], f = b.floors[pt.fi], a = f.annex, { y, k } = floorY[pt.bi].ys[pt.fi];
      put(annexM.mesh, i, b.x + a.x, y, b.z + a.z, a.w, a.h, a.d, k);
    });
    usCrown.forEach((pt, i) => {
      const b = US_LAYOUT.buildings[pt.bi], c = b.crown, fy = floorY[pt.bi];
      put(crownM.mesh, i, b.x + c.x, fy.crownY, b.z + c.z, c.w, c.h, c.d, fy.ck);
    });
    usBand.forEach((pt, i) => {
      const b = US_LAYOUT.buildings[pt.bi], f = b.floors[pt.fi], { y, k } = floorY[pt.bi].ys[pt.fi];
      put(bandM, i, b.x + f.x, y + 0.04, b.z + f.z, f.w + 0.06, 0.16, f.d + 0.06, k);
    });
    const dim = usDimOthers();
    for (const gh of usGhost) {
      const b = US_LAYOUT.buildings[gh.bi], f = b.floors[gh.fi], { y, k } = floorY[gh.bi].ys[gh.fi];
      gh.obj.visible = k > 0.001; gh.obj.position.set(b.x + f.x, y, b.z + f.z); gh.obj.scale.set(1, Math.max(k, 1e-3), 1);
      gh.mat.opacity = 0.8 * k * (dim && selected !== US_ORDER[gh.bi].id ? 0.4 : 1);
    }
    for (const rg of usRing) {
      const b = US_LAYOUT.buildings[rg.bi], f = b.floors[rg.fi], { y, k } = floorY[rg.bi].ys[rg.fi];
      rg.obj.visible = k > 0.6; rg.mat.opacity = k > 0.6 ? 0.95 : 0;
      rg.obj.position.set(b.x + f.x - f.w / 2 - f.bridge.length, y + f.h * 0.45 * k + 0.14, b.z + f.z);
    }
    for (const M of [bodyM.mesh, annexM.mesh, crownM.mesh, bandM]) M.instanceMatrix.needsUpdate = true;
    for (const it of usItems) {
      it.top = tops[it.index];
      it.anchor.set(US_CENTER.x + it.b.x, US_CENTER.y + it.top + 0.25, US_CENTER.z + it.b.z);
      // front row: at the foot on the island's open side, so the tag never covers the building it names
      if (it.b.row === 'front') it.tagAt.set(US_CENTER.x + it.b.x - it.b.floors[0].w / 2 - 0.2, US_CENTER.y + 0.3, US_CENTER.z + it.b.z + it.b.floors[0].d / 2);
      else it.tagAt.copy(it.anchor);
      if (it.label) it.label.sprite.position.copy(it.tagAt);
    }
  }
  // Bounding spheres at full size (2026), the largest the island ever gets, so picking works at any year.
  applyUS(T_SURFACE);
  for (const M of [bodyM.mesh, annexM.mesh, crownM.mesh, bandM]) M.computeBoundingSphere();
  const usPickMeshes = [bodyM, annexM, crownM];
  const usOwner = (mesh, i) => { const list = mesh === bodyM.mesh ? usBody : mesh === annexM.mesh ? usAnnex : usCrown; return US_ORDER[list[i].bi]?.id ?? null; };

  /* ── dust ── */
  const dustCount = mobile ? 220 : 420;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (hash01(i, 1) - 0.5) * 120 + 18; dustPos[i * 3 + 1] = hash01(i, 2) * 52 - 34; dustPos[i * 3 + 2] = (hash01(i, 3) - 0.5) * 80 - 8;
  }
  const dustGeo = track(new THREE.BufferGeometry()); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, track(new THREE.PointsMaterial({ color: '#9fb6e6', size: 0.09, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })));
  scene.add(dust);

  /* ───────────── labels ───────────── */
  const labels = []; // { sprite, mat, w, h, anchor, align, offsetPx, rule(), opacity, spec }
  function makeLabel(spec) {
    const mat = track(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false, opacity: 0 }));
    const sprite = new THREE.Sprite(mat); sprite.renderOrder = 20; sprite.visible = false;
    overlay.add(sprite);
    const L = { sprite, mat, anchor: spec.anchor.clone(), align: spec.align || 'above', offsetPx: spec.offsetPx || 8, rule: spec.rule, opacity: 0, spec, w: 1, h: 1 };
    paintLabel(L); labels.push(L); return L;
  }
  function paintLabel(L) {
    const content = L.spec.content();
    if (L.mat.map) L.mat.map.dispose();
    const { tex, w, h } = drawLabel(content);
    L.mat.map = tex; L.mat.needsUpdate = true; L.w = w; L.h = h;
    if (L.align === 'above') L.sprite.center.set(0.5, -L.offsetPx / h);
    else if (L.align === 'right') L.sprite.center.set(-L.offsetPx / w, 0.5);
    else if (L.align === 'left') L.sprite.center.set(1 + L.offsetPx / w, 0.5);
    L.sprite.position.copy(L.anchor);
  }
  const S = () => strings(lang);
  const nameOf = (o) => (o ? o[lang] || o.en : '');

  // group + beside-city labels
  for (const ln of lines) {
    const p = ln.path;
    if (p.state === 'still') {
      ln.label = makeLabel({
        anchor: ln.labelAnchor, align: 'above', offsetPx: 10, id: p.id, prio: p.group ? 2 : 1,
        content: () => (p.group
          ? { title: nameOf(groupById(p.group)), accent: litOf(ln) > 0.5 ? PALETTE.cyan : '#3b4a63', kind: 'tag' }
          : { title: nameOf(p.to), sub: S().noGroup, accent: litOf(ln) > 0.5 ? PALETTE.cyan : '#3b4a63', kind: 'tag' }),
        rule: (st) => (st.isSel(p.id) ? 1 : st.mobile ? 0 : !st.nearUS && st.camY > -4 && st.dist(ln.labelAnchor) < 150 ? (litOf(ln) > 0.5 ? 1 : 0.55) : 0),
      });
    } else {
      ln.label = makeLabel({
        anchor: ln.end, align: 'right', offsetPx: 12, id: p.id, prio: 2,
        content: () => ({ title: nameOf(p.to || p.from), sub: `${S().states[p.state]} · ${p.date}`, accent: STATE_COLOR[p.state], kind: 'tag' }),
        rule: (st) => (st.isSel(p.id) ? 1 : st.mobile || st.progress < ln.tEnd ? 0 : !st.nearUS && st.camY < 8 && st.dist(ln.end) < 120 ? 1 : 0),
      });
    }
  }
  const cityLabel = makeLabel({
    anchor: new THREE.Vector3(0, 12.5, -BLOCK.d / 2 + 2), align: 'above', offsetPx: 4, prio: 1,
    content: () => ({ title: S().atlasLine.toUpperCase(), color: '#cfe9ff', kind: 'kicker', size: 12 }),
    rule: ((o) => (st) => (!st.mobile && !st.nearUS && st.dist(o) >= 150 && st.camY > -4 ? 1 : 0))(new THREE.Vector3(0, 0, 0)),
  });
  const chamberLabel = makeLabel({
    anchor: new THREE.Vector3(CHAMBER.x + CHAMBER.r + 0.4, CHAMBER.y + 0.6, CHAMBER.z + 1.8), align: 'right', offsetPx: 10, prio: 3,
    content: () => ({ title: S().chamber, color: PALETTE.amber, kind: 'kicker', size: 14 }),
    rule: (st) => (!st.nearUS && st.dist(chamber.position) < 200 ? 1 : 0),
  });
  const bandLabels = BANDS.map((b) => makeLabel({
    anchor: new THREE.Vector3(RX - 1.6, b.key === 'y2026' ? -1.2 : (b.y0 + b.y1) / 2, RZ), align: 'left', offsetPx: 6,
    content: () => ({ title: (mobile ? S().strataShort : S().strata)[b.key].toUpperCase(), color: b.key === 'y1998' ? PALETTE.amber : '#9db3d9', kind: 'plain', size: 12 }),
    rule: ((ref) => (st) => (!st.nearUS && st.camY < 30 && st.dist(ref) < 200 ? (st.bandKey === b.key ? 1 : 0.72) : 0))(new THREE.Vector3(RX, (b.y0 + b.y1) / 2, RZ)),
  }));
  const tickLabels = tickYears.map((yr) => makeLabel({
    anchor: new THREE.Vector3(RX + 0.2, yearToY(yr), RZ), align: 'right', offsetPx: 5,
    content: () => ({ title: String(yr), color: '#8e9cb5', kind: 'plain', size: 12 }),
    rule: ((ref) => (st) => (!st.mobile && st.camY < 12 && st.dist(ref) < 115 ? 0.9 : 0))(new THREE.Vector3(RX, yearToY(yr), RZ)),
  }));
  const usTitle = makeLabel({
    anchor: new THREE.Vector3(US_CENTER.x + ISLE.cx, US_CENTER.y + ISLE.h + 1.6, US_CENTER.z + IS.z0 + 1), align: 'above', offsetPx: 6, prio: 1,
    content: () => ({ title: (mobile ? S().usSection : S().usIsland).toUpperCase(), color: PALETTE.paper, kind: 'kicker', size: 12 }),
    rule: (st) => (!st.mobile && !st.nearUS && st.camY > 6 && st.dist(US_CENTER) >= 110 ? 1 : 0), // the island's own tags take over inside 110u
  });
  // block titles at the island's two ends: the far-left corner for the ended block, the near-right corner for the still one
  for (const key of ['still', 'ended']) {
    const bl = US_LAYOUT.blocks[key];
    makeLabel({
      anchor: key === 'ended' ? new THREE.Vector3(US_CENTER.x + IS.x0, US_CENTER.y + 0.1, US_CENTER.z + IS.z0) : new THREE.Vector3(US_CENTER.x + IS.x1, US_CENTER.y + 0.1, US_CENTER.z + IS.z1),
      align: key === 'ended' ? 'left' : 'right', offsetPx: 8, prio: 1,
      content: () => ({ title: `${key === 'still' ? S().usStillBlock : S().usEndedBlock} · ${bl.count}`.toUpperCase(), color: PALETTE.amber, kind: 'kicker', size: 12 }),
      rule: (st) => (!st.mobile && st.dist(US_CENTER) < 110 ? 1 : 0),
    });
  }
  usItems.forEach((it) => {
    it.label = makeLabel({
      anchor: it.tagAt, align: it.b.row === 'back' ? 'right' : 'left', offsetPx: 10, id: it.u.id, prio: 2,
      content: () => ({ title: nameOf(it.u), sub: `${nameOf(US_EVENTS[it.u.event])} · ${it.u.date}`, accent: PALETTE.paper, kind: 'tag', size: 12, slim: true }),
      rule: (st) => (st.isSel(it.u.id) ? 1 : st.mobile ? 0 : st.dist(US_CENTER) < 110 ? 1 : 0),
    });
  });
  let hoverContent = null;
  const hoverLabel = makeLabel({
    anchor: new THREE.Vector3(), align: 'above', offsetPx: 14, prio: 9,
    content: () => (hoverContent || { title: ' ', kind: 'hover' }),
    rule: () => (hoverContent ? 1 : 0),
  });

  /* ── selection beam ── */
  const beamMat = track(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { color: { value: new THREE.Color(PALETTE.cyan) }, strength: { value: 0.55 } },
    vertexShader: shaftMat.vertexShader,
    fragmentShader: 'uniform vec3 color; uniform float strength; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - vUv.y, 1.3) * smoothstep(0.0, 0.08, vUv.y); float rim = pow(abs(dot(vN, vV)), 2.0); gl_FragColor = vec4(color * strength * f * rim, 1.0); }',
  }));
  const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.25, 1.0, 14, 20, 1, true).translate(0, 7, 0)), beamMat);
  beam.visible = false; beam.renderOrder = 9; scene.add(beam);
  const haloMat = track(new THREE.MeshBasicMaterial({ color: PALETTE.grey, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  const halo = new THREE.Mesh(track(new THREE.RingGeometry(0.95, 1.12, 48)), haloMat);
  halo.rotation.x = -Math.PI / 2; halo.visible = false; halo.renderOrder = 9; scene.add(halo);

  /* ───────────── post-processing ───────────── */
  // HDR target without MSAA (MSAA + half-float fails on some drivers); FXAA after tone mapping instead.
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: opts.samples ?? 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), mobile ? 0.75 : 0.9, 0.6, 0.62);
  if (opts.bloom !== false) composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const fxaa = new ShaderPass(FXAAShader);
  composer.addPass(fxaa);

  /* ───────────── controls ───────────── */
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.07, rotateSpeed: 0.55, zoomSpeed: 0.8, panSpeed: 0.7, screenSpacePanning: true,
    minDistance: 9, maxDistance: 340, maxPolarAngle: Math.PI * 0.64, autoRotate: !still && !reduced, autoRotateSpeed: MOTION.idleDriftDegPerSec / 6,
  });
  let userTouched = false;
  const stopDrift = () => { userTouched = true; controls.autoRotate = false; };
  let tween = null;
  let dragging = false;
  // Cinema mode: `shot` is the camera move held after a flight lands (start distance, orbit direction).
  let cinemaOn = false, shot = null, orbitSign = 1;
  // the visitor's hand wins: a drag ends this shot's drift; the next cinematic flight starts a new one
  controls.addEventListener('start', () => { stopDrift(); tween = null; shot = null; dragging = true; });
  controls.addEventListener('end', () => { dragging = false; });
  controls.addEventListener('change', () => { if (dragging && activeView) { activeView = null; cb.onView(null); } });

  function beamLit() { const ln = lines.find((l) => l.path.id === selected); return ln ? litOf(ln) : 1; }
  function litOf(ln) { return ln.path.state === 'still' ? smoothstep(ln.tEnd - 0.25, ln.tEnd, progress) : 0; }

  /* ───────────── apply: year progress ───────────── */
  let lastLitKey = '';
  function applyProgress() {
    let litKey = '';
    for (const ln of lines) {
      let n = 0; while (n < ln.ts.length && ln.ts[n] <= progress + 1e-6) n++;
      ln.line.geometry.instanceCount = Math.max(0, n - 1);
      ln.line.visible = n > 1;
      const shown = smoothstep(ln.tEnd - 0.12, ln.tEnd, progress);
      if (ln.marker) {
        ln.marker.visible = shown > 0.001;
        const base = ln.path.state === 'still' ? 0.95 : 1;
        for (const m of ln.marker.userData.mats) m.opacity = shown * base * (lineDim(ln) ? 0.35 : 1);
      }
      if (ln.path.state === 'still') {
        const lit = litOf(ln);
        if (ln.path.group) aLit[towerOfPath.get(ln.path.id)] = lit;
        litKey += lit > 0.5 ? '1' : '0';
      }
    }
    towerGeo.attributes.aLit.needsUpdate = true;
    applyUS(progress);
    if (beam.visible && selected && selected.startsWith('us-')) { const a = anchorOf(selected); if (a) beam.position.copy(a.beamPoint); }
    if (beam.visible && selected && !selected.startsWith('us-')) beamMat.uniforms.strength.value = 0.55 * beamLit();
    if (litKey !== lastLitKey) { lastLitKey = litKey; for (const ln of lines) if (ln.path.state === 'still') paintLabel(ln.label); }
    scan.visible = progress < T_SURFACE - 0.01 && progress > T_CHAMBER_TOP;
    scan.position.y = yearToY(progress);
    const y = displayYear(progress);
    if (y !== shownYear) { shownYear = y; cb.onYear(y); }
    dirty = true;
  }
  const bandOf = (p) => (BANDS.find((b) => p <= b.to + 1e-6) || BANDS[3]).key;

  /* ───────────── apply: selection + hover ───────────── */
  const lineDim = (ln) => !!selected && selected !== ln.path.id && hovered !== ln.path.id;
  function applyHighlight() {
    const lw = mobile ? 2.8 : 2.4;
    for (const ln of lines) {
      const isSel = selected === ln.path.id, isHov = hovered === ln.path.id;
      ln.mat.linewidth = isSel ? lw + 2.4 : isHov ? lw + 1.3 : lw;
      ln.mat.opacity = lineDim(ln) ? 0.2 : 1;
      ln.mat.color.setScalar((isSel ? 1.7 : isHov ? 1.35 : 1) * ln.baseBoost * (ln.path.state === 'gap' && (isSel || isHov) ? 0.8 : 1));
      if (ln.path.group) aSel[towerOfPath.get(ln.path.id)] = isSel ? 1 : isHov ? 0.55 : selected ? -0.55 : 0;
    }
    towerGeo.attributes.aSel.needsUpdate = true;
    const usPicked = usDimOthers();
    const usSelOf = (bi) => { const id = US_ORDER[bi].id; return selected === id ? 0.6 : hovered === id ? 0.35 : usPicked ? -0.5 : 0; };
    for (const [M, list] of [[bodyM, usBody], [annexM, usAnnex], [crownM, usCrown]]) {
      list.forEach((pt, i) => { M.sel[i] = usSelOf(pt.bi); });
      M.g.attributes.aSel.needsUpdate = true;
    }
    // a beam only rises where a line reaches the surface (or over a U.S. building); ended, last-known and
    // gap lines get a halo at their last record instead, so nothing is drawn beyond the record.
    const a = selected ? anchorOf(selected) : null;
    const st = !selected ? null : selected.startsWith('us-') ? 'us' : (lines.find((l) => l.path.id === selected)?.path.state || null);
    beam.visible = !!a && (st === 'still' || st === 'us');
    halo.visible = !!a && (st === 'last' || st === 'ended' || st === 'gap');
    if (beam.visible) {
      beamMat.uniforms.color.value.set(STATE_COLOR[st]);
      beamMat.uniforms.strength.value = st === 'us' ? 0.09 : 0.55 * beamLit();
      beam.position.copy(a.beamPoint || a.point);
      beam.scale.set(st === 'us' ? 0.45 : 1, st === 'us' ? 0.4 : 1, st === 'us' ? 0.45 : 1);
    }
    if (halo.visible) { haloMat.color.set(STATE_COLOR[st]).multiplyScalar(1.6); halo.position.copy(a.point); }
    const chSel = selected === 'chamber', chHov = hovered === 'chamber';
    chamberShell.material.emissiveIntensity = chSel ? 0.75 : chHov ? 0.5 : 0.32;
    applyProgress();
    dirty = true;
  }

  /* ───────────── camera presets ───────────── */
  const FIT = {
    // World frames the city itself; the U.S. island sits behind-right and the roots hang below the plate
    world: { pts: boxPts(-BLOCK.w / 2, BLOCK.w / 2, -1.2, 11.5, -BLOCK.d / 2, BLOCK.d / 2), box: [-0.86, 0.86, -0.64, 0.68], mbox: [-0.96, 0.96, -0.36, 0.56] },
    groups: { pts: boxPts(-BLOCK.w / 2, BLOCK.w / 2, 0, 11.5, -BLOCK.d / 2, BLOCK.d / 2), box: [-0.66, 0.84, -0.66, 0.7], mbox: [-0.96, 0.96, -0.5, 0.62] },
    underground: { pts: boxPts(-BLOCK.w / 2, BLOCK.w / 2, BLOCK.bottom, 3, -BLOCK.d / 2, BLOCK.d / 2), box: [-0.72, 0.82, -0.66, 0.6], mbox: [-0.96, 0.96, -0.5, 0.66] },
    // tags sit on both sides of the island now (back row right, front row left)
    us: { pts: boxPts(US_CENTER.x + IS.x0 + 1.2, US_CENTER.x + IS.x1 - 1.2, 0, ISLE.h, US_CENTER.z + IS.z0 + 1.2, US_CENTER.z + IS.z1 - 1.2), box: [-0.56, 0.5, -0.66, 0.62], mbox: [-0.9, 0.1, -0.45, 0.62] },
  };
  function boxPts(x0, x1, y0, y1, z0, z1) { const o = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) o.push(new THREE.Vector3(x, y, z)); return o; }
  const fitCam = new THREE.PerspectiveCamera();
  function presetFor(view) {
    const c = CAMERAS[view] || CAMERAS.world;
    const f = FIT[view] || FIT.world;
    const dir = new THREE.Vector3(...c.dir).normalize();
    const target = new THREE.Vector3(...c.target);
    if (view === 'us') target.add(US_CENTER);
    const [bx0, bx1, by0, by1] = mobile ? f.mbox : f.box;
    fitCam.fov = BASE_FOV; fitCam.aspect = size.w / Math.max(1, size.h); fitCam.near = 0.5; fitCam.far = 2000; fitCam.updateProjectionMatrix();
    const v = new THREE.Vector3();
    const bounds = (d) => {
      fitCam.position.copy(target).addScaledVector(dir, d); fitCam.lookAt(target); fitCam.updateMatrixWorld();
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of f.pts) { v.copy(p).project(fitCam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      return { x0, x1, y0, y1 };
    };
    const fits = (b) => b.x1 - b.x0 <= bx1 - bx0 && b.y1 - b.y0 <= by1 - by0;
    let d = 60;
    for (let iter = 0; iter < 3; iter++) {
      let lo = 8, hi = 600;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (fits(bounds(mid))) hi = mid; else lo = mid; }
      d = hi;
      const b = bounds(d);
      // shift the target so the content's screen box sits in the middle of the safe box
      const dx = (bx0 + bx1) / 2 - (b.x0 + b.x1) / 2, dy = (by0 + by1) / 2 - (b.y0 + b.y1) / 2;
      const right = new THREE.Vector3().setFromMatrixColumn(fitCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(fitCam.matrixWorld, 1);
      const halfH = d * Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)), halfW = halfH * fitCam.aspect;
      target.addScaledVector(right, -dx * halfW).addScaledVector(up, -dy * halfH);
    }
    return { pos: target.clone().addScaledVector(dir, d), target };
  }
  /** `arc` (share of the flight distance) lifts the camera along the way, so long moves read as one crane shot. */
  function flyTo(pos, target, ms, { arc = 0 } = {}) {
    shot = null;
    if (reduced || ms === 0) { tween = null; camera.position.copy(pos); controls.target.copy(target); controls.update(); dirty = true; if (cinemaOn) landShot(); return; }
    tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, start: performance.now(), ms, lift: arc * camera.position.distanceTo(pos) };
  }
  function landShot() {
    const off0 = camera.position.clone().sub(controls.target);
    shot = { t0: performance.now(), off0, dist0: off0.length() };
  }
  function goTo(view, { instant = false, cinematic = false } = {}) {
    stopDrift();
    if (view === 'reset') { pause(); setSelected(null, true); setYear(2026, { instant: true }); view = 'world'; }
    activeView = view; cb.onView(view);
    const { pos, target } = presetFor(view);
    flyTo(pos, target, instant ? 0 : cinematic ? MOTION.cinemaPullBackMs : MOTION.presetMs, { arc: cinematic ? MOTION.cinemaArc : 0 });
  }
  function anchorOf(id) {
    if (id === 'chamber') return { point: chamber.position.clone(), view: 'underground', dist: 46 };
    const ln = lines.find((l) => l.path.id === id);
    if (ln) return ln.path.state === 'still' ? { point: ln.labelAnchor.clone(), view: 'groups', dist: 66 } : { point: ln.end.clone(), view: 'underground', dist: 52 };
    const it = usItems.find((x) => x.u.id === id);
    if (it) return { point: it.anchor.clone(), beamPoint: it.anchor.clone().setY(US_CENTER.y + it.top), view: 'us', dist: 40 };
    if (typeof id === 'string' && id.startsWith('tower:')) { const tw = towers[Number(id.slice(6))]; if (tw) return { point: new THREE.Vector3(tw.x, tw.h + 0.2, tw.z), view: 'groups', dist: 66 }; }
    return null;
  }
  /** `cinematic`: slower, on an arc, seen from `azimuth` degrees around the usual direction; the held orbit then sweeps back. */
  function focusOn(id, { cinematic = false, azimuth = 0 } = {}) {
    const a = anchorOf(id); if (!a) return;
    stopDrift();
    const dir = new THREE.Vector3(...CAMERAS[a.view].dir).normalize();
    if (azimuth) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(azimuth));
    orbitSign = azimuth > 0 ? -1 : 1;
    const aspect = size.w / Math.max(1, size.h);
    const k = aspect < 1.3 ? Math.pow(1.3 / aspect, 0.8) : 1;
    activeView = null; cb.onView(null);
    flyTo(a.point.clone().addScaledVector(dir, a.dist * k), a.point, cinematic ? MOTION.cinemaFlightMs : MOTION.focusMs, { arc: cinematic ? MOTION.cinemaArc : 0 });
  }

  /* ───────────── year + playback ───────────── */
  function setYear(y, { instant = false } = {}) {
    const target = progressForYear(y);
    if (reduced || instant) { pTween = null; progress = target; applyProgress(); return; }
    pTween = { from: progress, to: target, start: performance.now(), ms: MOTION.yearTweenMs };
  }
  function play() {
    if (playing) return;
    if (progress >= T_SURFACE - 1e-4) { progress = progressForYear(1998); applyProgress(); }
    playing = true; pTween = null; cb.onPlay(true);
    if (reduced) {
      playTimer = setInterval(() => {
        const y = displayYear(progress);
        if (y >= 2026) { pause(); return; }
        progress = progressForYear(y + 1); applyProgress();
      }, MOTION.reducedPlayStepMs);
    }
  }
  function pause() {
    if (!playing) return;
    playing = false; clearInterval(playTimer); playTimer = null; cb.onPlay(false);
  }

  /* ───────────── selection ───────────── */
  function setSelected(id, notify = true) {
    selected = id || null;
    applyHighlight();
    if (notify) cb.onSelect(selected);
  }
  let hoveredLabel = null;

  /* ───────────── picking ───────────── */
  const raycaster = new THREE.Raycaster();
  raycaster.params.Line2 = { threshold: 7 };
  const ndc = new THREE.Vector2();
  const pickables = () => {
    const arr = [towerMesh, chamberShell, ...lines.filter((l) => l.line.visible).map((l) => l.line)];
    for (const l of lines) if (l.marker && l.marker.visible) { if (l.marker.userData.pick) arr.push(...l.marker.userData.pick); else if (l.marker.userData.id) arr.push(l.marker); }
    for (const M of usPickMeshes) if (M.mesh.count) arr.push(M.mesh);
    return arr;
  };
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.params.Line2.threshold = mobile ? 14 : 7;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickables(), false);
    for (const h of hits) {
      // A building with no Daewoo piece answers too (a tag), instead of doing nothing.
      if (h.object === towerMesh) return towers[h.instanceId].pathId || `tower:${h.instanceId}`;
      if (usPickMeshes.some((M) => M.mesh === h.object)) { const id = usOwner(h.object, h.instanceId); if (id) return id; continue; }
      if (h.object.isLine2) { if (h.faceIndex !== undefined && h.faceIndex >= h.object.geometry.instanceCount) continue; return h.object.userData.id; }
      if (h.object.userData.id) return h.object.userData.id;
    }
    return null;
  }
  function setHover(id) {
    if (id === hovered) return;
    hovered = id;
    hoveredLabel = id ? (lines.find((l) => l.path.id === id)?.label || usItems.find((x) => x.u.id === id)?.label || null) : null;
    canvas.style.cursor = id ? 'pointer' : '';
    const ht = id ? hoverText(id, lang) : null;
    if (ht) {
      hoverContent = { title: ht.title, sub: ht.sub, border: STATE_COLOR[ht.state] || PALETTE.amber, accent: STATE_COLOR[ht.state] || PALETTE.amber, kind: 'hover', size: 14 };
      const a = anchorOf(id);
      hoverLabel.anchor.copy(a.point);
      if (id === 'chamber') hoverLabel.anchor.y += CHAMBER.h / 2;
      paintLabel(hoverLabel);
    } else hoverContent = null;
    applyHighlight();
    cb.onHover(id);
  }

  let down = null, moveQueued = null;
  const onPointerDown = (e) => { stopDrift(); down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const onPointerUp = (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6) return;
    const id = pick(e.clientX, e.clientY);
    if (e.pointerType !== 'mouse') setHover(null);
    if (id && id.startsWith('tower:')) { setHover(id); return; } // tag only: there is no record to open
    setSelected(id);
  };
  const onPointerMove = (e) => { if (e.pointerType === 'mouse' && !down) moveQueued = { x: e.clientX, y: e.clientY }; };
  // A finger lifts with a pointerleave right after pointerup: keep the tag a tap just showed (the next tap clears it).
  const onPointerLeave = (e) => { moveQueued = null; if (e.pointerType === 'mouse') setHover(null); };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('wheel', stopDrift, { passive: true });

  /* ───────────── sizing ───────────── */
  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    size = { w, h };
    const pr = Math.min(window.devicePixelRatio || 1, mobile ? 2 : 1.5);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    fxaa.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr));
    updateView();
    for (const ln of lines) ln.mat.resolution.set(w, h);
    dirty = true;
  }
  // Shift the projection centre away from the panel / sheet without changing scale.
  function updateView() {
    const { w, h } = size;
    const right = insetNow.right, bottom = insetNow.bottom;
    const fullW = w + right, fullH = h + bottom;
    camera.aspect = fullW / fullH;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * fullH / h));
    if (right > 0.5 || bottom > 0.5) camera.setViewOffset(fullW, fullH, right, bottom, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  if (ro) ro.observe(canvas.parentElement || canvas); else window.addEventListener('resize', resize);
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => { visible = es[0].isIntersecting; dirty = true; }) : null;
  if (io) io.observe(canvas);

  /* ───────────── labels per frame ───────────── */
  const tmpV = new THREE.Vector3();
  function updateLabels(dt) {
    const pm = camera.projectionMatrix.elements;
    const kx = 2 / (pm[0] * size.w), ky = 2 / (pm[5] * size.h);
    const st = {
      mobile, progress, camY: camera.position.y, bandKey: bandOf(progress), nearUS: controls.target.distanceTo(US_CENTER) < 26,
      isSel: (id) => selected === id,
      dist: (v) => tmpV.copy(v).distanceTo(camera.position),
    };
    let animating = false;
    const step = dt / (MOTION.labelFadeMs / 1000);
    // Overlap pass: a tag that would sit on top of a more important one waits until the view frees its spot.
    // Order: priority, then tags already showing (so they do not flicker while the camera moves), then nearer first.
    const want = [];
    for (const L of labels) {
      let target = L.rule(st);
      if (L === hoveredLabel) target = 0; // the hover tag replaces it
      L.target = target;
      if (target > 0) {
        tmpV.copy(L.sprite.position).project(camera);
        if (tmpV.z < -1 || tmpV.z > 1) { L.target = 0; continue; }
        const px = (tmpV.x + 1) / 2 * size.w, py = (1 - tmpV.y) / 2 * size.h, c = L.sprite.center;
        const x0 = px - c.x * L.w, y0 = py - (1 - c.y) * L.h;
        L.rect = [x0, y0, x0 + L.w, y0 + L.h];
        L.rank = (L.spec.prio || 0) * 10 + (L.spec.id && st.isSel(L.spec.id) ? 100 : 0) + (L.opacity > 0.5 ? 5 : 0) - tmpV.z;
        want.push(L);
      }
    }
    want.sort((a, b) => b.rank - a.rank);
    const placed = [], pad = 2;
    for (const L of want) {
      const [x0, y0, x1, y1] = L.rect;
      if (placed.some((r) => x0 < r[2] + pad && x1 > r[0] - pad && y0 < r[3] + pad && y1 > r[1] - pad)) L.target = 0;
      else placed.push(L.rect);
    }
    for (const L of labels) {
      const target = L.target;
      if (Math.abs(target - L.opacity) > 0.001) {
        L.opacity = reduced ? target : L.opacity + Math.sign(target - L.opacity) * Math.min(Math.abs(target - L.opacity), step);
        animating = true;
      }
      L.mat.opacity = L.opacity;
      L.sprite.visible = L.opacity > 0.01;
      if (L.sprite.visible) L.sprite.scale.set(L.w * kx, L.h * ky, 1);
    }
    return animating;
  }

  /* ───────────── loop ───────────── */
  let raf = 0, last = performance.now(), lastAmbient = 0, tAmb = 0;
  const ambient = !still && !reduced;
  function frame(now) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    let active = false;
    if (tween) {
      const k = Math.min(1, (now - tween.start) / tween.ms), e = easeInOutCubic(k);
      camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.t0, tween.t1, e);
      if (tween.lift) camera.position.y += Math.sin(Math.PI * e) * tween.lift;
      if (k >= 1) { tween = null; if (cinemaOn) landShot(); }
      active = true;
    } else if (cinemaOn && shot && !dragging && !reduced) {
      // The held shot: orbit slowly around the subject and push in a little (never past cinemaPushMin of the landing
      // distance). Driven by elapsed time, not frame time, so it moves the same on a slow GPU; it eases in after landing.
      const s = (now - shot.t0) / 1000, eased = Math.max(0, s - CINEMA_EASE_S * (1 - Math.exp(-s / CINEMA_EASE_S)));
      const off = shot.off0.clone().applyAxisAngle(UP, orbitSign * THREE.MathUtils.degToRad(MOTION.cinemaOrbitDegPerSec) * eased);
      off.setLength(shot.dist0 * Math.max(MOTION.cinemaPushMin, 1 - MOTION.cinemaPushPerSec * eased));
      camera.position.copy(controls.target).add(off);
      active = true;
    }
    if (insetTween) {
      const k = Math.min(1, (now - insetTween.start) / MOTION.insetMs), e = easeOutCubic(k);
      insetNow.right = lerp(insetTween.from.right, insets.right, e); insetNow.bottom = lerp(insetTween.from.bottom, insets.bottom, e);
      if (k >= 1) insetTween = null;
      updateView(); active = true;
    }
    if (pTween) {
      const k = Math.min(1, (now - pTween.start) / pTween.ms);
      progress = lerp(pTween.from, pTween.to, easeOutCubic(k)); applyProgress();
      if (k >= 1) pTween = null;
      active = true;
    } else if (playing && !reduced) {
      progress = Math.min(T_SURFACE, progress + dt * (progress < 2001 ? MOTION.playYearsPerSec.early : MOTION.playYearsPerSec.late));
      applyProgress();
      if (progress >= T_SURFACE) pause();
      active = true;
    }
    if (moveQueued) { const m = moveQueued; moveQueued = null; setHover(pick(m.x, m.y)); }
    if (controls.update(dt)) active = true;
    if (ambient && now - lastAmbient > 33) {
      lastAmbient = now; tAmb += 0.033;
      const br = 0.9 + 0.1 * Math.sin(tAmb * 1.25);
      chamberCoreMat.opacity = 0.85 * br; chamberLight.intensity = 18 * br; shaftMat.uniforms.strength.value = 0.1 * br;
      dust.rotation.y += 0.0004;
      active = true;
    }
    if (updateLabels(dt)) active = true;
    sky.position.copy(camera.position);
    if (active || dirty) { render(); dirty = false; }
  }
  const usePost = opts.post !== false;
  function render() {
    renderer.clear();
    if (usePost) composer.render(); else { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.render(scene, camera); }
    renderer.clearDepth();
    renderer.render(overlay, camera);
  }

  /* ───────────── boot ───────────── */
  resize();
  { const { pos, target } = presetFor(activeView); camera.position.copy(pos); controls.target.copy(target); controls.update(); }
  if (opts.focus && selected) focusOn(selected);
  applyHighlight();
  updateLabels(1);
  if (typeof document !== 'undefined' && document.fonts) document.fonts.ready.then(() => { if (!disposed) { labels.forEach(paintLabel); dirty = true; } });
  raf = requestAnimationFrame(frame);
  requestAnimationFrame(() => cb.onReady());

  /* ───────────── public API ───────────── */
  const api = {
    goTo,
    select(id, { focus = false, cinematic = false, azimuth = 0 } = {}) { setSelected(id, false); if (focus && id) focusOn(id, { cinematic, azimuth }); },
    /** Cinema mode for Watch: flights land into a slow orbit and push-in. Off with reduced motion or `still`. */
    cinema(on) { cinemaOn = !!on && !reduced && !still; if (cinemaOn) stopDrift(); else shot = null; },
    setYear(y, o) { pause(); setYear(y, o); },
    play, pause, togglePlay() { playing ? pause() : play(); },
    setLang(l) { if (l === lang) return; lang = l; labels.forEach(paintLabel); if (hovered) { const h = hovered; hovered = null; setHover(h); } dirty = true; },
    setMobile(m) { if (m === mobile) return; mobile = m; labels.forEach(paintLabel); applyHighlight(); resize(); },
    setInsets(next) {
      const n = { right: next.right || 0, bottom: next.bottom || 0 };
      if (n.right === insets.right && n.bottom === insets.bottom) return;
      insets = n;
      if (reduced || still) { insetNow = { ...n }; insetTween = null; updateView(); dirty = true; } else insetTween = { from: { ...insetNow }, start: performance.now() };
    },
    resize,
    get state() { return { selected, hovered, year: displayYear(progress), progress, playing, view: activeView, userTouched }; },
    screenOf(id) { const a = anchorOf(id); if (!a) return null; const v = a.point.clone().project(camera); const r = canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; },
    ndcOf(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return [+v.x.toFixed(3), +v.y.toFixed(3)]; },
    get debug() { return { size: { ...size }, cam: camera.position.toArray().map((n) => +n.toFixed(2)), target: controls.target.toArray().map((n) => +n.toFixed(2)), fov: camera.fov, aspect: camera.aspect, mobile }; },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); clearInterval(playTimer);
      ro && ro.disconnect(); io && io.disconnect(); window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown); canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointermove', onPointerMove); canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', stopDrift);
      controls.dispose();
      for (const L of labels) L.mat.map && L.mat.map.dispose();
      for (const d of disposables) d.dispose && d.dispose();
      composer.dispose && composer.dispose(); rt.dispose(); bloom.dispose && bloom.dispose();
      renderer.dispose();
      // Free the GPU context only when the canvas really left the page. React development mode
      // mounts twice on the same <canvas>; losing the context there left the 3D world blank on localhost.
      setTimeout(() => { if (!canvas.isConnected && renderer.forceContextLoss) renderer.forceContextLoss(); }, 0);
    },
  };
  // calls after dispose are no-ops
  for (const k of Object.keys(api)) {
    const d = Object.getOwnPropertyDescriptor(api, k);
    if (typeof d.value === 'function' && k !== 'dispose') { const fn = d.value; api[k] = (...a) => (disposed ? undefined : fn(...a)); }
  }

  // Snapshot mode (static screens): render one finished frame, hand back an image, release the GPU context.
  if (opts.snapshot) {
    const take = () => {
      if (disposed) return;
      try {
        insetNow = { ...insets }; insetTween = null; tween = null; pTween = null; updateView();
        labels.forEach(paintLabel); applyHighlight(); updateLabels(10);
        sky.position.copy(camera.position);
        render();
        const url = canvas.toDataURL('image/webp', 0.95);
        cb.onSnapshot(url);
        api.dispose();
      } catch (e) { console.warn('ATLAS snapshot failed; staying live.', e); }
    };
    const fontsReady = typeof document !== 'undefined' && document.fonts ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => setTimeout(take, opts.snapshotDelay ?? 900));
  }
  return api;
}
