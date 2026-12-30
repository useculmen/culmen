import { finishes, type Finish, type FinishName } from "./finishes.ts";
import type { IconModel } from "./model.ts";
import { MOTION_DURATION, playedAt } from "./motion.ts";
import {
  buildIcon,
  createStage,
  discardIcon,
  moveIcon,
  turnIcon,
  views,
  type Built,
  type Turn,
  type View,
} from "./studio.ts";

export type { IconModel } from "./model.ts";
export { finishes, type Finish, type FinishName } from "./finishes.ts";
export type { View } from "./studio.ts";

export interface IconViewerOptions {
  icon: IconModel;
  label: string;
  finish?: FinishName | Finish;
  view?: View;
}

export interface IconViewer {
  update: (options: Partial<IconViewerOptions>) => void;
  play: () => void;
  dispose: () => void;
}

const UNSIZED = "16rem";
const STEP = 0.2;
const DRAG = 0.01;
const FURTHEST_DOWN = 1;
const CATCH_UP = 0.14;
const SETTLED = 0.001;

const arrows: Record<string, { down: number; side: number }> = {
  ArrowLeft: { down: 0, side: -STEP },
  ArrowRight: { down: 0, side: STEP },
  ArrowUp: { down: -STEP, side: 0 },
  ArrowDown: { down: STEP, side: 0 },
};

export function createIconViewer(
  canvas: HTMLCanvasElement,
  options: IconViewerOptions,
): IconViewer {
  const { renderer, scene, camera } = createStage(canvas);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const listening = new AbortController();
  const { signal } = listening;
  let current = options;
  let icon: Built | undefined;
  const resting = (): Turn => views[current.view ?? "straight"];
  let turn = resting();
  let target = resting();
  let grabbed: { x: number; y: number; from: Turn } | undefined;
  let playing: number | undefined;
  let frame = 0;

  const draw = (now: number) => {
    frame = 0;
    if (!icon) return;
    const share = calm.matches ? 1 : CATCH_UP;
    turn = {
      down: turn.down + (target.down - turn.down) * share,
      side: turn.side + (target.side - turn.side) * share,
    };
    if (playing !== undefined) {
      const t = (now - playing) / MOTION_DURATION;
      moveIcon(icon, t < 1 ? playedAt(icon.shape.motion, Math.max(0, t)) : 0);
      if (t >= 1) playing = undefined;
    }
    turnIcon(icon, turn);
    renderer.render(scene, camera);
    const left = Math.abs(target.down - turn.down) + Math.abs(target.side - turn.side);
    if (playing !== undefined || left > SETTLED) request();
  };
  const request = () => {
    frame ||= requestAnimationFrame(draw);
  };
  const turnTo = (down: number, side: number) => {
    target = { down: Math.max(-FURTHEST_DOWN, Math.min(FURTHEST_DOWN, down)), side };
    request();
  };
  const rest = () => {
    grabbed = undefined;
    const { down, side } = resting();
    turnTo(down, side);
  };

  const build = () => {
    if (icon) discardIcon(icon);
    const { finish = "porcelain" } = current;
    icon = buildIcon(current.icon, typeof finish === "string" ? finishes[finish] : finish);
    scene.add(icon.turned);
    playing = undefined;
    request();
  };

  const sizes = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    request();
  });

  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", options.label);
  canvas.setAttribute("aria-keyshortcuts", Object.keys(arrows).join(" "));
  canvas.style.touchAction = "pan-y";
  canvas.style.contain = "size";
  canvas.style.containIntrinsicSize = UNSIZED;

  canvas.addEventListener(
    "keydown",
    (event) => {
      const arrow = arrows[event.key];
      if (event.altKey || event.ctrlKey || event.metaKey || !arrow) return;
      event.preventDefault();
      turnTo(target.down + arrow.down, target.side + arrow.side);
    },
    { signal },
  );
  canvas.addEventListener("blur", rest, { signal });
  canvas.addEventListener(
    "pointerdown",
    ({ clientX, clientY, pointerId }) => {
      grabbed = { x: clientX, y: clientY, from: target };
      canvas.setPointerCapture(pointerId);
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      if (!grabbed) return;
      turnTo(
        grabbed.from.down + (clientY - grabbed.y) * DRAG,
        grabbed.from.side + (clientX - grabbed.x) * DRAG,
      );
    },
    { signal },
  );
  canvas.addEventListener("pointerup", rest, { signal });
  canvas.addEventListener("pointercancel", rest, { signal });

  build();
  sizes.observe(canvas);

  return {
    update(changes) {
      const before = current;
      current = { ...current, ...changes };
      canvas.setAttribute("aria-label", current.label);
      if (before.icon !== current.icon || before.finish !== current.finish) build();
      if (before.view !== current.view) rest();
    },
    play() {
      if (calm.matches) return;
      playing = performance.now();
      request();
    },
    dispose() {
      cancelAnimationFrame(frame);
      listening.abort();
      sizes.disconnect();
      if (icon) discardIcon(icon);
      icon = undefined;
      renderer.dispose();
    },
  };
}
