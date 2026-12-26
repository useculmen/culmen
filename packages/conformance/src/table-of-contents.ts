import { headingItems, type ChangeDetails, type TocItem } from "@culmen/core";
import spec from "@culmen/core/specs/table-of-contents";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic } from "./static.ts";

export interface TableOfContentsContract {
  class?: string;
  items: readonly TocItem[];
  current?: string | null;
  defaultCurrent?: string | null;
  onCurrentChange?: (id: string | null, details: ChangeDetails) => void;
}

export type Render = (props: TableOfContentsContract, container: HTMLElement) => () => void;

export type RenderLive = (
  props: TableOfContentsContract,
  container: HTMLElement,
) => { update: (items: readonly TocItem[]) => void; dispose: () => void };

export const tableOfContentsFixture: readonly TocItem[] = [
  { id: "install", label: "Install" },
  { id: "with-a-theme", label: "With a theme", level: 2 },
  { id: "first-page", label: "Your first page" },
];

export const renderTableOfContentsMarkup: Render = (props, container) =>
  renderMarkup(spec)(props.class ? { class: props.class } : {}, container);

const ids = ["one", "two", "three", "four", "five"];

const items: readonly TocItem[] = ids.map((id) => ({ id, label: `Section ${id}` }));

const section = (id: string, height: string) =>
  `<h2 id="${id}" style="margin: 0; block-size: 30px">${id}</h2><div style="block-size: ${height}"></div>`;

const sections = (tall: string) =>
  `<div style="block-size: ${tall}"></div>${ids.map((id) => section(id, id === "one" || id === "two" ? tall : "20px")).join("")}`;

const add = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  return host;
};

const addPanel = (style = "", content = sections("400px")) =>
  add(
    `<div style="block-size: 300px; overflow-y: auto; ${style}"><article>${content}</article></div>`,
  ).firstElementChild as HTMLElement;

const topOf = (id: string) => document.getElementById(id)!.getBoundingClientRect().top;

const bring = (scroller: Element, id: string, below = 0) => {
  const start = scroller === document.documentElement ? 0 : scroller.getBoundingClientRect().top;
  scroller.scrollTo({ top: scroller.scrollTop + topOf(id) - start - below, behavior: "instant" });
};

const marked = (root: Element) =>
  Array.from(root.querySelectorAll('[aria-current="location"]'), (link) =>
    link.getAttribute("href")!.slice(1),
  );

const linkTo = (root: Element, id: string) =>
  root.querySelector<HTMLAnchorElement>(`a[href="#${id}"]`)!;

const stop = (event: Event) => event.preventDefault();

const atRest = () => new Promise((resolve) => setTimeout(resolve, 400));

const goHome = () => {
  history.replaceState(null, "", location.pathname + location.search);
  scrollTo({ top: 0, behavior: "instant" });
};

export function describeTableOfContents(
  render: Render,
  { scripted = true, renderLive }: { scripted?: boolean; renderLive?: RenderLive } = {},
) {
  const mount = describeStatic<typeof spec, TableOfContentsContract>(
    spec,
    render,
    { items: tableOfContentsFixture },
    renderTableOfContentsMarkup,
  );

  const disposers: (() => void)[] = [];

  const live = (props: TableOfContentsContract) => {
    const host = add("");
    const { update, dispose } = renderLive!(props, host);
    disposers.push(dispose);
    return { root: host.querySelector<HTMLElement>(".culmen-table-of-contents")!, update, dispose };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.removeAttribute("style");
    goHome();
  });

  describe("TableOfContents links", () => {
    test("goes to the section on its own, without a script", async () => {
      const root = mount();
      add(tableOfContentsFixture.map(({ id }) => section(id, "150vh")).join(""));
      await userEvent.click(linkTo(root, "first-page"));
      await expect.poll(() => Math.abs(topOf("first-page"))).toBeLessThan(2);
    });

    test("is at least 24 CSS pixels high for each link", () => {
      for (const target of mount().querySelectorAll("a"))
        expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test("sets each level further in", () => {
      const root = mount();
      const [first, second] = ["install", "with-a-theme"].map((id) =>
        Number.parseFloat(getComputedStyle(linkTo(root, id)).paddingInlineStart),
      );
      expect(second).toBeGreaterThan(first!);
    });
  });

  describe.runIf(scripted)("TableOfContents mark", () => {
    test("follows the panel that holds the headings, also back above the first", async () => {
      const panel = addPanel();
      const onCurrentChange = vi.fn();
      const root = mount({ items, onCurrentChange });
      expect(marked(root)).toEqual([]);
      expect(onCurrentChange).not.toHaveBeenCalled();
      for (const [id, below, expected] of [
        ["one", 60, []],
        ["one", 0, ["one"]],
        ["two", 60, ["one"]],
        ["two", 0, ["two"]],
        ["two", 60, ["one"]],
        ["one", 200, []],
      ] as const) {
        bring(panel, id, below);
        await expect
          .poll(() => marked(root), { message: `${id}, ${below} below the top` })
          .toEqual(expected);
      }
      expect(onCurrentChange.mock.calls.map(([id]) => id)).toEqual(["one", "two", "one", null]);
      expect(onCurrentChange.mock.calls[0]![1]).toMatchObject({ reason: "scroll" });
    });

    test.each(["the page", "a panel"])("marks the last section at the end of %s", async (where) => {
      const scroller =
        where === "a panel" ? addPanel() : (add(sections("150vh")), document.documentElement);
      const root = mount({ items });
      bring(scroller, "two");
      await expect.poll(() => marked(root)).toEqual(["two"]);
      scroller.scrollTo({ top: scroller.scrollHeight, behavior: "instant" });
      await expect.poll(() => marked(root)).toEqual(["five"]);
      scroller.scrollTo({ top: scroller.scrollTop - 40, behavior: "instant" });
      await expect.poll(() => marked(root)).toEqual(["two"]);
    });

    test.each([
      ["the page", "none"],
      ["a panel", "block-size: 5000px"],
    ])("follows %s when the headings sit in a box that does not scroll", async (where) => {
      const outer = where === "a panel" ? addPanel("", "") : document.documentElement;
      const box = `<div style="overflow-y: auto">${sections(where === "a panel" ? "400px" : "150vh")}</div>`;
      if (where === "a panel") outer.firstElementChild!.innerHTML = box;
      else add(box);
      const root = mount({ items });
      bring(outer, "two");
      await expect.poll(() => marked(root)).toEqual(["two"]);
    });

    test("counts a section once it is below a fixed header", async () => {
      const style = "<style>#two { scroll-margin-block-start: 80px }</style>";
      const panel = addPanel("scroll-padding-top: 40px", style + sections("400px"));
      const root = mount({ items });
      bring(panel, "two", 160);
      await expect.poll(() => marked(root)).toEqual(["one"]);
      bring(panel, "two", 120);
      await expect.poll(() => marked(root)).toEqual(["two"]);
      bring(panel, "one", 41);
      await expect.poll(() => marked(root)).toEqual(["one"]);
    });

    test.each(["auto", "smooth"])(
      "marks a pressed section at once and keeps it at the end, with %s scrolling",
      async (behavior) => {
        const panel = addPanel(`scroll-behavior: ${behavior}`);
        const onCurrentChange = vi.fn();
        const root = mount({ items, onCurrentChange });
        linkTo(root, "three").click();
        await expect.poll(() => marked(root)).toEqual(["three"]);
        await expect.poll(() => panel.scrollHeight - panel.scrollTop - 300).toBeLessThan(2);
        await atRest();
        expect(marked(root)).toEqual(["three"]);
        expect(onCurrentChange.mock.calls.map(([id]) => id)).toEqual(["three"]);
        expect(onCurrentChange.mock.calls[0]![1]).toMatchObject({ reason: "item-press" });
        linkTo(root, "four").click();
        await expect.poll(() => marked(root)).toEqual(["four"]);
        linkTo(root, "three").click();
        await expect.poll(() => marked(root)).toEqual(["three"]);
      },
    );

    test("lets go of a pressed section when the person or a screen reader scrolls", async () => {
      const panel = addPanel();
      const root = mount({ items });
      linkTo(root, "three").click();
      await atRest();
      expect(marked(root)).toEqual(["three"]);
      panel.scrollTop -= 200;
      await expect.poll(() => marked(root)).toEqual(["two"]);
      linkTo(root, "three").click();
      await expect.poll(() => marked(root)).toEqual(["three"]);
      await userEvent.wheel(panel, { delta: { y: -200 } });
      await expect.poll(() => marked(root)).toEqual(["two"]);
      await userEvent.wheel(panel, { delta: { y: 400 } });
      await expect.poll(() => marked(root)).toEqual(["five"]);
    });

    test("starts at the section in the address, also at the end", async () => {
      const panel = addPanel();
      history.replaceState(null, "", "#four");
      panel.scrollTop = panel.scrollHeight;
      const root = mount({ items });
      await expect.poll(() => marked(root)).toEqual(["four"]);
      location.hash = "three";
      await expect.poll(() => marked(root)).toEqual(["three"]);
    });

    test("marks nothing for a link that opens in a new tab or leads elsewhere", async () => {
      addPanel();
      const root = mount({ items });
      document.addEventListener("click", stop);
      const elsewhere = add(
        '<a href="/other#two">Other</a><a href="?page=2#two">Page</a><a href="#two" target="_blank">New</a>',
      );
      for (const link of elsewhere.children) (link as HTMLElement).click();
      const { left: clientX, top: clientY } = linkTo(root, "two").getBoundingClientRect();
      for (const key of ["ctrlKey", "metaKey", "shiftKey"])
        linkTo(root, "two").dispatchEvent(
          new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            clientX,
            clientY,
            [key]: true,
          }),
        );
      await atRest();
      expect(marked(root)).toEqual([]);
      document.removeEventListener("click", stop);
    });

    test("leaves the mark to an app that holds it or refuses the change", async () => {
      const panel = addPanel();
      const onCurrentChange = vi.fn((_, details: ChangeDetails) => details.cancel());
      const held = mount({ items, current: "one" });
      const refusing = mount({ items, defaultCurrent: "one", onCurrentChange });
      bring(panel, "two");
      await expect.poll(() => onCurrentChange.mock.lastCall?.[0]).toBe("two");
      expect(marked(held)).toEqual(["one"]);
      expect(marked(refusing)).toEqual(["one"]);
    });

    test("reports a press on the section it reported last when the app shows another", async () => {
      const panel = addPanel();
      const onCurrentChange = vi.fn();
      const root = mount({ items, current: "one", onCurrentChange });
      bring(panel, "two");
      await expect.poll(() => onCurrentChange.mock.lastCall?.[0]).toBe("two");
      onCurrentChange.mockClear();
      linkTo(root, "two").click();
      await expect.poll(() => onCurrentChange.mock.lastCall?.[0]).toBe("two");
      await atRest();
      expect(onCurrentChange).toHaveBeenCalledOnce();
      expect(onCurrentChange.mock.lastCall![1]).toMatchObject({ reason: "item-press" });
    });

    test("keeps its mark and lets go of a press when a section arrives later", async () => {
      const content = ids
        .slice(0, 3)
        .map((id) => section(id, "400px"))
        .join("");
      const panel = addPanel("", content);
      const { root, update } = live({ items: items.slice(0, 3) });
      linkTo(root, "two").click();
      await atRest();
      panel.scrollTop = 250;
      await expect.poll(() => marked(root)).toEqual(["one"]);
      panel.firstElementChild!.insertAdjacentHTML("beforeend", section("four", "400px"));
      update(items.slice(0, 4));
      await atRest();
      expect(marked(root)).toEqual(["one"]);
    });

    test("keeps a pressed section when another arrives, until its item goes", async () => {
      addPanel();
      const { root, update } = live({ items: items.slice(0, 4) });
      linkTo(root, "three").click();
      await atRest();
      update(items);
      await atRest();
      expect(marked(root)).toEqual(["three"]);
      update(items.filter(({ id }) => id !== "three"));
      await expect.poll(() => marked(root)).toEqual(["five"]);
    });

    test("marks a section that arrives after its item, without a scroll", async () => {
      const root = mount({ items });
      await atRest();
      add('<div><h2 id="two" style="position: fixed; inset-block-start: 0">two</h2></div>');
      await expect.poll(() => marked(root)).toEqual(["two"]);
    });

    test("follows growth in a later part of the page", async () => {
      const parts = ids.map((id) => `<section>${section(id, "200px")}</section>`).join("");
      const panel = addPanel("overflow-anchor: none", parts);
      const root = mount({ items });
      bring(panel, "three");
      await expect.poll(() => marked(root)).toEqual(["three"]);
      (panel.querySelector("#two + div") as HTMLElement).style.blockSize = "600px";
      await expect.poll(() => marked(root)).toEqual(["two"]);
    });

    test("follows a window that changes its height", async () => {
      const { innerWidth: width, innerHeight: height } = window;
      add(sections("900px"));
      const root = mount({ items });
      scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      await expect.poll(() => marked(root)).toEqual(["five"]);
      await page.viewport(width, height - 200);
      await expect.poll(() => marked(root)).not.toEqual(["five"]);
      await page.viewport(width, height);
    });

    test("finds the end of the page when a phone hides its toolbar", async () => {
      add(sections("900px"));
      const html = document.documentElement;
      Object.defineProperty(html, "clientHeight", {
        configurable: true,
        value: innerHeight - 60,
      });
      try {
        const root = mount({ items });
        scrollTo({ top: html.scrollHeight, behavior: "instant" });
        await expect.poll(() => marked(root)).toEqual(["five"]);
      } finally {
        Reflect.deleteProperty(html, "clientHeight");
      }
    });

    test("follows the page when its body is styled to scroll", async () => {
      document.body.style.cssText = "block-size: 300px; overflow-y: auto";
      add(sections("900px"));
      const root = mount({ items });
      bring(document.documentElement, "two");
      await expect.poll(() => marked(root)).toEqual(["two"]);
    });

    test("stops reporting once it is gone", async () => {
      const panel = addPanel();
      const onCurrentChange = vi.fn();
      const { dispose } = live({ items, onCurrentChange });
      dispose();
      bring(panel, "two");
      await atRest();
      expect(onCurrentChange).not.toHaveBeenCalled();
    });

    test("follows sections out of order, and skips hidden and missing ones", async () => {
      const panel = addPanel();
      document.getElementById("one")!.hidden = true;
      const root = mount({ items: [{ id: "gone", label: "Gone" }, ...items.toReversed()] });
      bring(panel, "one", -100);
      await atRest();
      expect(marked(root)).toEqual([]);
      bring(panel, "two");
      await expect.poll(() => marked(root)).toEqual(["two"]);
    });

    test("keeps its mark when the page holds none of the sections", async () => {
      const root = mount({ items, defaultCurrent: "two" });
      await atRest();
      expect(marked(root)).toEqual(["two"]);
    });

    test("marks the section that a change of size brings to the top", async () => {
      const panel = addPanel("overflow-anchor: none");
      const root = mount({ items });
      bring(panel, "one", -10);
      await expect.poll(() => marked(root)).toEqual(["one"]);
      (panel.querySelector("#one + div") as HTMLElement).style.blockSize = "0";
      await expect.poll(() => marked(root)).toEqual(["two"]);
    });
  });

  test("headingItems reads the headings that have an id", () => {
    const root = add(
      '<h1 id="title">Title</h1><h2 id="a"> First\n <em>part</em></h2><h3 id="b">Inside</h3><h4 id="c">Deep</h4><h2>No id</h2><h2 id="empty"></h2><h2 id="d">Last</h2>',
    );
    expect(headingItems(root)).toEqual([
      { id: "a", label: "First part", level: 1 },
      { id: "b", label: "Inside", level: 2 },
      { id: "d", label: "Last", level: 1 },
    ]);
    const cited = add(
      '<h2 id="e">Next steps <a class="culmen-citation" href="#s">1</a><span data-citation>[2]</span></h2>',
    );
    expect(headingItems(cited)).toEqual([{ id: "e", label: "Next steps", level: 1 }]);
    expect(cited.textContent).toBe("Next steps 1[2]");
    expect(headingItems(root, [4, 1, 2, 3]).map(({ level }) => level)).toEqual([1, 2, 3, 3, 2]);
  });
}
