import { expect, test } from "vitest";
import { connectorPath, placeConnector, placeWhiteboardItems } from "./connector.ts";
import type { WhiteboardForm, WhiteboardShape } from "./contract.ts";

const shape = (id: string, x: number, y: number, form: WhiteboardForm): WhiteboardShape => ({
  id,
  kind: "shape",
  order: "a0",
  x,
  y,
  width: 100,
  height: 100,
  form,
});

const between = (
  from: WhiteboardShape,
  to: WhiteboardShape,
  line: "elbow" | "curved" | "straight" = "elbow",
) => {
  const boxes = new Map([from, to].map((box) => [box.id, box]));
  const at = { x: 0, y: 0 };
  return placeConnector(
    { from: { ...at, object: from.id }, to: { ...at, object: to.id }, line },
    (id) => boxes.get(id),
  );
};

test("a connector leaves and enters through the sides that face each other", () => {
  const start = shape("start", 0, 0, "rectangle");
  expect(between(start, shape("end", 300, 0, "diamond")).points).toEqual([
    { x: 100, y: 50 },
    { x: 300, y: 50 },
  ]);
  expect(between(start, shape("end", 300, 200, "ellipse"))).toEqual({
    x: 100,
    y: 50,
    width: 200,
    height: 200,
    points: [
      { x: 100, y: 50 },
      { x: 200, y: 50 },
      { x: 200, y: 250 },
      { x: 300, y: 250 },
    ],
  });
  expect(between(start, shape("end", 50, -300, "note" as never)).points[0]).toEqual({
    x: 50,
    y: 0,
  });
});

test.each([
  ["rectangle", 100],
  ["ellipse", 85.4],
  ["diamond", 75],
] as const)("a straight connector ends on the outline of a %s", (form, edge) => {
  const { points } = between(shape("a", 0, 0, form), shape("b", 300, 300, form), "straight");
  expect(points[0]!.x).toBeCloseTo(edge, 1);
  expect(points[1]!.x).toBeCloseTo(400 - edge, 1);
});

test("a connector between objects that overlap is still a line", () => {
  const { points } = between(shape("a", 0, 0, "rectangle"), shape("b", 40, 40, "rectangle"));
  expect(points.flatMap(({ x, y }) => [x, y]).every(Number.isFinite)).toBe(true);
});

test("an end whose object is gone stays where it was last", () => {
  const [placed] = placeWhiteboardItems({
    version: 1,
    objects: [
      {
        id: "line",
        kind: "connector",
        order: "a0",
        from: { object: "gone", x: 10, y: 20 },
        to: { x: 110, y: 20 },
      },
    ],
  });
  expect(placed).toMatchObject({ x: 10, y: 20, width: 100, height: 0 });
});

test("the path has the arrows it is asked for", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
  ];
  const heads = (arrows: "end" | "both" | "none") =>
    connectorPath(points, { arrows }, { x: 0, y: 0 }).split("M").length - 2;
  expect([heads("none"), heads("end"), heads("both")]).toEqual([0, 1, 2]);
});
