import "@culmen/css/virtual-list.css";
import { describeVirtualList } from "@culmen/conformance/virtual-list";
import { Activity, Profiler, StrictMode, type ReactNode } from "react";
import { describe, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mountWith } from "../story-support/mount.tsx";
import { VirtualList } from "./index.ts";

interface Line {
  text: string;
}

const lines = (texts: readonly string[]): Line[] => texts.map((text) => ({ text }));

const keyOf = (line: Line) => line.text;

describe.each([
  ["", (list: ReactNode) => list],
  [" in StrictMode", (list: ReactNode) => <StrictMode>{list}</StrictMode>],
] as const)("the shared suite%s", (_, wrap) => {
  describeVirtualList(({ rows, class: className, ...props }, container) => {
    const { dispose, set } = mountWith(
      lines(rows),
      (items) =>
        wrap(
          <VirtualList {...props} className={className} items={items} itemKey={(row) => row.text}>
            {(row) => <button type="button">{row.text}</button>}
          </VirtualList>,
        ),
      container,
    );
    return { dispose, setRows: (next) => set(lines(next)) };
  });
});

const numbered = (from: number, count: number) =>
  lines(Array.from({ length: count }, (_, index) => `Line ${from + index}`));

const all = numbered(0, 500);

const show = <T,>(first: T, view: (given: T) => ReactNode) => {
  const container = document.body.appendChild(document.createElement("main"));
  container.style.cssText = "block-size: 200px; inline-size: 300px";
  const { dispose, set } = mountWith(first, view, container);
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  return set;
};

const list = () => document.querySelector<HTMLElement>('[role="list"]')!;

const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

const lineAt = (text: string) =>
  [...list().querySelectorAll<HTMLElement>("p")].find((line) => line.textContent === text);

const topOf = (text: string) =>
  lineAt(text)!.getBoundingClientRect().top - list().getBoundingClientRect().top;

const line = (text: ReactNode) => <p style={{ margin: 0, blockSize: "20px" }}>{text}</p>;

const scrollTo = async (top: number) => {
  list().scrollTop = top;
  await settle();
};

test("draws nothing for a scroll that needs the same rows", async () => {
  const draws = vi.fn();
  show(null, () => (
    <Profiler id="list" onRender={draws}>
      <VirtualList aria-label="Lines" items={all} itemKey={keyOf} estimateSize={20}>
        {(row) => line(row.text)}
      </VirtualList>
    </Profiler>
  ));
  await scrollTo(1002);
  draws.mockClear();
  for (const top of [1005, 1010, 1015, 1003]) await scrollTo(top);
  expect(draws).not.toHaveBeenCalled();
  await scrollTo(1025);
  expect(draws).toHaveBeenCalledTimes(1);
});

test("draws only the rows that come into view while a person scrolls", async () => {
  const drawn = vi.fn();
  show(null, () => (
    <VirtualList aria-label="Lines" items={all} itemKey={keyOf} estimateSize={50}>
      {(row) => {
        drawn(row.text);
        return line(row.text);
      }}
    </VirtualList>
  ));
  await scrollTo(1000);
  const before = new Set([...list().querySelectorAll("p")].map((row) => row.textContent));
  const kept = lineAt("Line 50") ?? list().querySelectorAll("p")[6]!;
  drawn.mockClear();
  await scrollTo(list().scrollTop + 60);
  const names = drawn.mock.calls.map(([name]) => name);
  expect(names.length).toBeGreaterThan(0);
  expect(names.filter((name) => before.has(name))).toEqual([]);
  expect(new Set(names).size).toBe(names.length);
  expect(kept.isConnected).toBe(true);
});

test("draws the rows again when the row function changes, and not when it stays", async () => {
  const drawn = vi.fn();
  const stable = (row: Line) => {
    drawn(row.text);
    return line(row.text);
  };
  const set = show({ mark: "", inline: false }, ({ mark, inline }) => (
    <VirtualList aria-label={`Lines ${mark}`} items={all} itemKey={(row) => row.text}>
      {inline ? (row) => line(`${row.text}${mark}`) : stable}
    </VirtualList>
  ));
  await settle();
  drawn.mockClear();
  set({ mark: "a", inline: false });
  expect(drawn).not.toHaveBeenCalled();
  set({ mark: "!", inline: true });
  expect(lineAt("Line 0!")).toBeDefined();
  const row = lineAt("Line 0!");
  set({ mark: "?", inline: true });
  expect(lineAt("Line 0?")).toBe(row);
});

test("draws one row when one item changes, and none when older rows load", async () => {
  const drawn = vi.fn();
  const render = (row: { id: string; text: string }) => {
    drawn(row.text);
    return line(row.text);
  };
  const first = all.map(({ text }) => ({ id: text, text }));
  const set = show(first, (items) => (
    <VirtualList aria-label="Lines" items={items} itemKey={(row) => row.id}>
      {render}
    </VirtualList>
  ));
  await scrollTo(400);
  const read = [...list().querySelectorAll("p")][7]!;
  const name = read.textContent;
  const before = topOf(name);
  drawn.mockClear();
  const changed = first.map((row) => (row.id === name ? { ...row, text: `${name} new` } : row));
  set(changed);
  expect(drawn.mock.calls).toEqual([[`${name} new`]]);
  drawn.mockClear();
  set([...numbered(-30, 30).map(({ text }) => ({ id: text, text })), ...changed]);
  await settle();
  expect(drawn.mock.calls.filter(([text]) => !String(text).startsWith("Line -"))).toEqual([]);
  expect(read.isConnected).toBe(true);
  expect(topOf(`${name} new`)).toBeCloseTo(before, 0);
});

test("counts a scroll that no event has told of yet when the items change", async () => {
  const set = show(all, (items) => (
    <VirtualList aria-label="Lines" items={items} itemKey={keyOf} estimateSize={20}>
      {(row) => line(row.text)}
    </VirtualList>
  ));
  await scrollTo(1000);
  list().scrollTop = 1040;
  set([...numbered(-30, 30), ...all]);
  expect(topOf("Line 52")).toBeCloseTo(0, 0);
  await settle();
  expect(topOf("Line 52")).toBeCloseTo(0, 0);
});

test("asks once in StrictMode, and returns to its place after React hid it", async () => {
  const onEndReached = vi.fn();
  const set = show<"visible" | "hidden">("visible", (mode) => (
    <StrictMode>
      <Activity mode={mode}>
        <VirtualList
          aria-label="Lines"
          items={all}
          itemKey={keyOf}
          startAt="end"
          onEndReached={onEndReached}
        >
          {(row) => line(row.text)}
        </VirtualList>
      </Activity>
    </StrictMode>
  ));
  await settle();
  expect(onEndReached).toHaveBeenCalledTimes(1);
  await scrollTo(list().scrollTop - 1000);
  const read = [...list().querySelectorAll("p")][8]!.textContent;
  const before = topOf(read);
  set("hidden");
  await settle();
  set("visible");
  await settle();
  expect(topOf(read)).toBeCloseTo(before, 0);
  expect(onEndReached).toHaveBeenCalledTimes(1);
});

test("keeps its rows when a focused one moves its focus inside, and leaves Home to the app", async () => {
  const onKeyDown = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
  show(null, () => (
    <VirtualList
      aria-label="Lines"
      items={all}
      itemKey={keyOf}
      onKeyDown={onKeyDown}
      overscan={undefined}
      {...({ startAt: undefined } as object)}
      estimateSize={undefined}
    >
      {(row) => (
        <p>
          <button>{row.text} a</button>
          <button>{row.text} b</button>
        </p>
      )}
    </VirtualList>
  ));
  await settle();
  const [first, second] = list().querySelectorAll("button");
  first!.focus();
  await scrollTo(6000);
  first!.focus({ preventScroll: true });
  expect(document.activeElement).toBe(first);
  second!.focus({ preventScroll: true });
  await settle();
  expect(document.activeElement).toBe(second);
  list().focus();
  const top = list().scrollTop;
  await userEvent.keyboard("{Home}");
  await settle();
  expect(onKeyDown).toHaveBeenCalled();
  expect(list().scrollTop).toBe(top);
});

test("gets past a long run of rows that draw nothing", async () => {
  show(null, () => (
    <VirtualList aria-label="Lines" items={numbered(0, 2000)} itemKey={keyOf}>
      {(row) => (Number(row.text.slice(5)) < 1000 ? null : line(row.text))}
    </VirtualList>
  ));
  await expect.poll(() => lineAt("Line 1000")).toBeTruthy();
});

test("forgets the sizes of rows that left a long list", async () => {
  const rows = numbered(0, 1200);
  const set = show(rows, (items) => (
    <VirtualList aria-label="Lines" items={items} itemKey={keyOf} estimateSize={50}>
      {(row) => line(row.text)}
    </VirtualList>
  ));
  const container = list().parentElement!;
  container.style.blockSize = "24000px";
  await settle();
  expect(list().scrollHeight).toBe(24_000);
  container.style.blockSize = "200px";
  await settle();
  set(rows.slice(0, 10));
  await settle();
  set(rows);
  await settle();
  expect(list().scrollHeight).toBeGreaterThan(50_000);
});
