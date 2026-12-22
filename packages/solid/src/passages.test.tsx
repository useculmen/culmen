import {
  passageBlocks,
  passageBoxes,
  passageFinder,
  passageOf,
  passageRanges,
  scrollToPassage,
  selectPassage,
} from "@culmen/core";
import { afterEach, describe, expect, test } from "vitest";

const mount = (html: string) => {
  const root = document.body.appendChild(document.createElement("div"));
  root.style.font = "16px/24px monospace";
  root.innerHTML = html;
  return root;
};

const between = (from: Node, start: number, to: Node, end: number) => {
  const range = document.createRange();
  range.setStart(from, start);
  range.setEnd(to, end);
  return range;
};

const textOf = (root: Element, start: number, end: number) =>
  passageRanges(root, { start, end }).map(String).join("|");

afterEach(() => {
  document.body.replaceChildren();
  scrollTo(0, 0);
});

describe("passages in the DOM", () => {
  test("give offsets in the plain text, whatever elements the text is in", () => {
    const root = mount("<p>Read <b>the <i>whole</i></b> plan</p>");
    const range = between(root.querySelector("b")!.firstChild!, 0, root.querySelector("i")!, 1);
    const passage = passageOf(root, range)!;
    expect(passage).toEqual({ start: 5, end: 14, quote: "the whole" });
    expect(textOf(root, passage.start, passage.end)).toBe("the |whole");
    expect(root.innerHTML).toBe("<p>Read <b>the <i>whole</i></b> plan</p>");
  });

  test("leave out the spaces around a selection, and an empty one", () => {
    const root = mount("<p>Read  the plan</p>");
    const text = root.querySelector("p")!.firstChild!;
    expect(passageOf(root, between(text, 4, text, 10))).toEqual({ start: 6, end: 9, quote: "the" });
    expect(passageOf(root, between(text, 4, text, 6))).toBeNull();
    expect(passageOf(root, between(text, 7, text, 7))).toBeNull();
  });

  test("keep only the part of a selection that is inside", () => {
    mount("<p>Before</p>");
    const root = mount("<p>Inside text</p>");
    const after = mount("<p>After</p>");
    const inside = root.querySelector("p")!.firstChild!;
    const from = document.body.firstElementChild!.firstChild!.firstChild!;
    const to = after.querySelector("p")!.firstChild!;
    expect(passageOf(root, between(from, 2, inside, 6))).toMatchObject({ start: 0, end: 6 });
    expect(passageOf(root, between(inside, 7, to, 2))).toMatchObject({ start: 7, end: 11 });
    expect(passageOf(root, between(from, 0, to, 2))).toMatchObject({ start: 0, end: 11 });
    expect(passageOf(root, between(to, 0, to, 3))).toBeNull();
    expect(passageOf(root, between(from, 0, from, 3))).toBeNull();
  });

  test("put a space in the quote where a block or a line ends, and are found by it", () => {
    const root = mount("<p>One <b>two</b></p><p>Three<br>four</p>");
    const range = document.createRange();
    range.selectNodeContents(root);
    const passage = passageOf(root, range)!;
    expect(passage.quote).toBe("One two Three four");
    expect(passageFinder(root.textContent)(passage)).toEqual(passage);
  });

  test("list the blocks of text in order", () => {
    const root = mount("<h2> Title </h2>\n<ul><li>One <b>two</b></li><li>Three</li></ul>");
    expect(passageBlocks(root).map(({ start, end }) => textOf(root, start, end))).toEqual([
      "Title",
      "One |two",
      "Three",
    ]);
  });

  test("can be selected", () => {
    const root = mount("<p>Read <b>the</b> plan</p>");
    selectPassage(root, { start: 5, end: 13 });
    expect(getSelection()!.toString()).toBe("the plan");
    expect(passageOf(root, getSelection()!.getRangeAt(0))).toMatchObject({ start: 5, end: 13 });
  });

  test("give one box per line, also when an element inside is selected whole", () => {
    const root = mount('<p style="inline-size: 6ch">aaaa <em>bbbb</em> cccc</p>');
    const boxes = passageBoxes(root, { start: 0, end: 14 });
    expect(boxes.map(({ width }) => width > 0)).toEqual([true, true, true]);
    expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y);
    expect(boxes[0]!.x).toBeCloseTo(0);
  });

  test("give no box to text that is scrolled out of view inside the content", () => {
    const root = mount(
      `<pre style="overflow: auto; inline-size: 10ch">first ${"x".repeat(80)} last</pre>`,
    );
    const last = { start: 87, end: 91 };
    expect(passageBoxes(root, last)).toEqual([]);
    scrollToPassage(root, last);
    expect(passageBoxes(root, last)).toHaveLength(1);
    expect(passageBoxes(root, { start: 0, end: 5 })).toEqual([]);
  });

  test("scroll into view, and do not move the page when they are in view already", () => {
    const root = mount(`<p>Start</p><div style="block-size: 300vh"></div><p>Finish</p>`);
    scrollToPassage(root, { start: 5, end: 11 });
    const { top, bottom } = root.lastElementChild!.getBoundingClientRect();
    expect(top).toBeGreaterThan(0);
    expect(bottom).toBeLessThan(innerHeight);
    const before = scrollY;
    expect(before).toBeGreaterThan(0);
    scrollToPassage(root, { start: 5, end: 11 });
    expect(scrollY).toBe(before);
  });
});
