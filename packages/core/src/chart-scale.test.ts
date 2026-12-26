import { expect, test } from "vitest";
import { bandScale, linearScale, niceSpan, ticksIn } from "./chart-scale.ts";

test.each([
  { span: [0, 305], count: 5, nice: [0, 350], ticks: [0, 50, 100, 150, 200, 250, 300, 350] },
  { span: [-18, 97], count: 5, nice: [-20, 100], ticks: [-20, 0, 20, 40, 60, 80, 100] },
  { span: [0.12, 0.47], count: 5, nice: [0.1, 0.5], ticks: [0.1, 0.2, 0.3, 0.4, 0.5] },
  { span: [0, 0.0003], count: 3, nice: [0, 0.0003], ticks: [0, 0.0001, 0.0002, 0.0003] },
  { span: [2019, 2026], count: 4, nice: [2018, 2026], ticks: [2018, 2020, 2022, 2024, 2026] },
  { span: [0, 0], count: 5, nice: [0, 0], ticks: [0] },
] as const)("rounds $span out to $nice", ({ span, count, nice, ticks }) => {
  expect(niceSpan(span, count)).toEqual(nice);
  expect(ticksIn(nice, count)).toEqual(ticks);
});

test("places a value between the ends, and in the middle when there is one value", () => {
  expect([0, 50, 100].map(linearScale([0, 100], [200, 0]))).toEqual([200, 100, 0]);
  expect(linearScale([5, 5], [0, 80])(5)).toBe(40);
});

test("shares the room between the bands and centers them, with one band for a repeated value", () => {
  const band = bandScale(["a", "b", "a"], [0, 220], { inner: 0.2, outer: 0.2 });
  expect(band.at("a")).toBeCloseTo(20);
  expect(band.at("b")).toBeCloseTo(120);
  expect(band.step).toBeCloseTo(100);
  expect(band.width).toBeCloseTo(80);
  expect(bandScale(["a"], [0, 100], { inner: 1, outer: 0.5 }).at("a")).toBe(50);
});
