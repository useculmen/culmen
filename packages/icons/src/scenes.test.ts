import { gzipSync } from "node:zlib";
import svgpath from "svgpath";
import { expect, test } from "vitest";
import * as exports from "./scenes.ts";
import type { SceneDrawing, SceneShape } from "./scenes.ts";

const { sceneNames, ...scenes } = exports;
const fills = ["surface", "body", "quiet", "ground", "peak"];
const strokes = ["line", "faint", "peak", "mark"];
const canvas = { width: 200, height: 150 };

const pointsOf = (d: string) => {
  const points: [number, number][] = [];
  svgpath(d)
    .abs()
    .unarc()
    .iterate(([command, ...values], _index, x, y) => {
      if (command === "H") points.push([Number(values[0]), y]);
      else if (command === "V") points.push([x, Number(values[0])]);
      else
        for (let at = 0; at < values.length; at += 2)
          points.push([Number(values[at]), Number(values[at + 1])]);
    });
  return points;
};

const staysInside = ({ d, stroke, width = 3.5 }: SceneShape) => {
  const reach = stroke ? width / 2 : 0;
  return pointsOf(d).every(
    ([x, y]) => x >= reach && x <= canvas.width - reach && y >= reach && y <= canvas.height - reach,
  );
};

const markup = ({ shapes }: SceneDrawing) =>
  `<svg class="culmen-scene" viewBox="0 0 200 150" aria-hidden="true">${shapes
    .map(({ d, fill, stroke, width }) => {
      const attributes = { d, "data-fill": fill, "data-stroke": stroke, "stroke-width": width };
      return `<path${Object.entries(attributes)
        .filter(([, value]) => value !== undefined)
        .map(([name, value]) => ` ${name}="${value}"`)
        .join("")}></path>`;
    })
    .join("")}</svg>`;

test("every name has one scene", () => {
  expect(Object.values(scenes).map(({ name }) => name)).toHaveLength(sceneNames.length);
  expect(new Set(Object.values(scenes).map(({ name }) => name))).toEqual(new Set(sceneNames));
});

test.each(Object.entries(scenes))("%s keeps to the scene style", (_, scene) => {
  for (const { fill, stroke } of scene.shapes) {
    expect(fill ?? stroke).toBeDefined();
    if (fill) expect(fills).toContain(fill);
    if (stroke) expect(strokes).toContain(stroke);
  }
  expect(
    scene.shapes.filter(({ fill, stroke }) => fill === "peak" || stroke === "peak"),
  ).toHaveLength(1);
  expect(scene.shapes.filter((shape) => !staysInside(shape))).toEqual([]);
  expect(gzipSync(markup(scene)).length).toBeLessThanOrEqual(600);
});
