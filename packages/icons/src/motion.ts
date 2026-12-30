export interface Pose {
  x?: number;
  y?: number;
  turn?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
}

export const poses = {
  pop: () => ({ scale: 0.2 }),
  rise: () => ({ y: -1.2 }),
  dip: () => ({ y: 1.5 }),
  nod: () => ({ y: 1 }),
  slide: () => ({ x: 2 }),
  cross: (index) => ({ x: index % 2 ? 1.1 : -1.1 }),
  fly: () => ({ x: 1.5, y: -1.5 }),
  drive: () => ({ x: 1.5 }),
  lid: () => ({ y: -0.4, turn: -13 }),
  blink: () => ({ scaleY: -0.85 }),
  wave: () => ({ scaleX: -0.22 }),
  grow: () => ({ scaleY: -0.4 }),
  sweep: () => ({ turn: -14 }),
  tilt: () => ({ turn: 14 }),
  swing: () => ({ turn: 14 }),
  turn: () => ({ turn: 45 }),
} as const satisfies Record<string, (index: number) => Pose>;

export type Motion = keyof typeof poses | "draw";

export const MOTION_DURATION = 900;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const between = (t: number, from: number, to: number) =>
  ease(Math.min(1, Math.max(0, (t - from) / (to - from))));

const swings = [
  [0, 0],
  [0.12, 1],
  [0.3, -0.75],
  [0.48, 0.45],
  [0.66, -0.22],
  [0.84, 0.08],
  [1, 0],
] as const;

const OVERSHOOT = 0.12;

const swungAt = (t: number) =>
  swings.slice(1).reduce((sum, [to, reach], index) => {
    const [from, before] = swings[index]!;
    return sum + (reach - before) * between(t, from, to);
  }, 0);

export const playedAt = (motion: Motion, t: number) => {
  if (motion === "swing") return swungAt(t);
  const played =
    between(t, 0, 0.42) -
    (1 + OVERSHOOT) * between(t, 0.52, 0.78) +
    OVERSHOOT * between(t, 0.78, 1);
  return motion === "draw" ? Math.max(0, played) : played;
};
