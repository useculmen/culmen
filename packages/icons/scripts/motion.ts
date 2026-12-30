import { poses, type Motion, type Pose } from "../src/motion.ts";

export function motionStyle(
  { motion, origin }: { motion: Motion; origin?: [number, number] },
  index: number,
) {
  const play = `var(--culmen-icon-${motion === "swing" ? "swing" : "play"},0)`;
  if (motion === "draw")
    return `stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(${play}*1.1px))`;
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
