import {
  ACESFilmicToneMapping,
  Color,
  Curve,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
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
import type { Drawing } from "./draw.ts";

const finish = {
  base: { color: "#e3eafc", edge: "#2c4290" },
  detail: { color: "#8f9dbf", edge: "#2c4290" },
  peak: { color: "#1433e6", edge: "#0a1a8c" },
};

const DEPTH = 5;
const FRONT = DEPTH / 2;
const TURN = { down: 0.12, side: -0.24 };
const SMALLEST_BEVEL = 0.3;
const EDGE_INSET = 1.9;
const SHARPEST_BEND = 0.35;
const CURVE_STEPS = 28;

const loader = new SVGLoader();
const parse = (path: string) =>
  loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`).paths;

function enamel({ color, edge }: { color: string; edge: string }, opacity = 1) {
  const material = new MeshPhysicalMaterial({
    color,
    roughness: 0.32,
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

  override getPoint(t: number, target = new Vector3()) {
    const distance = this.reached.at(-1)! * t;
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
  const ball = new SphereGeometry(radius, 24, 18);
  const addBall = (at: Vector3) => {
    const mesh = solidMesh(ball, material);
    mesh.position.copy(at);
    group.add(mesh);
  };
  for (const run of parse(path).flatMap((parsed) => parsed.subPaths)) {
    let points = run
      .getPoints(CURVE_STEPS)
      .map(({ x, y }) => new Vector3(x, y, z))
      .filter((point, i, all) => i === 0 || point.distanceTo(all[i - 1]!) > 0.001);
    if (points.length < 2) continue;
    if (edges) points = keepInside(points, edges);
    addBall(points[0]!);
    addBall(points.at(-1)!);
    let start = 0;
    for (let i = 1; i < points.length; i++) {
      const last = i === points.length - 1;
      const bends =
        !last &&
        points[i]!.clone()
          .sub(points[i - 1]!)
          .angleTo(points[i + 1]!.clone().sub(points[i]!)) > SHARPEST_BEND;
      if (!bends && !last) continue;
      const line = new Polyline(points.slice(start, i + 1));
      const steps = Math.max((i - start) * 2, Math.ceil(line.reached.at(-1)! * 3));
      group.add(solidMesh(new TubeGeometry(line, steps, radius, 20), material));
      if (bends) addBall(points[i]!);
      start = i;
    }
  }
  return group;
}

function model({ body = [], ring = [], line, detail, spots = [], peak }: Drawing) {
  const plain = !peak && !spots.length;
  const base = enamel(plain ? finish.peak : finish.base);
  const pane = enamel(finish.base, 0.38);
  const accent = enamel(finish.peak);
  const raised = body.length > 0;
  const parts = new Group();
  for (const path of body) parts.add(slab(path, DEPTH, 1.3, 0, base));
  for (const path of ring) parts.add(tube(path, 1.35, 0, base), slab(path, 0.9, 0.3, 0, pane));
  if (line) parts.add(tube(line, 1.15, 0, base));
  const edges = body.flatMap((path) =>
    parse(path).flatMap(({ subPaths }) => subPaths.flatMap((run) => run.getSpacedPoints(200))),
  );
  if (detail) parts.add(tube(detail, 0.62, FRONT, enamel(finish.detail), edges));
  if (peak) parts.add(tube(peak, 1.2, raised ? FRONT + 0.35 : 0, accent));
  for (const path of spots) parts.add(slab(path, 3.4, 1.05, raised ? FRONT + 0.6 : 0.6, accent));
  parts.position.set(-12, 12, 0);
  parts.scale.y = -1;
  const turned = new Group();
  turned.add(parts);
  turned.rotation.set(TURN.down, TURN.side, 0);
  return turned;
}

export function createStudio(size: number) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.62;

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

  return (drawing: Drawing) => {
    const icon = model(drawing);
    scene.add(icon);
    renderer.render(scene, camera);
    scene.remove(icon);
    icon.traverse((part) => {
      if (part instanceof Mesh) part.geometry.dispose();
    });
    return renderer.domElement.toDataURL("image/webp", 0.9);
  };
}
