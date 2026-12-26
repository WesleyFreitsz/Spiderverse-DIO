import * as THREE from 'three';
import type { HeroId, PrintKind } from '../heroes/heroes.ts';
import { printOrder, printShader } from './print.ts';
import { buildProp, type PropKind } from './props.ts';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Slot extends Rect {
  id: HeroId;
  turn: number;
}

export interface Arrangement {
  covers: Slot[];
  spread: { id: HeroId; art: Rect; page: Rect } | null;
  props: { kind: PropKind; x: number; y: number; turn: number }[];
}

type Corner = readonly number[];
type Panel = 'main' | 'left' | 'right';

export interface Edition {
  kind: PrintKind;
  aspect: number;
  page: readonly number[];
  closeups: readonly (readonly number[])[];
  paper: string;
  ink: string;
}

export interface DeskOptions {
  editions: Record<HeroId, Edition>;
  panels: Record<Panel, Corner[]>;
  still: boolean;
  sway: boolean;
}

interface Pose {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  leafWidth: number;
  leafHeight: number;
  turn: number;
  open: number;
  pop: number;
  lift: number;
}

type PrintUniforms = Record<'art' | 'frame' | 'ratio' | 'grain' | 'slip' | 'clock', THREE.IUniform>;

interface Layer {
  mesh: THREE.Mesh;
  rest: number;
  rise: number;
}

interface Book {
  id: HeroId;
  group: THREE.Group;
  block: THREE.Mesh;
  leaf: THREE.BufferGeometry;
  cover: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  inside: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  printed: THREE.MeshLambertMaterial;
  blank: THREE.MeshLambertMaterial;
  staples: THREE.Mesh[];
  glint: { value: number };
  layers: Layer[] | null;
  uniforms: PrintUniforms[];
  loading: boolean;
  placed: boolean;
  away: boolean;
  delay: number;
  sideways: boolean;
  now: Pose;
  goal: Pose;
}

const EYE = 1500;
const THICKNESS = 8;
const LEAF_STEPS = 22;
const COVER_STEP = 14;
const LIFT_HEIGHT = 66;
const FIGURE_HEIGHT = 66;
const CLOSEUP_HEIGHT = 13;
const TEAR_SECONDS = 0.72;
const SLOW_FRAME_MS = 22;
const MIN_PIXEL_RATIO = 0.75;
const MAX_PIXELS = 3_000_000;
const LAMP = new THREE.Vector3(-0.46, 0.62, 1).normalize();

const speeds: Record<keyof Pose, number> = {
  x: 8, y: 8, z: 9, width: 8, height: 8, leafWidth: 8, leafHeight: 8, turn: 8, open: 5.4, pop: 6.5, lift: 11,
};
const poseKeys = Object.keys(speeds) as (keyof Pose)[];

function paperGrain() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  let state = 77;
  for (let index = 0; index < size * size; index++) {
    state = (state * 16807) % 2147483647;
    const tone = 246 + (state % 10);
    data.set([tone, tone, tone, 255], index * 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function coverMaterial(glint: { value: number }) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.22, shadowSide: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.glint = glint;
    shader.fragmentShader = `uniform float glint;\n${shader.fragmentShader}`.replace(
      '#include <opaque_fragment>',
      `float band = vMapUv.x * 0.82 + vMapUv.y * 0.57 - glint;
      vec3 foil = 0.55 + 0.45 * cos(6.2832 * (band * 1.6 + vec3(0.0, 0.33, 0.67)));
      outgoingLight += mix(vec3(1.0), foil, 0.45) * (exp(-band * band * 110.0) * 0.22 + exp(-pow(band - 0.15, 2.0) * 1100.0) * 0.12);
      #include <opaque_fragment>`,
    );
  };
  return material;
}

function printMaterial(part: 'plate' | 'figure' | 'closeup', kind: PrintKind, uniforms: PrintUniforms) {
  const cut = part === 'figure';
  const material = new THREE.MeshLambertMaterial({
    map: uniforms.art.value,
    shadowSide: THREE.DoubleSide,
    transparent: cut,
    alphaTest: cut ? 0.02 : 0,
  });
  const ink = {
    plate: 'vec4 printed = vec4(plate(vSpot), 1.0);',
    figure: 'vec4 printed = figure(vSpot);',
    closeup: 'vec4 over = figure(vSpot); vec4 printed = vec4(mix(plate(vSpot), over.rgb, over.a), 1.0);',
  }[part];
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `attribute vec2 spot;\nvarying vec2 vSpot;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvSpot = spot;',
    );
    shader.fragmentShader = `#define KIND ${printOrder.indexOf(kind)}\nvarying vec2 vSpot;\n${printShader}\n${shader.fragmentShader}`.replace(
      '#include <map_fragment>',
      `${ink}\ndiffuseColor = vec4(pow(printed.rgb, vec3(2.2)), printed.a);`,
    );
  };
  material.customProgramCacheKey = () => `${kind}-${part}`;
  return material;
}

function sheetGeometry(corners: readonly Corner[], frame?: THREE.Vector4) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([x, y]) => [x, -y, 0]), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(corners.flatMap(() => [0, 0, 1]), 3));
  geometry.setAttribute('spot', new THREE.Float32BufferAttribute(corners.flat(), 2));
  const uv = frame ? corners.flatMap(([x, y]) => [(x - frame.x) / frame.z, 1 - (y - frame.y) / frame.w]) : corners.flatMap(([x, y]) => [x, 1 - y]);
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex([0, 2, 1, 0, 3, 2]);
  return geometry;
}

function grown(corners: readonly Corner[], x: number, y: number): Corner[] {
  const middle = [0, 1].map((axis) => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length);
  return corners.map(([px, py]) => [px + Math.sign(px - middle[0]) * x, py + Math.sign(py - middle[1]) * y]);
}

function leafGeometry() {
  const geometry = new THREE.BufferGeometry();
  const count = (LEAF_STEPS + 1) * 2;
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  geometry.setIndex(new Array(LEAF_STEPS * 6).fill(0));
  return geometry;
}

function bendLeaf(book: Book) {
  const { width, height, leafWidth, leafHeight, open } = book.now;
  const position = book.leaf.attributes.position as THREE.BufferAttribute;
  const uv = book.leaf.attributes.uv as THREE.BufferAttribute;
  const index = book.leaf.index as THREE.BufferAttribute;
  const angle = open * Math.PI;
  const bend = Math.sin(angle) * 0.95;
  const rest = (1 - open) * 0.055;
  const reach = book.sideways ? leafWidth : leafHeight;
  const step = reach / LEAF_STEPS;
  let along = 0;
  let above = THICKNESS + 0.6;
  for (let column = 0; column <= LEAF_STEPS; column++) {
    const s = column / LEAF_STEPS;
    if (column > 0) {
      const slope = angle + bend * (s - 0.5) + rest * s;
      along += Math.cos(slope) * step;
      above += Math.sin(slope) * step;
    }
    for (const side of [0, 1]) {
      const vertex = column * 2 + side;
      if (book.sideways) {
        position.setXYZ(vertex, -width / 2 + along, height / 2 - side * leafHeight, above);
        uv.setXY(vertex, s, 1 - side);
      } else {
        position.setXYZ(vertex, -width / 2 + side * leafWidth, height / 2 - along, above);
        uv.setXY(vertex, side, 1 - s);
      }
    }
    if (column === LEAF_STEPS) break;
    const corner = column * 2;
    const face = book.sideways
      ? [corner, corner + 1, corner + 2, corner + 1, corner + 3, corner + 2]
      : [corner, corner + 2, corner + 1, corner + 1, corner + 2, corner + 3];
    face.forEach((vertex, offset) => index.setX(column * 6 + offset, vertex));
  }
  position.needsUpdate = uv.needsUpdate = index.needsUpdate = true;
  book.leaf.computeVertexNormals();
  book.leaf.computeBoundingSphere();
}

function flipped(texture: THREE.Texture, sideways: boolean) {
  const bleed = 1 / 11;
  texture.repeat.set(sideways ? -1 : 1, (sideways ? 1 : -1) * (1 - bleed));
  texture.offset.set(sideways ? 1 : 0, sideways ? 0 : 1 - bleed);
}

export function createDesk(canvas: HTMLCanvasElement, options: DeskOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 100, 3000);
  const loader = new THREE.TextureLoader();
  const grain = paperGrain();
  const steel = new THREE.MeshStandardMaterial({ color: '#c9ced1', roughness: 0.3 });
  const stapleShape = new THREE.CapsuleGeometry(1.3, 20, 4, 8);
  const blockShape = new THREE.BoxGeometry(1, 1, THICKNESS).translate(0, 0, THICKNESS / 2);

  const lamp = new THREE.DirectionalLight('#fffaf0', 2.55);
  lamp.castShadow = true;
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0014;
  lamp.shadow.normalBias = 1.2;
  const reading = new THREE.PointLight('#fff1d6', 0.42, 0, 0);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: '#02120e', opacity: 0.5 }));
  mat.receiveShadow = true;
  scene.add(new THREE.HemisphereLight('#ffffff', '#dfe9e2', 1.02), lamp, lamp.target, reading, mat);

  const size = { width: 1, height: 1 };
  const eye = { x: 0, y: 0, goalX: 0, goalY: 0 };
  const pointer = { x: 0, y: 0 };
  const drift = { x: 0, y: 0 };
  const books = new Map<HeroId, Book>();
  const shelf = new Map<HeroId, Promise<Book>>();
  const props: THREE.Group[] = [];
  let arrangement: Arrangement | null = null;
  let lifted: HeroId | null = null;
  let clock = 0;
  let dirty = true;
  let disposed = false;

  const load = async (url: string, color = true) => {
    const texture = await loader.loadAsync(url);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  };

  async function buildBook(id: HeroId): Promise<Book> {
    const edition = options.editions[id];
    const front = await load(`/capas/${id}.webp`);
    const glint = { value: -1 };
    const leaf = leafGeometry();
    const paper = { color: edition.paper, map: grain, shadowSide: THREE.DoubleSide };
    const cover = new THREE.Mesh(leaf, coverMaterial(glint));
    cover.material.map = front;
    const blank = new THREE.MeshLambertMaterial({ ...paper, side: THREE.BackSide });
    const printed = new THREE.MeshLambertMaterial({ side: THREE.BackSide, shadowSide: THREE.DoubleSide });
    const inside = new THREE.Mesh(leaf, printed);
    const block = new THREE.Mesh(blockShape, new THREE.MeshLambertMaterial(paper));
    const staples = [0.24, 0.76].map(() => new THREE.Mesh(stapleShape, steel));
    const group = new THREE.Group();
    group.add(block, cover, inside, ...staples);
    group.traverse((child) => {
      child.castShadow = child.receiveShadow = true;
      child.frustumCulled = false;
    });
    group.visible = false;
    scene.add(group);
    const pose: Pose = { x: 0, y: 0, z: 0, width: 200, height: 300, leafWidth: 200, leafHeight: 300, turn: 0, open: 0, pop: 0, lift: 0 };
    return {
      id, group, block, leaf, cover, inside, printed, blank, staples, glint, layers: null, uniforms: [], loading: false,
      placed: false, away: true, delay: 0, sideways: true, now: { ...pose }, goal: { ...pose },
    };
  }

  function fetchBook(id: HeroId) {
    const known = shelf.get(id) ?? buildBook(id);
    shelf.set(id, known);
    known.catch(() => shelf.delete(id));
    return known;
  }

  async function printSheet({ id, printed }: Book) {
    if (printed.map) return;
    printed.map = await load(`/paginas/${id}.webp`);
    printed.needsUpdate = true;
  }

  function centered([center, top, height]: readonly number[], aspect: number, ratio: number) {
    const width = (height * aspect) / ratio;
    return new THREE.Vector4(center - width / 2, top, width, height);
  }

  function closeup(corners: readonly Corner[], [x, y, zoom]: readonly number[], aspect: number, ratio: number) {
    const middle = [0, 1].map((axis) => {
      const values = corners.map((corner) => corner[axis]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    });
    const width = (zoom * aspect) / ratio;
    return new THREE.Vector4(middle[0] - x * width, middle[1] - y * zoom, width, zoom);
  }

  async function printLayers(book: Book) {
    if (book.layers || book.loading) return;
    book.loading = true;
    const edition = options.editions[book.id];
    const art = await load(`/arte/${book.id}.webp`, false);
    if (disposed) return;
    const { leafWidth, leafHeight } = book.goal;
    const ratio = leafWidth / leafHeight;
    const { main, left, right } = options.panels;
    const border = [4.5 / leafWidth, 4.5 / leafHeight] as const;
    const sheet = (part: 'plate' | 'figure' | 'closeup', corners: readonly Corner[], frame: THREE.Vector4) => {
      const uniforms: PrintUniforms = {
        art: { value: art }, frame: { value: frame }, ratio: { value: ratio },
        grain: { value: THREE.MathUtils.clamp(700 / leafHeight, 1, 1.6) }, slip: { value: new THREE.Vector2() }, clock: { value: 3.1 },
      };
      book.uniforms.push(uniforms);
      const mesh = new THREE.Mesh(sheetGeometry(corners, frame), printMaterial(part, edition.kind, uniforms));
      mesh.castShadow = part !== 'plate';
      mesh.receiveShadow = part !== 'figure';
      return mesh;
    };
    const inkBorder = (corners: readonly Corner[]) => {
      const mesh = new THREE.Mesh(sheetGeometry(grown(corners, ...border)), new THREE.MeshLambertMaterial({ color: edition.ink, shadowSide: THREE.DoubleSide }));
      mesh.castShadow = true;
      return mesh;
    };
    const mainFrame = centered(edition.page, edition.aspect, ratio);
    const [, , low, high] = main;
    const slope = (high[1] - low[1]) / (low[0] - high[0]);
    const body: Corner[] = [
      [-0.2, -0.16], [1.2, -0.16],
      [1.2, low[1] - slope * (1.2 - low[0])], [-0.2, high[1] + slope * (high[0] + 0.2)],
    ];
    book.layers = [
      { mesh: inkBorder(main), rest: 0.5, rise: 0 },
      { mesh: sheet('plate', main, mainFrame), rest: 0.9, rise: 0 },
      { mesh: inkBorder(left), rest: 0.7, rise: CLOSEUP_HEIGHT },
      { mesh: sheet('closeup', left, closeup(left, edition.closeups[0], edition.aspect, ratio)), rest: 1.1, rise: CLOSEUP_HEIGHT },
      { mesh: inkBorder(right), rest: 0.7, rise: CLOSEUP_HEIGHT },
      { mesh: sheet('closeup', right, closeup(right, edition.closeups[1], edition.aspect, ratio)), rest: 1.1, rise: CLOSEUP_HEIGHT },
      { mesh: sheet('figure', body, mainFrame), rest: 1.6, rise: FIGURE_HEIGHT },
    ];
    for (const { mesh } of book.layers) {
      mesh.visible = false;
      mesh.frustumCulled = false;
      book.group.add(mesh);
    }
    await renderer.compileAsync(book.group, camera, scene);
    book.loading = false;
    dirty = true;
    if (options.still) draw(1);
  }

  function placeCamera() {
    const x = eye.x + drift.x * 150;
    const y = eye.y + drift.y * 110;
    const scale = camera.near / EYE;
    camera.position.set(x, -y, EYE);
    camera.projectionMatrix.makePerspective(-x * scale, (size.width - x) * scale, y * scale, (y - size.height) * scale, camera.near, camera.far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    reading.position.set(eye.x + drift.x * size.width, -(eye.y + drift.y * 800), 330);
  }

  function applyPose(book: Book) {
    const { now, group } = book;
    group.position.set(now.x, -now.y, now.z + now.lift * LIFT_HEIGHT);
    group.rotation.z = -now.turn * (1 - now.lift * 0.8);
    book.block.scale.set(now.width, now.height, 1);
    book.staples.forEach((staple, index) => {
      const at = index ? 0.76 : 0.24;
      if (book.sideways) staple.position.set(-now.width / 2 + 3.5, now.height * (0.5 - at), THICKNESS + 1.6);
      else staple.position.set(now.width * (at - 0.5), now.height / 2 - 3.5, THICKNESS + 1.6);
      staple.rotation.z = book.sideways ? 0 : Math.PI / 2;
    });
    const live = book.layers !== null && !book.loading && now.open > 0.996;
    book.inside.material = live ? book.blank : book.printed;
    book.cover.visible = now.open < 0.98;
    bendLeaf(book);
    const left = book.sideways ? -now.width / 2 - now.leafWidth : -now.width / 2;
    const top = book.sideways ? now.height / 2 : now.height / 2 + now.leafHeight;
    for (const { mesh, rest, rise } of book.layers ?? []) {
      mesh.visible = live;
      mesh.position.set(left, top, THICKNESS + 0.8 + rest + rise * now.pop);
      mesh.scale.set(now.leafWidth, now.leafHeight, 1);
    }
    book.glint.value = -0.35 + drift.x * 1.5 + now.lift * 1.25 + (book.goal.x / size.width) * 0.5;
  }

  function awayPose(book: Book): Partial<Pose> {
    const from = book.placed ? book.now.x : book.goal.x;
    const side = from < size.width / 2 ? -1 : 1;
    return { x: side < 0 ? -book.now.width * 1.6 : size.width + book.now.width * 1.6, open: 0, pop: 0, lift: 0, turn: side * 0.5 };
  }

  function step(book: Book, delta: number) {
    if (book.delay > 0) {
      book.delay -= delta;
      return true;
    }
    const { now, goal } = book;
    const arrived = Math.abs(now.x - goal.x) + Math.abs(now.y - goal.y) < 150;
    let moving = false;
    for (const key of poseKeys) {
      let target = goal[key];
      if (key === 'open' && target === 1 && !arrived) target = 0;
      if (key === 'pop' && (now.open < 0.996 || !book.layers || book.loading)) target = 0;
      const unit = key === 'open' || key === 'pop' || key === 'lift' || key === 'turn' ? 1 : 400;
      const gap = target - now[key];
      if (Math.abs(gap) < 0.0008 * unit) {
        now[key] = target;
        if (target !== goal[key]) moving = true;
        continue;
      }
      now[key] += gap * (1 - Math.exp(-delta * speeds[key]));
      moving = true;
    }
    if (!moving && book.away) book.group.visible = false;
    return moving;
  }

  const shred = {
    texture: null as THREE.FramebufferTexture | null,
    halves: [] as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[],
    age: Infinity,
  };

  function tear(at: Rect) {
    const buffer = renderer.getDrawingBufferSize(new THREE.Vector2());
    shred.texture?.dispose();
    shred.texture = new THREE.FramebufferTexture(buffer.x, buffer.y);
    renderer.render(scene, camera);
    renderer.copyFramebufferToTexture(shred.texture);
    for (const half of shred.halves) {
      scene.remove(half);
      half.geometry.dispose();
      half.material.dispose();
    }
    shred.halves = [-1, 1].map((side) => {
      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        premultipliedAlpha: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: {
          shot: { value: shred.texture },
          size: { value: new THREE.Vector2(size.width, size.height) },
          seam: { value: new THREE.Vector2(at.x, at.y) },
          side: { value: side },
          fade: { value: 1 },
        },
        vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          uniform sampler2D shot;
          uniform vec2 size;
          uniform vec2 seam;
          uniform float side;
          uniform float fade;
          varying vec2 at;
          float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
          float rough(float v) { float cell = floor(v); float f = fract(v); return mix(hash(cell), hash(cell + 1.0), f * f * (3.0 - 2.0 * f)); }
          void main() {
            vec2 px = vec2(at.x, 1.0 - at.y) * size;
            float line = seam.x + (px.y - seam.y) * 0.24 + (rough(px.y * 0.021) - 0.5) * 74.0 + (rough(px.y * 0.13) - 0.5) * 13.0 + (rough(px.y * 0.6) - 0.5) * 4.0;
            float fiber = 5.0 + 15.0 * rough(px.y * 0.045 + 40.0) + 3.0 * rough(px.y * 0.7);
            float past = (px.x - line) * side;
            if (past < -fiber * step(0.0, side)) discard;
            vec4 color = texture2D(shot, at);
            float torn = step(past, 0.0) * step(0.6, color.a);
            color.rgb = mix(color.rgb, vec3(0.97, 0.95, 0.91) * (0.86 + 0.14 * hash(floor(px.y * 0.8) + floor(px.x))), torn);
            gl_FragColor = color * fade;
          }`,
      });
      const half = new THREE.Mesh(new THREE.PlaneGeometry(size.width, size.height), material);
      half.renderOrder = 10;
      half.frustumCulled = false;
      scene.add(half);
      return half;
    });
    shred.age = 0;
  }

  function moveShred(delta: number) {
    if (shred.age === Infinity) return false;
    shred.age += delta;
    const t = Math.min(shred.age / TEAR_SECONDS, 1);
    const away = 1 - (1 - t) ** 2.4;
    shred.halves.forEach((half, index) => {
      const side = index ? 1 : -1;
      half.position.set(size.width / 2 + side * away * size.width * 0.62, -size.height / 2 + away * 40 * side, 0);
      half.rotation.z = -side * away * 0.24;
      half.material.uniforms.fade.value = 1 - Math.max(0, (t - 0.55) / 0.45);
      half.visible = t < 1;
    });
    if (t === 1) shred.age = Infinity;
    return true;
  }

  function draw(delta: number) {
    if (options.sway && !options.still) Object.assign(pointer, { x: Math.sin(clock * 0.7) * 0.32, y: Math.cos(clock * 0.53) * 0.24 });
    const pull = 1 - Math.exp(-delta * 5);
    const wander = Math.abs(pointer.x - drift.x) + Math.abs(pointer.y - drift.y);
    drift.x += (pointer.x - drift.x) * pull;
    drift.y += (pointer.y - drift.y) * pull;
    const glide = Math.abs(eye.goalX - eye.x) + Math.abs(eye.goalY - eye.y);
    eye.x += (eye.goalX - eye.x) * pull;
    eye.y += (eye.goalY - eye.y) * pull;

    let moving = false;
    let raining = false;
    for (const book of books.values()) {
      if (!book.placed) continue;
      moving = step(book, delta) || moving;
      if (book.uniforms.length && book.now.open > 0.5) {
        const { kind } = options.editions[book.id];
        raining ||= kind === 'nanquim' || kind === 'planta';
        for (const { slip, clock: time } of book.uniforms) {
          slip.value.set(drift.x * 2, drift.y * 2);
          if (!options.still) time.value = 3.1 + clock;
        }
      }
      applyPose(book);
    }
    const tearing = moveShred(delta);
    if (!dirty && !moving && !tearing && !raining && wander < 0.0006 && glide < 0.1) return;
    if (dirty || moving) renderer.shadowMap.needsUpdate = true;
    dirty = false;
    placeCamera();
    renderer.render(scene, camera);
  }

  async function arrange(next: Arrangement) {
    const previousArrangement = arrangement;
    const previous = previousArrangement?.spread ?? null;
    arrangement = next;
    const wanted = [...next.covers.map(({ id }) => id), ...(next.spread ? [next.spread.id] : [])];
    for (const book of await Promise.all(wanted.map(fetchBook))) books.set(book.id, book);
    if (next.spread) await printSheet(books.get(next.spread.id)!);
    if (disposed || arrangement !== next) return;

    const torn = previous !== null && next.spread !== null && previous.id !== next.spread.id && books.get(previous.id)?.placed;
    if (torn && !options.still) tear({ ...next.spread!.art, x: next.spread!.art.x + next.spread!.art.width / 2, y: next.spread!.art.y + next.spread!.art.height / 2 });

    let layers: Promise<void> | null = null;
    next.covers.forEach((slot, order) => {
      const book = books.get(slot.id)!;
      const { x, y, width, height, turn } = slot;
      Object.assign(book.goal, { x, y, z: order * COVER_STEP, width, height, leafWidth: width, leafHeight: height, turn, open: 0, pop: 0 });
      if (!book.placed) {
        Object.assign(book.now, book.goal, { z: options.still ? book.goal.z : 150 + order * COVER_STEP });
        book.delay = order * 0.06;
      }
      book.sideways = book.now.open > 0.02 ? book.sideways : true;
      show(book);
    });
    if (next.spread) {
      const { id, art, page } = next.spread;
      const book = books.get(id)!;
      book.sideways = page.x > art.x;
      flipped(book.printed.map!, book.sideways);
      Object.assign(book.goal, {
        x: page.x + page.width / 2, y: page.y + page.height / 2, z: 0, width: page.width, height: page.height,
        leafWidth: art.width, leafHeight: art.height, turn: 0, open: 1, pop: 1, lift: 0,
      });
      if (!book.placed || torn) Object.assign(book.now, book.goal, { pop: options.still ? 1 : 0 });
      show(book);
      layers = printLayers(book);
      eye.goalX = art.x + art.width / 2;
      eye.goalY = art.y + art.height / 2;
    } else {
      eye.goalX = size.width / 2;
      eye.goalY = Math.min(size.height / 2, 520);
    }
    if (!previousArrangement) Object.assign(eye, { x: eye.goalX, y: eye.goalY });
    for (const book of books.values()) {
      if (wanted.includes(book.id) || !book.placed || book.away) continue;
      book.away = true;
      Object.assign(book.goal, awayPose(book));
      if (options.still || (torn && book.id === previous?.id)) {
        Object.assign(book.now, book.goal);
        book.group.visible = false;
      }
    }
    placeProps(next.props);
    applyLift();
    if (options.still) settle();
    dirty = true;
    if (options.still) draw(1);
    if (!previousArrangement) await layers;
  }

  function show(book: Book) {
    book.placed = true;
    book.away = false;
    book.group.visible = true;
  }

  function settle() {
    Object.assign(eye, { x: eye.goalX, y: eye.goalY });
    for (const { now, goal } of books.values()) Object.assign(now, goal);
  }

  function placeProps(next: Arrangement['props']) {
    for (const prop of props.splice(0)) {
      scene.remove(prop);
      discard(prop);
    }
    for (const { kind, x, y, turn } of next) {
      const prop = buildProp(kind);
      prop.position.set(x, -y, 0);
      prop.rotation.z = -turn;
      props.push(prop);
      scene.add(prop);
    }
  }

  function applyLift() {
    for (const { id, goal, away } of books.values()) goal.lift = id === lifted && !away && goal.open === 0 ? 1 : 0;
  }

  function discard(root: THREE.Object3D) {
    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.geometry.dispose();
      (child.material as THREE.MeshLambertMaterial).map?.dispose();
      (child.material as THREE.Material).dispose();
    });
  }

  let sharpness = 1;
  let frameCost = 16;
  let settled = 0;
  let previousTime = 0;
  const pixelRatio = () => Math.min(window.devicePixelRatio, 1.6, Math.sqrt(MAX_PIXELS / (size.width * size.height))) * sharpness;

  const tick = (time: number) => {
    const elapsed = previousTime ? time - previousTime : 16;
    previousTime = time;
    frameCost += (Math.min(elapsed, 60) - frameCost) * 0.06;
    if (++settled > 45 && frameCost > SLOW_FRAME_MS && pixelRatio() > MIN_PIXEL_RATIO) {
      sharpness *= 0.85;
      settled = 0;
      renderer.setPixelRatio(pixelRatio());
      dirty = true;
    }
    const delta = Math.min(elapsed, 50) / 1000;
    clock += delta;
    draw(delta);
  };

  return {
    arrange,
    draw,
    lift(id: HeroId | null) {
      lifted = id;
      applyLift();
      if (options.still) {
        settle();
        dirty = true;
        draw(1);
      }
    },
    warm(id: HeroId) {
      for (const folder of ['arte', 'paginas']) new Image().src = `/${folder}/${id}.webp`;
    },
    point(x: number, y: number) {
      if (!options.still) Object.assign(pointer, { x, y });
    },
    frame(width: number, height: number) {
      Object.assign(size, { width, height });
      renderer.setPixelRatio(pixelRatio());
      renderer.setSize(width, height, false);
      mat.scale.set(width * 1.6, height * 1.6, 1);
      mat.position.set(width / 2, -height / 2, 0);
      const middle = new THREE.Vector3(width / 2, -height / 2, 0);
      lamp.target.position.copy(middle);
      lamp.position.copy(middle).addScaledVector(LAMP, 1400);
      const view = lamp.shadow.camera;
      const reach = Math.hypot(width, height) / 2 + 120;
      Object.assign(view, { left: -reach, right: reach, top: reach, bottom: -reach, near: 200, far: 3200 });
      view.updateProjectionMatrix();
      const detail = width * height > 700_000 ? 2048 : 1536;
      if (lamp.shadow.mapSize.x !== detail) {
        lamp.shadow.mapSize.set(detail, detail);
        lamp.shadow.map?.dispose();
        lamp.shadow.map = null;
      }
      dirty = true;
      draw(0);
    },
    run(active: boolean) {
      previousTime = 0;
      renderer.setAnimationLoop(active && !options.still ? tick : null);
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      discard(scene);
      for (const { printed, blank, leaf } of books.values()) {
        printed.map?.dispose();
        printed.dispose();
        blank.dispose();
        leaf.dispose();
      }
      shred.texture?.dispose();
      lamp.dispose();
      grain.dispose();
      renderer.dispose();
    },
  };
}

export type Desk = ReturnType<typeof createDesk>;
