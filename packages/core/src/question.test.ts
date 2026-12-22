import { expect, test } from "vitest";
import { answerKey, pickedByKey } from "./question.ts";

const press = {
  key: "1",
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  repeat: false,
  isComposing: false,
  keyCode: 49,
  defaultPrevented: false,
};

test("gives the first nine answers a key", () => {
  expect([0, 8, 9].map(answerKey)).toEqual(["1", "9", undefined]);
});

test("reads a digit from 1 to 9 as the answer in that place", () => {
  expect(["1", "9", "0", "a", "F1"].map((key) => pickedByKey({ ...press, key }))).toEqual([
    0,
    8,
    undefined,
    undefined,
    undefined,
  ]);
});

test.each([
  { altKey: true },
  { ctrlKey: true },
  { metaKey: true },
  { repeat: true },
  { isComposing: true },
  { keyCode: 229 },
  { defaultPrevented: true },
])("ignores a digit pressed with %o", (change) => {
  expect(pickedByKey({ ...press, ...change })).toBeUndefined();
});
