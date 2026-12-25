import "@culmen/tokens/theme.css";
import { propCases, type SpecProps } from "@culmen/core";
import spec from "@culmen/core/specs/virtual-list";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup, structure } from "./markup.ts";

export interface VirtualListContract extends SpecProps<typeof spec> {
  "aria-label": string;
  class?: string;
  rows: readonly string[];
  onStartReached?: () => void;
  onEndReached?: () => void;
}

export type Render = (
  props: VirtualListContract,
  container: HTMLElement,
) => { setRows: (rows: readonly string[]) => void; dispose: () => void };

const words = "that says more than fits on one line of this narrow list ";
const rowsNamed = (name: string, count: number) =>
  Array.from({ length: count }, (_, index) =>
    `${name} ${index + 1} ${words.repeat(index % 4)}`.trim(),
  );
const rows = rowsNamed("Row", 2000);

const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const settle = async () => {
  for (let index = 0; index < 3; index += 1) await frame();
};

export const renderVirtualListMarkup: Render = (
  { rows: given, onStartReached: _start, onEndReached: _end, ...props },
  container,
) => {
  const dispose = renderMarkup(spec)(props, container);
  const content = container.querySelector(".culmen-virtual-list__content")!;
  const setRows = (next: readonly string[]) =>
    content.replaceChildren(
      ...next.map((text, index) => {
        const item = document.createElement("div");
        item.className = "culmen-virtual-list__item";
        item.setAttribute("role", "listitem");
        item.setAttribute("aria-posinset", String(index + 1));
        item.setAttribute("aria-setsize", String(next.length));
        const button = document.createElement("button");
        button.textContent = text;
        item.append(button);
        return item;
      }),
    );
  setRows(given);
  return { setRows, dispose };
};

export function describeVirtualList(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<VirtualListContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "block-size: 12rem; inline-size: 20rem";
    document.body.append(host);
    const handle = render(
      { "aria-label": "Events", rows: scripted ? rows : rows.slice(0, 30), ...overrides },
      host,
    );
    disposers.push(handle.dispose);
    await settle();
    const root = host.querySelector<HTMLElement>(".culmen-virtual-list")!;
    const items = () => [...root.querySelectorAll<HTMLElement>(".culmen-virtual-list__item")];
    const topOf = (item: HTMLElement) =>
      item.getBoundingClientRect().top - root.getBoundingClientRect().top;
    const place = () => {
      const first = items().find((item) => topOf(item) + item.offsetHeight > 0)!;
      return `${first.textContent} at ${Math.round(topOf(first))}`;
    };
    const scrollTo = async (top: number) => {
      root.scrollTop = top;
      await settle();
    };
    const atEnd = () => root.scrollHeight - root.scrollTop - root.clientHeight <= 2;
    return { root, items, topOf, place, scrollTo, atEnd, setRows: handle.setRows };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("VirtualList in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount(props);
      for (const button of document.querySelectorAll("button"))
        button.style.cssText = "color: canvastext; background: canvas";
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("VirtualList spec conformance", () => {
    test("renders the markup in the spec around its rows", async () => {
      const { root } = await mount({ rows: [] });
      const expected = document.createElement("div");
      const props = { "aria-label": "Events", rows: [] };
      disposers.push(renderVirtualListMarkup(props, expected).dispose);
      expect(structure(root)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle((await mount()).root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", async () => {
      const { root } = await mount({ class: "app-events" });
      expect(root.classList.contains("app-events")).toBe(true);
    });
  });

  describe.runIf(scripted)("VirtualList windowing", () => {
    test("keeps only rows near the view in the page and says where each one is", async () => {
      const { items, scrollTo, topOf } = await mount();
      expect(items().length).toBeLessThan(30);
      expect(items()[0]!.getAttribute("aria-posinset")).toBe("1");
      await scrollTo(50_000);
      expect(items().length).toBeLessThan(30);
      const [first, second] = items();
      expect(first!.getAttribute("aria-setsize")).toBe("2000");
      expect(first!.textContent).toBe(rows[Number(first!.getAttribute("aria-posinset")) - 1]);
      expect(topOf(first!)).toBeLessThanOrEqual(0);
      expect(topOf(second!)).toBeCloseTo(topOf(first!) + first!.offsetHeight, 0);
    });

    test.each([
      ["at the top", 0],
      ["in the middle", 20_005],
    ])("holds the reader's place %s when older rows load above", async (_, top) => {
      const { place, scrollTo, setRows } = await mount();
      await scrollTo(top);
      const before = place();
      let all = rows;
      for (const name of ["Older", "Oldest"]) {
        all = [...rowsNamed(name, 20), ...all];
        setRows(all);
        for (let index = 0; index < 4; index += 1) {
          await frame();
          expect(place()).toBe(before);
        }
      }
    });

    test("holds the place of the row after one that is removed", async () => {
      const { items, place, setRows } = await mount();
      setRows(rows.slice(1));
      await settle();
      expect(items()[0]!.textContent).toBe(rows[1]);
      setRows([...rowsNamed("Older", 20), ...rows.slice(1)]);
      await settle();
      expect(place()).toBe(`${rows[1]} at 0`);
    });

    test.each([
      ["keeps the reader's row when a filter leaves out most of the others", 10, 0],
      ["holds the next row in view when a filter leaves out the reader's row", 2, 1],
    ])("%s", async (_, every, after) => {
      const { root, items, topOf, scrollTo, setRows } = await mount();
      for (let top = 0; top < 8000; top += 400) await scrollTo(top);
      await scrollTo(root.scrollHeight * 0.8);
      await scrollTo(root.scrollTop + 5);
      const first = items().findIndex((item) => topOf(item) + item.offsetHeight > 1);
      const read = items()[first + after]!;
      const text = read.textContent;
      const before = topOf(read);
      const index = rows.indexOf(text);
      expect(index).toBeGreaterThan(1000);
      setRows(rows.filter((_row, at) => at % every === index % every));
      await settle();
      const now = items().find((item) => item.textContent === text);
      expect(now && topOf(now)).toBeCloseTo(before, 0);
    });

    test("keeps its place and its few rows while it is hidden", async () => {
      const onEndReached = vi.fn();
      const { root, items, place, scrollTo } = await mount({ onEndReached });
      await scrollTo(20_005);
      const before = place();
      root.style.display = "none";
      await settle();
      expect(items().length).toBeLessThan(30);
      root.style.display = "";
      await settle();
      expect(place()).toBe(before);
      expect(onEndReached).not.toHaveBeenCalled();
    });

    test("moves only as far as the reader scrolls past rows not measured yet", async () => {
      const { root, items, topOf, scrollTo } = await mount();
      await scrollTo(40_000);
      for (let step = 0; step < 10; step += 1) {
        const row = items().find((item) => topOf(item) >= 0)!;
        const from = topOf(row);
        await scrollTo(root.scrollTop - 60);
        expect(topOf(row) - from).toBeCloseTo(60, 0);
      }
    });

    test("opens at the last row and stays there until the reader leaves", async () => {
      const { atEnd, items, setRows, scrollTo, root, place } = await mount({ startAt: "end" });
      expect(atEnd()).toBe(true);
      expect(items().at(-1)!.textContent).toBe(rows.at(-1));
      setRows([...rows, "Newest"]);
      await settle();
      expect(atEnd()).toBe(true);
      expect(items().at(-1)!.textContent).toBe("Newest");
      await scrollTo(root.scrollTop - 500);
      const before = place();
      setRows([...rows, "Newest", "Newer still"]);
      await settle();
      expect(place()).toBe(before);
    });

    test("asks for more rows once per end and number of items", async () => {
      const onStartReached = vi.fn();
      const onEndReached = vi.fn();
      const { root, scrollTo, setRows } = await mount({
        startAt: "end",
        onStartReached,
        onEndReached,
      });
      expect(onEndReached).toHaveBeenCalledTimes(1);
      expect(onStartReached).not.toHaveBeenCalled();
      await scrollTo(0);
      await scrollTo(30);
      expect(onStartReached).toHaveBeenCalledTimes(1);
      setRows([...rowsNamed("Older", 40), ...rows]);
      await settle();
      expect(onStartReached).toHaveBeenCalledTimes(1);
      await scrollTo(0);
      expect(root.textContent).toContain("Older 1");
      expect(onStartReached).toHaveBeenCalledTimes(2);
    });

    test("keeps the focused row in the page when it scrolls out of view", async () => {
      const { items, scrollTo, topOf, place, setRows } = await mount();
      const button = items()[1]!.querySelector("button")!;
      button.focus();
      await settle();
      await scrollTo(30_000);
      expect(document.activeElement).toBe(button);
      expect(topOf(items()[0]!)).toBeLessThan(-10_000);
      setRows([...rows]);
      await settle();
      button.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
      await settle();
      expect(document.activeElement).toBe(button);
      const before = place();
      button.blur();
      await settle();
      expect(button.isConnected).toBe(false);
      expect(place()).toBe(before);
    });
  });

  describe.runIf(scripted)("VirtualList keyboard", () => {
    test("takes focus and goes to its last row with End and its first with Home", async () => {
      const { root, items, atEnd } = await mount();
      await userEvent.tab();
      expect(document.activeElement).toBe(root);
      await userEvent.keyboard("{End}");
      await expect.poll(() => items().at(-1)!.textContent).toBe(rows.at(-1));
      expect(atEnd()).toBe(true);
      await userEvent.keyboard("{PageUp}{Home}");
      await expect.poll(() => root.scrollTop).toBe(0);
      expect(items()[0]!.textContent).toBe(rows[0]);
    });
  });
}
