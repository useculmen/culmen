import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { Reference } from "../../reference.ts";
import { createPointing } from "./pointing.ts";

const row = (id: string): Reference => ({ surface: "list", kind: "items", items: [id], label: id });

let time = 0;
let stops: (() => void)[] = [];

const setup = () => {
  const pointing = createPointing({
    now: () => time,
    thingAt: (element) => {
      const thing = element.closest("[data-id]");
      return thing ? { reference: row(thing.getAttribute("data-id")!), element: thing } : undefined;
    },
  });
  const start = () => {
    const stop = pointing.start();
    stops.push(stop);
    return stop;
  };
  const pointed = () => pointing.moments().map(({ by, reference }) => `${by} ${reference.label}`);
  return { pointing, pointed, start };
};

const over = (id: string, pointerType = "mouse") =>
  document
    .querySelector(`[data-id="${id}"]`)!
    .dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType }));

const marked = () =>
  [...document.querySelectorAll("[data-culmen-pointed]")].map((thing) =>
    thing.getAttribute("data-id"),
  );

beforeEach(() => {
  time = 1000;
  stops = [];
  document.body.innerHTML = ["copy", "draw", "build"]
    .map((id) => `<div data-id="${id}"><button>${id}</button></div>`)
    .join("");
});

afterEach(() => {
  for (const stop of stops) stop();
  document.body.replaceChildren();
});

test("a pointer that rests on a thing points at it, and one that passes over does not", () => {
  const { pointed, pointing, start } = setup();
  start();
  over("copy");
  time += 100;
  over("draw");
  expect(pointed()).toEqual([]);
  time += 300;
  over("build");
  time += 300;
  expect(pointed()).toEqual(["rest draw", "rest build"]);
  expect(pointing.moments()[0]).toMatchObject({ from: 1100, to: 1400 });
});

test("a finger points with a press and not by moving over things", () => {
  const { pointed, start } = setup();
  start();
  over("copy", "touch");
  time += 500;
  expect(pointed()).toEqual([]);
  document
    .querySelector("button")!
    .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  expect(pointed()).toEqual(["press copy"]);
});

test("focus points at a thing only when a key moved it there", async () => {
  const { pointed, start } = setup();
  start();
  await userEvent.click(page.getByRole("button", { name: "copy" }));
  time += 500;
  expect(pointed()).toContain("press copy");
  expect(pointed()).not.toContain("focus copy");
  await userEvent.keyboard("{Tab}");
  time += 500;
  expect(pointed()).toContain("focus draw");
});

test("listens until the last user stops", () => {
  const { pointed, start } = setup();
  const [first, second] = [start(), start()];
  first();
  first();
  over("copy");
  time += 500;
  expect(pointed()).toEqual(["rest copy"]);
  second();
  over("draw");
  time += 500;
  expect(pointed()).toEqual([]);
});

test("marks only what was pointed at last, and nothing after the end", () => {
  const { pointing, start } = setup();
  const stop = start();
  for (const id of ["copy", "draw"]) {
    over(id);
    time += 500;
    pointing.mark(pointing.moments().slice(-1));
    expect(marked()).toEqual([id]);
  }
  stop();
  expect(marked()).toEqual([]);
});
