import { expect, test } from "vitest";
import { signatureSvg, strokePath, withoutLastStroke } from "./signature.ts";

test("draws a dot for one point and a curve that ends at the last point", () => {
  expect(strokePath([{ x: 1.04, y: 2 }])).toBe("M1 2l0 0");
  expect(
    strokePath([
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 20, y: 0 },
    ]),
  ).toBe("M0 0Q0 0 5 5Q10 10 15 5L20 0");
});

test("removes the last stroke, and nothing from an empty path", () => {
  expect(withoutLastStroke("M1 1L2 2M3 3L4 4")).toBe("M1 1L2 2");
  expect(withoutLastStroke("")).toBe("");
});

test("escapes what a person typed", () => {
  expect(signatureSvg({ type: "typed", text: `<b>"A" & B` })).toContain(
    "&lt;b&gt;&quot;A&quot; &amp; B</text>",
  );
});
