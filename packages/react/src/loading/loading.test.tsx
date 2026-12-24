import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mountWith } from "../story-support/mount.tsx";
import { useLoading } from "./index.ts";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function Loader({ pending }: { pending: boolean }) {
  return <output>{String(useLoading(pending))}</output>;
}

const load = () => {
  const root = document.createElement("div");
  const { dispose, set } = mountWith(true, (pending) => <Loader pending={pending} />, root);
  const pass = (ms: number) => {
    vi.advanceTimersByTime(ms);
    set(isPending);
  };
  let isPending = true;
  const change = (next: boolean) => {
    isPending = next;
    set(next);
  };
  return {
    loading: () => root.textContent === "true",
    pass,
    finish: () => change(false),
    restart: () => change(true),
    dispose,
  };
};

test("ends at once when the work finishes before the loader appears", () => {
  const { loading, finish, pass, dispose } = load();
  expect(loading()).toBe(true);
  pass(200);
  finish();
  expect(loading()).toBe(false);
  dispose();
});

test("keeps a loader that has appeared for its minimum time", () => {
  const { loading, finish, pass, dispose } = load();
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
  const { loading, finish, restart, pass, dispose } = load();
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

test("ends at once when the work took longer than the minimum time", () => {
  const { loading, finish, pass, dispose } = load();
  pass(2000);
  expect(loading()).toBe(true);
  finish();
  expect(loading()).toBe(false);
  dispose();
});
