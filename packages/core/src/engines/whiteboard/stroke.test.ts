import { describe, expect, test } from "vitest";
import { strokePath, strokeThrough } from "./stroke.ts";

describe("strokeThrough", () => {
  test("keeps the bends and leaves out the points between them", () => {
    const right = Array.from({ length: 50 }, (_, index) => ({ x: 10 + index, y: 20 }));
    const down = Array.from({ length: 50 }, (_, index) => ({ x: 60, y: 20 + index }));
    expect(strokeThrough([...right, ...down], 0.5)).toEqual({
      x: 10,
      y: 20,
      width: 50,
      height: 49,
      points: [0, 0, 50, 0, 50, 49],
    });
  });

  test("a press that hardly moves is a dot with a size", () => {
    const points = [
      { x: 5, y: 5 },
      { x: 5.2, y: 5 },
    ];
    expect(strokeThrough(points, 0.5)).toEqual({ x: 5, y: 5, width: 1, height: 1, points: [0, 0] });
  });

  test("a line that ends where it started is not a dot", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 0, y: 0 },
    ];
    expect(strokeThrough(points, 0.5).points).toEqual([0, 0, 40, 0, 0, 0]);
  });
});

describe("strokePath", () => {
  test("fills the size of the object", () => {
    expect(strokePath({ points: [0, 0, 50, 20] }, { width: 100, height: 20 })).toBe("M0 0L100 20");
    expect(strokePath({ points: [0, 0, 50, 0] }, { width: 50, height: 1 })).toBe("M0 0L50 0");
    expect(strokePath({ points: [0, 0] }, { width: 1, height: 1 })).toBe("M0 0h0.01");
  });
});
