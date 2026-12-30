import { expect, test } from "vitest";
import { createRowScroll } from "./scroll.ts";

const rowSize = 36;

const view = 600;

const scrollOver = (rows: number) => {
  const scroll = createRowScroll();
  scroll.resize({ rows, rowSize, view });
  const last = scroll.shownRows().count * rowSize - view;
  let real = 0;
  const scrollTo = (next: number) => {
    real = Math.round(Math.max(0, Math.min(next, last)));
    scroll.scrolledTo(real);
    real = Math.round(scroll.shownTop());
  };
  return {
    scroll,
    last,
    wheel: (by: number) => scrollTo(real + by),
    drag: (share: number) => scrollTo(last * share),
    show: (row: number) => scrollTo(scroll.aimAt(row * rowSize)),
    row: () => scroll.top() / rowSize,
  };
};

test("a height the browser can draw scrolls as it is", () => {
  const { scroll, show, row, wheel } = scrollOver(100_000);
  show(99_000);
  expect([row(), scroll.shownTop(), scroll.shownRows()]).toEqual([
    99_000,
    99_000 * rowSize,
    { count: 100_000, skipped: 0 },
  ]);
  wheel(-90);
  expect(row()).toBe(98_997.5);
});

test("the scrollbar reaches both ends of ten million rows and the middle", () => {
  const { scroll, drag, row } = scrollOver(10_000_000);
  expect(scroll.shownRows().count * rowSize).toBeLessThanOrEqual(8_000_000);
  drag(1);
  expect(row()).toBeCloseTo(10_000_000 - view / rowSize, 0);
  drag(0.5);
  expect(row() / 10_000_000).toBeCloseTo(0.5, 4);
  drag(0);
  expect(row()).toBe(0);
});

test("shows the exact row asked for, from anywhere", () => {
  const { show, row, wheel } = scrollOver(10_000_000);
  for (const wanted of [5, 9_999_000, 5_000_000, 5_000_017, 27_778, 4_000_000, 9_972_222, 0]) {
    show(wanted);
    expect(Math.abs(row() - wanted)).toBeLessThan(0.02);
    wheel(180);
    wheel(-180);
    expect(Math.abs(row() - wanted)).toBeLessThan(0.05);
  }
});

test("the wheel moves by what it turns, however far, and stops only at the ends", () => {
  const { show, row, wheel } = scrollOver(10_000_000);
  for (const [from, by] of [
    [60_000, -1200],
    [9_940_000, 1200],
    [5_000_000, 1200],
  ] as const) {
    show(from);
    let wanted = from * rowSize;
    const last = 10_000_000 * rowSize - view;
    for (let turns = 0; turns < 2500; turns += 1) {
      wheel(by);
      wanted = Math.max(0, Math.min(wanted + by, last));
    }
    expect(Math.abs(row() - wanted / rowSize)).toBeLessThan(1);
  }
});

test("keeps the row in view when rows arrive or leave", () => {
  const { scroll, show, row } = scrollOver(10_000_000);
  show(200_000);
  scroll.resize({ rows: 9_000_000, rowSize, view });
  expect(row()).toBeCloseTo(200_000, 1);
  scroll.resize({ rows: 210_000, rowSize, view });
  expect([row(), scroll.shownRows().skipped]).toEqual([expect.closeTo(200_000, 1), 0]);
  scroll.resize({ rows: 8_000_000, rowSize, view });
  expect(row()).toBeCloseTo(200_000, 1);
});

test("stays at the end when rows leave there", () => {
  const { scroll, drag, row } = scrollOver(10_000_000);
  for (const rows of [9_999_995, 9_000_000]) {
    drag(1);
    scroll.resize({ rows, rowSize, view });
    expect(row()).toBeCloseTo(rows - view / rowSize, 1);
    expect(scroll.shownRows().skipped).toBe(rows - scroll.shownRows().count);
  }
});

test("a large step never goes the other way, also after a long way by wheel", () => {
  const { show, row, wheel } = scrollOver(10_000_000);
  show(5_000_000);
  for (let turns = 0; turns < 200; turns += 1) wheel(1200);
  for (const step of [-6000, -13_000, -30_000, 6000, 13_000, 30_000]) {
    const before = row();
    wheel(step);
    expect(Math.sign(row() - before)).toBe(Math.sign(step));
  }
});
