import { poses, type Motion, type Pose } from "../src/motion.ts";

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
