import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createRunLog, createRunPlayer, createRunReplay } from "./index.ts";

let frames: ((now: number) => void)[] = [];

const draw = (now: number) => {
  for (const frame of frames.splice(0)) frame(now);
};

beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (frame: (now: number) => void) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => (frames = []));
});

afterEach(() => vi.unstubAllGlobals());

const setup = (longestGap?: number) => {
  const log = createRunLog();
  const state = (id: string, at: number, next: "running" | "done") =>
    log.report({ id, runId: "r", at, type: "run.status", status: next });
  state("1", 0, "running");
  state("2", 100, "running");
  state("3", 10_000, "done");
  let time = 0;
  let speed = 1;
  const onEnd = vi.fn();
  const player = createRunPlayer(createRunReplay(log), {
    time: () => time,
    onTime: (next) => (time = next),
    speed: () => speed,
    onEnd,
    ...(longestGap === undefined ? {} : { longestGap }),
  });
  return {
    player,
    onEnd,
    time: () => time,
    seek: (next: number) => (time = next),
    setSpeed: (next: number) => (speed = next),
  };
};

test("plays at its speed, from where the person put it", () => {
  const { player, time, seek, setSpeed } = setup();
  player.play();
  player.play();
  expect(frames).toHaveLength(1);
  draw(5000);
  draw(5016);
  expect(time()).toBe(16);
  setSpeed(10);
  draw(5032);
  expect(time()).toBe(176);
  seek(50);
  draw(5033);
  expect(time()).toBe(60);
});

test("does not count the time it was paused", () => {
  const { player, time } = setup();
  player.play();
  draw(0);
  draw(16);
  player.pause();
  expect(frames).toHaveLength(0);
  player.play();
  draw(9000);
  draw(9016);
  expect(time()).toBe(32);
});

test("cuts a long wait short and stops once at the end", () => {
  const { player, time, onEnd } = setup(200);
  player.play();
  draw(0);
  draw(400);
  expect(time()).toBe(10_000);
  expect(onEnd).toHaveBeenCalledOnce();
  expect(frames).toHaveLength(0);
});
