interface Pose {
  x?: number;
  y?: number;
  turn?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
}

const poses = {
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

const play = "var(--culmen-icon-play,0)";

export function motionStyle(
  { motion, origin }: { motion: Motion; origin?: [number, number] },
  index: number,
) {
  if (motion === "draw")
    return `stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(${play}*1.1px)`;
  const pose: Pose = poses[motion](index);
  const grow = (amount = pose.scale ?? 0) => `calc(1 + ${play}*${amount})`;
  const moves = [
    (pose.x || pose.y) &&
      `translate(calc(${play}*${pose.x ?? 0}px),calc(${play}*${pose.y ?? 0}px))`,
    pose.turn && `rotate(calc(${play}*${pose.turn}deg))`,
    (pose.scale || pose.scaleX || pose.scaleY) &&
      `scale(${grow(pose.scaleX)},${grow(pose.scaleY)})`,
  ].filter(Boolean);
  const [x, y] = origin ?? [12, 12];
  return `transform-origin:${x}px ${y}px;transform:${moves.join("")}`;
}
