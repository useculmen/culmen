import { expect, test } from "vitest";
import { createPendingEdits } from "./pending-edits.ts";

type Value = Record<string, number>;

const start = () => {
  let stored: Value = { a: 0, b: 0, live: 0 };
  let time = 0;
  const pending = createPendingEdits(
    () => stored,
    () => time,
  );
  const set = (name: string, to: number) => {
    const replay = (value: Value) => (value[name] === to ? undefined : { ...value, [name]: to });
    const result = replay(pending.value())!;
    pending.add(result, { replay, part: (value) => value[name] });
    return result;
  };
  return {
    pending,
    set,
    store: (value: Value) => (stored = value),
    wait: (by: number) => (time += by),
  };
};

test("an edit waits while other data arrives, and joins it", () => {
  const { pending, set, store } = start();
  set("a", 1);
  store({ a: 0, b: 0, live: 1 });
  expect(pending.value()).toEqual({ a: 1, b: 0, live: 1 });
  set("b", 2);
  expect(pending.value()).toEqual({ a: 1, b: 2, live: 1 });
});

test("storing the first of two edits keeps the second", () => {
  const { pending, set, store } = start();
  const first = set("a", 1);
  set("a", 2);
  store({ ...first });
  expect(pending.value()).toEqual({ a: 2, b: 0, live: 0 });
  store({ ...first, live: 1 });
  expect(pending.value()).toEqual({ a: 2, b: 0, live: 1 });
});

test("an edit ends when it is stored, or when the app stores something else in its place", () => {
  const { pending, set, store } = start();
  store(set("a", 1));
  expect(pending.value()["a"]).toBe(1);
  store({ a: 0, b: 0, live: 0 });
  expect(pending.value()["a"]).toBe(0);
  set("a", 5);
  store({ a: 3, b: 0, live: 0 });
  expect(pending.value()["a"]).toBe(3);
  store({ a: 0, b: 0, live: 1 });
  expect(pending.value()["a"]).toBe(0);
});

test("an edit that is never stored is forgotten, and a later one stays", () => {
  const { pending, set, wait } = start();
  set("a", 1);
  wait(6000);
  set("b", 1);
  wait(4000);
  expect(pending.value()).toEqual({ a: 0, b: 1, live: 0 });
  wait(6000);
  expect(pending.value()).toEqual({ a: 0, b: 0, live: 0 });
});
