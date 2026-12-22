import { expect, test } from "vitest";
import { applyJsonPatch } from "./json-patch.ts";

test("applies every operation without touching the original", () => {
  const before = { steps: [{ label: "Read" }, { label: "Send" }], "a/b": 1 };
  const after = applyJsonPatch(before, [
    { op: "test", path: "", value: { "a/b": 1, steps: [{ label: "Read" }, { label: "Send" }] } },
    { op: "add", path: "/steps/1", value: { label: "Write" } },
    { op: "add", path: "/steps/-", value: { label: "Rest" } },
    { op: "replace", path: "/a~1b", value: 2 },
    { op: "copy", from: "/steps/0", path: "/first" },
    { op: "move", from: "/a~1b", path: "/c" },
    { op: "remove", path: "/steps/3" },
  ]);
  expect(after).toEqual({
    steps: [{ label: "Read" }, { label: "Write" }, { label: "Send" }],
    first: { label: "Read" },
    c: 2,
  });
  expect(before.steps).toHaveLength(2);
});

test("refuses a path that does not exist and keeps prototypes out of reach", () => {
  expect(() => applyJsonPatch({}, [{ op: "replace", path: "/x", value: 1 }])).toThrow('"/x"');
  expect(() => applyJsonPatch({}, [{ op: "add", path: "/__proto__/x", value: 1 }])).toThrow();
  expect(() => applyJsonPatch([1], [{ op: "add", path: "/5", value: 1 }])).toThrow('"/5"');
});
