import { expect, test } from "vitest";
import { rowInPlaceOf } from "./attention-inbox.ts";

test("finds the row that followed the removed one, or the last row", () => {
  expect(rowInPlaceOf("b", ["a", "b", "c"], ["a", "c"])).toBe("c");
  expect(rowInPlaceOf("c", ["a", "b", "c"], ["a", "b"])).toBe("b");
  expect(rowInPlaceOf("a", ["a"], [])).toBeNull();
});

test("follows the next row when others arrive or leave at the same time", () => {
  expect(rowInPlaceOf("a", ["a", "b", "c"], ["new", "c"])).toBe("c");
  expect(rowInPlaceOf("b", ["a", "b"], ["x", "y", "z"])).toBe("y");
});
