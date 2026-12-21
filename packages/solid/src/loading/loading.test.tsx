import { createRoot, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createLoading } from "./loading.ts";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
});

const load = () => {
  const [pending, setPending] = createSignal(true);
  const { loading, dispose } = createRoot((disposeRoot) => ({
    loading: createLoading(pending),
    dispose: disposeRoot,
  }));
  flush();
  const set = (value: boolean) => {
    setPending(value);
    flush();
  };
  return { loading, finish: () => set(false), restart: () => set(true), dispose };
};

const pass = (ms: number) => {
  vi.advanceTimersByTime(ms);
  flush();
};

test("ends at once when the work finishes before the loader appears", () => {
  const { loading, finish, dispose } = load();
  expect(loading()).toBe(true);
  pass(200);
  finish();
  expect(loading()).toBe(false);
  dispose();
});

test("keeps a loader that has appeared for its minimum time", () => {
  const { loading, finish, dispose } = load();
  pass(350);
  finish();
  expect(loading()).toBe(true);
  pass(249);
  expect(loading()).toBe(true);
  pass(1);
  expect(loading()).toBe(false);
  dispose();
});

test("keeps its minimum time when work restarts while the loader is held", () => {
  const { loading, finish, restart, dispose } = load();
  pass(310);
  finish();
  pass(10);
  restart();
  pass(10);
  finish();
  pass(269);
  expect(loading()).toBe(true);
  pass(1);
  expect(loading()).toBe(false);
  restart();
  pass(200);
  finish();
  expect(loading()).toBe(false);
  dispose();
});
