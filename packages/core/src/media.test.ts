import { expect, test, vi } from "vitest";
import { mediaKeyTarget, mediaName, preloadBeside, swipeStep, swipeTarget } from "./media.ts";

test("reads a swipe only when it is long and mostly sideways", () => {
  expect(swipeStep(-80, 10)).toBe(1);
  expect(swipeStep(80, -10)).toBe(-1);
  expect(swipeStep(-30, 0)).toBe(0);
  expect(swipeStep(-80, 70)).toBe(0);
});

const reading = (direction: "ltr" | "rtl") => {
  vi.stubGlobal("getComputedStyle", () => ({ direction }));
  return {} as Element;
};

test("moves by arrow, Home and End, and mirrors the arrows from right to left", () => {
  const at = { at: 1, count: 4 };
  const keys = ["ArrowRight", "ArrowLeft", "Home", "End", "a"];
  const left = reading("ltr");
  expect(keys.map((key) => mediaKeyTarget(key, at, left))).toEqual([2, 0, 0, 3, undefined]);
  expect(swipeTarget(1, -80, 0, left)).toBe(2);
  const right = reading("rtl");
  expect(keys.map((key) => mediaKeyTarget(key, at, right))).toEqual([0, 2, 0, 3, undefined]);
  expect(swipeTarget(1, -80, 0, right)).toBe(0);
  expect(swipeTarget(1, 0, 90, right)).toBeUndefined();
  vi.unstubAllGlobals();
});

test("names an item and loads only the images beside the one shown", () => {
  expect(mediaName({ id: "a", src: "/a", alt: "A hill" })).toBe("A hill");
  expect(mediaName({ id: "a", src: "/a", alt: "A hill", name: "hill.png" })).toBe("hill.png");
  const loaded: string[] = [];
  vi.stubGlobal(
    "Image",
    class {
      set src(value: string) {
        loaded.push(value);
      }
    },
  );
  preloadBeside(
    [
      { id: "a", src: "/a", alt: "A" },
      { id: "b", src: "/b", alt: "B" },
      { id: "c", src: "/c", alt: "C", type: "video" },
    ],
    1,
  );
  expect(loaded).toEqual(["/a"]);
  vi.unstubAllGlobals();
});
