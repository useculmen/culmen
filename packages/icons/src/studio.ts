import {
  ACESFilmicToneMapping,
  Color,
  Curve,
  DirectionalLight,
  Euler,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  type Material,
  Path,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Shape,
  ShapeUtils,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import type { Finish, Surface } from "./finishes.ts";
import type { IconShape } from "./model.ts";
import { poses, type Pose } from "./motion.ts";

const DEPTH = 5;
const FRONT = DEPTH / 2;
const PEAK_WIDTH = 2.4;
const SMALLEST_BEVEL = 0.3;
const EDGE_INSET = 1.9;
const SHARPEST_BEND = 0.35;
const CURVE_STEPS = 28;
const TUBE_SIDES = 20;
const LIFT = 1.6;

export interface Turn {
  down: number;
  side: number;
}

export const views = {
  straight: { down: 0, side: 0 },
  tilted: { down: 0.12, side: -0.24 },
} as const satisfies Record<string, Turn>;

export type View = keyof typeof views;

const loader = new SVGLoader();
const parse = (path: string) =>
  loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`).paths;

function enamel(
  { color, edge }: Surface,
  { roughness = 0.32, metalness = 0 }: Finish,
  opacity = 1,
) {
  const material = new MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    transparent: opacity < 1,
    opacity,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.edge = { value: new Color(edge) };
    shader.fragmentShader = `uniform vec3 edge;\n${shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float facing = abs(dot(normalize(vNormal), normalize(vViewPosition)));
      outgoingLight = mix(outgoingLight, edge, smoothstep(0.12, 0.62, pow(1.0 - facing, 2.0)));
      #include <opaque_fragment>`,
    )}`;
  };
  return material;
}

interface Section {
  mesh: Mesh;
  from: number;
  to: number;
}

interface Run {
  line: Polyline;
  tip: Mesh;
  sections: Section[];
}

interface Piece {
  group: Group;
  role: "base" | "peak";
  index: number;
  runs: Run[];
}

export interface Built {
  turned: Group;
  pieces: Piece[];
  shape: IconShape;
}

function solidMesh(geometry: ExtrudeGeometry | TubeGeometry | SphereGeometry, material: Material) {
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function withoutRepeats(points: Vector2[]) {
  const kept: Vector2[] = [];
  for (const point of points)
    if (!kept.length || point.distanceTo(kept.at(-1)!) > 0.012) kept.push(point);
  while (kept.length > 3 && kept[0]!.distanceTo(kept.at(-1)!) < 0.012) kept.pop();
  return kept;
}

function insetFolds(points: Vector2[], inset: number) {
  const corner = (i: number) => {
    const before = points.at(i - 1)!;
    const at = points.at(i)!;
    const after = points[(i + 1) % points.length]!;
    const arriving = at.clone().sub(before).normalize();
    const leaving = after.clone().sub(at).normalize();
    const reach = inset / Math.max(0.2, 1 + arriving.dot(leaving));
    return new Vector2(
      at.x - (arriving.y + leaving.y) * reach,
      at.y + (arriving.x + leaving.x) * reach,
    );
  };
  return points.some((point, i) => {
    const next = (i + 1) % points.length;
    const edge = points[next]!.clone().sub(point);
    return corner(next).sub(corner(i)).dot(edge) < 0;
  });
}

function bevelFor(points: Vector2[], widest: number) {
  const inward = ShapeUtils.isClockWise(points) ? -1 : 1;
  let bevel = widest;
  while (bevel > SMALLEST_BEVEL && insetFolds(points, bevel * inward)) bevel -= 0.05;
  return bevel;
}

function slab(path: string, depth: number, widestBevel: number, z: number, material: Material) {
  const group = new Group();
  for (const outline of parse(path).flatMap((parsed) => parsed.toShapes())) {
    const { shape, holes } = outline.extractPoints(CURVE_STEPS);
    const points = withoutRepeats(shape);
    const bevel = bevelFor(points, widestBevel);
    const smooth = new Shape(points);
    smooth.holes = holes.map((hole) => new Path(withoutRepeats(hole)));
    const geometry = new ExtrudeGeometry(smooth, {
      depth: depth - 2 * bevel,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 7,
      curveSegments: CURVE_STEPS,
    });
    geometry.translate(0, 0, z - depth / 2 + bevel);
    group.add(solidMesh(geometry, material));
  }
  return group;
}

class Polyline extends Curve<Vector3> {
  readonly points: Vector3[];
  readonly reached = [0];

  constructor(points: Vector3[]) {
    super();
    this.points = points;
    for (let i = 1; i < points.length; i++)
      this.reached.push(this.reached[i - 1]! + points[i]!.distanceTo(points[i - 1]!));
  }

  get length() {
    return this.reached.at(-1)!;
  }

  override getPoint(t: number, target = new Vector3()) {
    const distance = this.length * t;
    let i = 1;
    while (i < this.reached.length - 1 && this.reached[i]! < distance) i++;
    const from = this.reached[i - 1]!;
    return target.lerpVectors(
      this.points[i - 1]!,
      this.points[i]!,
      (distance - from) / (this.reached[i]! - from || 1),
    );
  }
}

function shortenStart(points: Vector3[], length: number) {
  const kept = points.map((point) => point.clone());
  let left = length;
  while (left > 0 && kept.length > 1) {
    const step = kept[0]!.distanceTo(kept[1]!);
    if (step > left) {
      kept[0]!.lerp(kept[1]!, left / step);
      break;
    }
    left -= step;
    kept.shift();
  }
  return kept;
}

function keepInside(points: Vector3[], edges: Vector2[]) {
  const overlap = ({ x, y }: Vector3) =>
    EDGE_INSET - Math.min(...edges.map((edge) => Math.hypot(edge.x - x, edge.y - y)));
  const start = overlap(points[0]!);
  const end = overlap(points.at(-1)!);
  return shortenStart(shortenStart(points, start).toReversed(), end);
}

function tube(path: string, radius: number, z: number, material: Material, edges?: Vector2[]) {
  const group = new Group();
  const runs: Run[] = [];
  const ball = new SphereGeometry(radius, 24, 18);
  const addBall = (at: Vector3) => {
    const mesh = solidMesh(ball, material);
    mesh.position.copy(at);
    group.add(mesh);
    return mesh;
  };
  for (const run of parse(path).flatMap((parsed) => parsed.subPaths)) {
    let points = run
      .getPoints(CURVE_STEPS)
      .map(({ x, y }) => new Vector3(x, y, z))
      .filter((point, i, all) => i === 0 || point.distanceTo(all[i - 1]!) > 0.001);
    if (points.length < 2) continue;
    if (edges) points = keepInside(points, edges);
    const line = new Polyline(points);
    const sections: Section[] = [{ mesh: addBall(points[0]!), from: 0, to: 0 }];
    const tip = addBall(points.at(-1)!);
    let start = 0;
    for (let i = 1; i < points.length; i++) {
      const last = i === points.length - 1;
      const bends =
        !last &&
        points[i]!.clone()
          .sub(points[i - 1]!)
          .angleTo(points[i + 1]!.clone().sub(points[i]!)) > SHARPEST_BEND;
      if (!bends && !last) continue;
      const stretch = new Polyline(points.slice(start, i + 1));
      const steps = Math.max((i - start) * 2, Math.ceil(stretch.length * 3));
      const mesh = solidMesh(new TubeGeometry(stretch, steps, radius, TUBE_SIDES), material);
      group.add(mesh);
      sections.push({ mesh, from: line.reached[start]!, to: line.reached[i]! });
      if (bends)
        sections.push({
          mesh: addBall(points[i]!),
          from: line.reached[i]!,
          to: line.reached[i]!,
        });
      start = i;
    }
    runs.push({ line, tip, sections });
  }
  return { group, runs };
}

export function buildIcon(shape: IconShape, finish: Finish): Built {
  const { body = [], ring = [], line, detail, spots = [], peak, peakWidth = PEAK_WIDTH } = shape;
  const plain = !peak && !spots.length;
  const base = enamel(plain ? finish.peak : finish.base, finish, plain ? 1 : finish.opacity);
  const accent = enamel(finish.peak, finish);
  const raised = body.length > 0;
  const pieces: Piece[] = [];
  const add = (role: Piece["role"], group: Group, runs: Run[] = [], index = 0) =>
    pieces.push({ group, role, index, runs });
  const addTube = (role: Piece["role"], ...options: Parameters<typeof tube>) => {
    const { group, runs } = tube(...options);
    add(role, group, runs);
  };

  for (const path of body) add("base", slab(path, DEPTH, 1.3, 0, base));
  for (const path of ring) {
    addTube("base", path, 1.35, 0, base);
    add("base", slab(path, 0.9, 0.3, 0, enamel(finish.base, finish, 0.38)));
  }
  if (line) addTube("base", line, 1.15, 0, base);
  if (detail) {
    const edges = body.flatMap((path) =>
      parse(path).flatMap(({ subPaths }) => subPaths.flatMap((run) => run.getSpacedPoints(200))),
    );
    addTube("base", detail, 0.62, FRONT, enamel(finish.detail, finish), edges);
  }
  if (peak) addTube("peak", peak, peakWidth / 2, raised ? FRONT + 0.35 : 0, accent);
  for (const [index, path] of spots.entries())
    add("peak", slab(path, 3.4, 1.05, raised ? FRONT + 0.6 : 0.6, accent), [], index);

  const upright = new Group();
  upright.add(...pieces.map(({ group }) => group));
  upright.position.set(-12, 12, 0);
  upright.scale.y = -1;
  const turned = new Group();
  turned.add(upright);
  return { turned, pieces, shape };
}

function drawUpTo({ line, tip, sections }: Run, share: number) {
  const reached = line.length * share;
  tip.position.copy(line.getPoint(share));
  tip.visible = share > 0.02;
  for (const { mesh, from, to } of sections) {
    const part = from === to ? 1 : Math.min(1, (reached - from) / (to - from));
    mesh.visible = tip.visible && reached >= from && part > 0;
    if (from === to) continue;
    const turn = TUBE_SIDES * 6;
    const count = mesh.geometry.index!.count;
    mesh.geometry.setDrawRange(0, part === 1 ? Infinity : Math.ceil((count * part) / turn) * turn);
  }
}

function pose(group: Group, motion: Pose, [x, y]: [number, number], played: number, lift: number) {
  const { scale = 0, scaleX = scale, scaleY = scale, turn = 0 } = motion;
  const swing = scaleX && !scale ? Math.acos(1 + scaleX * played) : 0;
  new Matrix4()
    .makeTranslation(
      x + (motion.x ?? 0) * played,
      y + (motion.y ?? 0) * played,
      scale ? lift * played : 0,
    )
    .multiply(
      new Matrix4().makeRotationFromEuler(new Euler(0, -swing, MathUtils.degToRad(turn * played))),
    )
    .multiply(new Matrix4().makeScale(1 + scale * played, 1 + scaleY * played, 1 + scale * played))
    .multiply(new Matrix4().makeTranslation(-x, -y, 0))
    .decompose(group.position, group.quaternion, group.scale);
}

export function moveIcon({ pieces, shape }: Built, played: number) {
  const { motion, origin = [12, 12], moves } = shape;
  for (const { group, role, index, runs } of pieces) {
    if (motion === "draw") {
      if (role === "peak") for (const run of runs) drawUpTo(run, 1 - played);
    } else if (role === "peak" || moves === "all")
      pose(group, poses[motion](index), origin, played, moves === "all" ? 0 : LIFT);
  }
}

export const turnIcon = ({ turned }: Built, { down, side }: Turn) =>
  turned.rotation.set(down, side, 0);

export function discardIcon({ turned }: Built) {
  turned.removeFromParent();
  turned.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    part.geometry.dispose();
    part.material.dispose();
  });
}

export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.62;
  scene.environmentRotation.x = -0.5;

  const key = new DirectionalLight("#fff", 2.1);
  key.position.set(-14, 22, 26);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -18, bottom: -18, right: 18, top: 18, far: 80 });
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.06;
  const rim = new DirectionalLight("#8fb0ff", 1.6);
  rim.position.set(18, -6, -8);
  scene.add(key, rim);

  const camera = new PerspectiveCamera(22, 1, 1, 200);
  camera.position.z = 66;

  return { renderer, scene, camera };
}
