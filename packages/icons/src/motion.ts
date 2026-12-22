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
  turn: () => ({ turn: 45 }),
} as const satisfies Record<string, (index: number) => Pose>;

export type Motion = keyof typeof poses | "draw";

export const MOTION_DURATION = 900;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const between = (t: number, from: number, to: number) =>
  ease(Math.min(1, Math.max(0, (t - from) / (to - from))));

export const playedAt = (t: number) => between(t, 0, 0.42) - between(t, 0.52, 1);
