import { expect, test } from "vitest";
import { sentAfter } from "./index.ts";

test("a value that arrives takes the ones sent before it with it", () => {
  const sent = [{ query: "a" }, { query: "ad" }, { query: "ada" }];
  expect(sentAfter(sent, { query: "a" })).toEqual(sent.slice(1));
  expect(sentAfter(sent, { query: "ada" })).toEqual([]);
});

test("a value that is sent twice arrives twice", () => {
  expect(sentAfter(["a", "ab", "a"], "a")).toEqual(["ab", "a"]);
});

test("a value that nobody sent comes from outside", () => {
  expect(sentAfter(["a", "ad"], "reed")).toBeNull();
  expect(sentAfter([], "")).toBeNull();
});
