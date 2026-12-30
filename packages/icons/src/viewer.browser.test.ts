import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { approvalIcon, deleteIcon, notificationIcon, visibleIcon } from "./models.ts";
import { createIconViewer, type IconViewer } from "./viewer.ts";

let canvas: HTMLCanvasElement;
let viewer: IconViewer;

const nextFrame = () => new Promise(requestAnimationFrame);

const holdTime = () => {
  let now = performance.now();
  const request = requestAnimationFrame;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => request(() => draw(now)));
  return (time: number) => {
    now += time;
  };
};

const picture = async () => {
  await nextFrame();
  const copy = document.createElement("canvas");
  copy.width = copy.height = 60;
  const context = copy.getContext("2d")!;
  context.drawImage(canvas, 0, 0, 60, 60);
  return context.getImageData(0, 0, 60, 60).data;
};

const difference = (a: Uint8ClampedArray, b: Uint8ClampedArray) =>
  a.reduce((sum, value, i) => sum + Math.abs(value - b[i]!), 0) / a.length;

const settled = async () => {
  let before = await picture();
  while (!before.some((value) => value > 0)) before = await picture();
  for (let still = 0; still < 3;) {
    const now = await picture();
    still = difference(before, now) === 0 ? still + 1 : 0;
    before = now;
  }
  return before;
};

beforeEach(async () => {
  await commands.emulateReducedMotion(true);
  canvas = document.createElement("canvas");
  canvas.style.cssText = "inline-size: 60px; block-size: 60px";
  const getContext = canvas.getContext.bind(canvas) as (type: string, options: object) => null;
  canvas.getContext = (type: string, options = {}) =>
    getContext(type, { ...options, preserveDrawingBuffer: true });
  document.body.append(canvas);
  viewer = createIconViewer(canvas, { icon: approvalIcon, label: "Approved" });
});

afterEach(async () => {
  viewer.dispose();
  canvas.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  await commands.emulateReducedMotion(false);
});

test("is an image with a label", () => {
  expect(canvas.getAttribute("role")).toBe("img");
  expect(canvas.getAttribute("aria-label")).toBe("Approved");
});

test("turns with the arrow keys and turns back when it loses focus", async () => {
  const rest = await settled();
  canvas.focus();
  await userEvent.keyboard("{ArrowRight}{ArrowRight}");
  expect(difference(rest, await settled())).toBeGreaterThan(1);
  canvas.blur();
  expect(difference(rest, await settled())).toBe(0);
});

test("rests straight or tilted", async () => {
  const straight = await settled();
  viewer.update({ view: "tilted" });
  expect(difference(straight, await settled())).toBeGreaterThan(1);
  viewer.update({ view: "straight" });
  expect(difference(straight, await settled())).toBe(0);
});

test("shows another icon and finish", async () => {
  const approval = await settled();
  viewer.update({ icon: deleteIcon, label: "Delete" });
  const deletion = await settled();
  expect(difference(approval, deletion)).toBeGreaterThan(1);
  expect(canvas.getAttribute("aria-label")).toBe("Delete");
  viewer.update({ finish: "graphite" });
  expect(difference(deletion, await settled())).toBeGreaterThan(1);
});

test.each([approvalIcon, deleteIcon, notificationIcon, visibleIcon])(
  "plays the motion of $name and returns to rest",
  async (icon) => {
    await commands.emulateReducedMotion(false);
    viewer.update({ icon });
    const rest = await settled();
    const passTime = holdTime();
    viewer.play();
    passTime(420);
    expect(difference(rest, await picture())).toBeGreaterThan(0.2);
    passTime(700);
    expect(difference(rest, await settled())).toBe(0);
  },
);

test("does not move for people who ask for less motion", async () => {
  const rest = await settled();
  viewer.play();
  await new Promise((resolve) => setTimeout(resolve, 420));
  expect(difference(rest, await picture())).toBe(0);
});

test("keeps its size on a sharp screen when the page sets none", async () => {
  vi.stubGlobal("devicePixelRatio", 2);
  canvas.style.removeProperty("inline-size");
  canvas.style.removeProperty("block-size");
  await nextFrame();
  await nextFrame();
  const { clientWidth, clientHeight } = canvas;
  for (let frames = 0; frames < 6; frames++) await nextFrame();
  expect([canvas.clientWidth, canvas.clientHeight]).toEqual([clientWidth, clientHeight]);
  expect([canvas.width, canvas.height]).toEqual([2 * clientWidth, 2 * clientHeight]);
});
