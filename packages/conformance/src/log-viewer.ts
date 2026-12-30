import "@culmen/tokens/theme.css";
import type { ChangeDetails, LogLine } from "@culmen/core";
import type { GridFilter } from "@culmen/core/filter";
import spec from "@culmen/core/specs/log-viewer";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, shape } from "./overlay.ts";
import { logLines, longLog, serverLog } from "./samples/log.ts";

export interface LogViewerContract {
  class?: string;
  "aria-label": string;
  lines: readonly LogLine[];
  live?: boolean;
  timeZone?: string;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string, details: ChangeDetails) => void;
  defaultFilters?: readonly GridFilter[];
  defaultMatchesOnly?: boolean;
  defaultFollowing?: boolean;
  onFollowingChange?: (following: boolean, details: ChangeDetails) => void;
}

export type Render = (
  props: LogViewerContract,
  container: HTMLElement,
) => { setLines: (lines: readonly LogLine[]) => void; dispose: () => void };

const twoLines: LogLine[] = [
  {
    id: "1",
    time: "2027-01-14T09:41:03.120Z",
    level: "info",
    source: "api",
    text: "GET /orders 200 in 18 ms",
  },
  {
    id: "2",
    time: "2027-01-14T09:41:04.530Z",
    level: "error",
    source: "worker",
    text: "The bank did not answer",
  },
];

const small = {
  "aria-label": "Shop server",
  lines: twoLines,
  timeZone: "UTC",
  defaultQuery: "bank",
} satisfies LogViewerContract;

export const renderLogViewerMarkup: Render = ({ class: className, live = false }, container) => ({
  setLines: () => {},
  dispose: renderMarkup(spec)({ live, ...(className && { class: className }) }, container),
});

const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const settle = async () => {
  for (let index = 0; index < 4; index += 1) await frame();
};

const said = (index: number) => {
  const { time, level, source, text } = longLog[index]!;
  const plain = text
    .split("\u001B")
    .map((run) => run.replace(/^\[\d+m/, ""))
    .join("");
  return `${String(time).slice(11, 23)} ${level![0]!.toUpperCase()}${level!.slice(1)} ${source} ${plain}`;
};

const saidFrom = (from: number, count: number) =>
  Array.from({ length: count }, (_, at) => said(from + at)).join("\n");

const copied = (list: HTMLElement) => {
  const clipboardData = new DataTransfer();
  const event = new ClipboardEvent("copy", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: clipboardData });
  list.dispatchEvent(event);
  return clipboardData.getData("text/plain");
};

const textStart = (row: HTMLElement) =>
  document
    .createTreeWalker(row.querySelector(".culmen-log-viewer__text")!, NodeFilter.SHOW_TEXT)
    .nextNode()!;

const takesFind = (target: HTMLElement) => {
  const init = { key: "f", ctrlKey: true, bubbles: true, cancelable: true };
  const event = new KeyboardEvent("keydown", init);
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

export function describeLogViewer(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (props: Partial<LogViewerContract> = {}, inlineSize = "56rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${inlineSize}; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    const { setLines, dispose } = render({ ...small, ...props }, host);
    disposers.push(dispose);
    await settle();
    const root = host.querySelector<HTMLElement>(".culmen-log-viewer")!;
    const part = <T extends HTMLElement>(name: string) =>
      root.querySelector<T>(`.culmen-log-viewer__${name}`);
    const list = part("lines")!;
    const rows = () => [...list.querySelectorAll<HTMLElement>("[aria-posinset]")];
    const row = (position: number) =>
      list.querySelector<HTMLElement>(`[aria-posinset="${position}"]`);
    const topOf = (element: HTMLElement) =>
      Math.round(element.getBoundingClientRect().top - list.getBoundingClientRect().top);
    const place = () => {
      const first = rows().find((item) => topOf(item) + item.offsetHeight > 0)!;
      return `${first.textContent} at ${topOf(first)}`;
    };
    return {
      root,
      unmount: () => {
        dispose();
        host.remove();
      },
      part,
      list,
      rows,
      row,
      place,
      search: root.querySelector<HTMLInputElement>("input")!,
      control: (label: string) =>
        [...root.querySelectorAll("button")].find(
          (item) => (item.ariaLabel ?? item.textContent) === label,
        ),
      atEnd: () => list.scrollHeight - list.scrollTop - list.clientHeight <= 2,
      scrollTo: async (top: number) => {
        list.scrollTop = top;
        await settle();
      },
      setLines: async (lines: readonly LogLine[]) => {
        setLines(lines);
        await settle();
      },
    };
  };

  afterEach(() => {
    getSelection()?.removeAllRanges();
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("LogViewer in %s mode", (mode) => {
    test.each([false, true])("passes axe with live %s", async (live) => {
      document.body.dataset.mode = mode;
      await mount({ live });
      await expectNoAxeViolations();
    });

    test.runIf(scripted)("passes axe with every level and a current match", async () => {
      document.body.dataset.mode = mode;
      const { search } = await mount({ lines: serverLog, defaultQuery: "job" });
      await userEvent.click(search);
      await userEvent.keyboard("{Enter}{Enter}{Enter}");
      await settle();
      await expectNoAxeViolations();
    });
  });

  describe("LogViewer spec conformance", () => {
    test("renders the markup in the spec part for part", async () => {
      const { root } = await mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(root, spec)).toEqual(shape(expected.firstElementChild!, spec));
      expect(root.querySelector(".culmen-log-viewer__lines")!.textContent).toBe(
        expected.querySelector(".culmen-log-viewer__lines")!.textContent,
      );
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle((await mount()).root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", async () => {
      expect((await mount({ class: "app-log" })).root.classList.contains("app-log")).toBe(true);
    });

    test("wraps a long word inside a narrow screen", async () => {
      const { list, part } = await mount({}, "18rem");
      part("text")!.textContent = "x".repeat(300);
      expect(list.scrollWidth).toBe(list.clientWidth);
    });
  });

  describe.runIf(scripted)("LogViewer search and filters", () => {
    test("marks matches and steps through their lines, around both ends", async () => {
      const { root, part, search } = await mount({ lines: longLog, defaultQuery: "job 12" });
      const current = () => root.querySelector("[data-current]")?.textContent;
      const count = longLog.filter(({ text }) => /job 12/.test(text)).length;
      const found = (at: number) => `${at} of ${count}`;
      expect(part("found")!.textContent).toBe(`${count} matches`);
      await userEvent.click(search);
      await userEvent.keyboard("{Enter}");
      await settle();
      expect(part("found")!.textContent).toBe(found(1));
      expect(current()).toContain("job 12");
      expect(part("mark")!.textContent).toBe("job 12");
      await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
      await settle();
      expect(part("found")!.textContent).toBe(found(count));
      const line = root.querySelector("[data-current]")!.getBoundingClientRect();
      const view = part("lines")!.getBoundingClientRect();
      const offCenter = line.top + line.height / 2 - (view.top + view.height / 2);
      expect(Math.abs(offCenter)).toBeLessThan(view.height / 8);
      await userEvent.keyboard("{Enter}");
      await settle();
      expect(part("found")!.textContent).toBe(found(1));
      expect(document.activeElement).toBe(search);
    });

    test("finds text across terminal colors, without case or accents", async () => {
      const lines = [{ id: "1", text: "\u001B[32mCafé\u001B[0m Ready\n" }];
      const { root, rows } = await mount({ lines, defaultQuery: "CAFE ready" });
      const marks = [...root.querySelectorAll("mark")].map((mark) => mark.textContent);
      expect(marks.join("")).toBe("Café Ready");
      expect(rows()[0]!.textContent).toBe("Café Ready");
    });

    test("leaves out other lines on request and says how many are left", async () => {
      const { control, part, rows } = await mount({ lines: serverLog, defaultQuery: "timeout" });
      await userEvent.click(control("Only matching lines")!);
      await settle();
      expect(rows()).toHaveLength(2);
      expect(part("count")!.textContent).toBe("2 of 38 lines");
    });

    test("filters by level and source, and says when nothing is left", async () => {
      const level = { key: "level", operator: "is", values: ["error"] } as const;
      const { part, rows, control } = await mount({
        lines: serverLog,
        defaultQuery: "",
        defaultFilters: [level, { key: "source", operator: "is", values: ["api"] }],
      });
      expect(part("empty")!.textContent).toBe("No line matches the search and filters");
      await userEvent.click(control("Remove the Source filter")!);
      await settle();
      expect(part("empty")).toBeNull();
      expect(rows().map((item) => item.querySelector("[data-level]")!.className)).toHaveLength(2);
      expect(part("count")!.textContent).toBe("2 of 38 lines");
    });

    test("offers no filters for lines that only have text", async () => {
      const { part } = await mount({ lines: [{ id: "1", text: "Ready" }], defaultQuery: "" });
      expect(part("filters")).toBeNull();
      expect(part("text")!.textContent).toBe("Ready");
    });

    test("keeps a filter in reach when no line has its field any more", async () => {
      const { control, part, setLines } = await mount({
        lines: serverLog,
        defaultQuery: "",
        defaultFilters: [{ key: "source", operator: "is", values: ["api"] }],
      });
      await setLines(serverLog.filter(({ source }) => source === "worker"));
      expect(part("empty")).not.toBeNull();
      await setLines([]);
      await userEvent.click(control("Remove the Source filter")!);
      await setLines(serverLog.slice(0, 3));
      expect(part("empty")).toBeNull();
    });

    test("the app can refuse a search", async () => {
      const { search, part } = await mount({
        defaultQuery: "",
        onQueryChange: (_, details) => details.cancel(),
      });
      await userEvent.type(search, "b");
      expect(search.value).toBe("");
      expect(part("mark")).toBeNull();
    });

    test("the find command goes to the search field, and then to the browser", async () => {
      const { list, search } = await mount();
      list.focus();
      expect(takesFind(list)).toBe(true);
      expect(document.activeElement).toBe(search);
      expect(takesFind(search)).toBe(false);
    });
  });

  describe.runIf(scripted)("LogViewer lines", () => {
    test("keeps few of 50,000 lines in the page and reaches the last", async () => {
      const { list, rows, atEnd } = await mount({ lines: longLog, defaultQuery: "" });
      expect(rows().length).toBeLessThan(40);
      list.focus();
      await userEvent.keyboard("{End}");
      await settle();
      expect(atEnd()).toBe(true);
      expect(rows().at(-1)!.textContent).toBe(said(49_999));
      expect(rows().length).toBeLessThan(40);
    });

    test("shows the date once the log runs over more than one day", async () => {
      const late = { ...twoLines[1]!, time: "2027-01-15T00:00:01.000Z" };
      const { part } = await mount({ lines: [twoLines[0]!, late] });
      expect(part("time")!.textContent).toBe("01/14, 09:41:03.120");
    });
  });

  describe.runIf(scripted)("LogViewer following", () => {
    const first = logLines(0, 300);
    const more = logLines(0, 320);
    const live = { live: true, lines: first, defaultQuery: "" };

    test("opens at the last line and stays there while lines arrive", async () => {
      const { atEnd, rows, setLines, control } = await mount(live);
      expect(atEnd()).toBe(true);
      await setLines(more);
      expect(atEnd()).toBe(true);
      expect(rows().at(-1)!.textContent).toBe(said(319));
      expect(control("Follow")!.ariaPressed).toBe("true");
    });

    test("scrolling up holds the view still, and a button counts new lines and goes back", async () => {
      const onFollowingChange = vi.fn();
      const { atEnd, control, list, part, place, scrollTo, setLines } = await mount({
        ...live,
        onFollowingChange,
      });
      await scrollTo(list.scrollTop - 700);
      expect(onFollowingChange.mock.calls.map(([following]) => following)).toEqual([false]);
      const before = place();
      await setLines(more);
      expect(place()).toBe(before);
      expect(part("jump")!.ariaLabel).toBe("20 new lines");
      await userEvent.click(part("jump")!);
      await settle();
      expect(atEnd()).toBe(true);
      expect(part("jump")).toBeNull();
      expect(control("Follow")!.ariaPressed).toBe("true");
      expect(document.activeElement).toBe(list);
    });

    test("counts new lines from the start, past a filter and after the app drops old ones", async () => {
      const { part, setLines, unmount } = await mount({ ...live, defaultFollowing: false });
      await setLines(more);
      expect(part("jump")!.ariaLabel).toBe("20 new lines");
      part("jump")!.focus();
      await setLines(more.slice(305));
      expect(part("jump")!.ariaLabel).toBe("20 new lines");
      expect(part("jump")!.dataset["count"]).toBe("15");
      part("jump")!.blur();
      await settle();
      expect(part("jump")!.ariaLabel).toBe("15 new lines");
      unmount();
      const errors = more.slice(300).filter(({ level }) => level === "error").length;
      const filtered = await mount({
        ...live,
        defaultFollowing: false,
        defaultFilters: [{ key: "level", operator: "is", values: ["error"] }],
      });
      await filtered.setLines(more);
      expect(filtered.part("jump")!.ariaLabel).toBe(`${errors} new line${errors === 1 ? "" : "s"}`);
    });

    test("holds the place when the app drops the oldest lines", async () => {
      const { list, place, scrollTo, setLines } = await mount(live);
      await scrollTo(list.scrollTop - 700);
      const before = place();
      await setLines(more.slice(20));
      expect(place()).toBe(before);
    });

    test("Follow holds the view at the end, and scrolling to the end starts it again", async () => {
      const { atEnd, control, list, place, scrollTo, setLines } = await mount(live);
      await userEvent.click(control("Follow")!);
      await settle();
      const before = place();
      await setLines(more);
      expect(place()).toBe(before);
      expect(atEnd()).toBe(false);
      await scrollTo(list.scrollHeight);
      expect(control("Follow")!.ariaPressed).toBe("true");
      await setLines(logLines(0, 340));
      expect(atEnd()).toBe(true);
    });

    test("goes back to the end when the app refuses to stop", async () => {
      const { atEnd, list, scrollTo } = await mount({
        ...live,
        onFollowingChange: (_, details) => details.cancel(),
      });
      await scrollTo(list.scrollTop - 700);
      expect(atEnd()).toBe(true);
    });

    test("a log that is not live opens at its first line without Follow", async () => {
      const { control, list } = await mount({ lines: first });
      expect(list.scrollTop).toBe(0);
      expect(control("Follow")).toBeUndefined();
    });
  });

  describe.runIf(scripted)("LogViewer selection", () => {
    test("keeps selected text and copies every line between its ends", async () => {
      const { list, row, rows, scrollTo } = await mount({ lines: longLog, defaultQuery: "" });
      const anchor = textStart(row(2)!);
      getSelection()!.setBaseAndExtent(anchor, 4, anchor, 8);
      await settle();
      for (const top of [400, 4000, 40_000]) await scrollTo(top);
      const last = rows().at(-3)!;
      getSelection()!.extend(textStart(last), 3);
      await settle();
      await scrollTo(400_000);
      expect(getSelection()!.anchorNode).toBe(anchor);
      expect(rows().length).toBeLessThan(40);
      const lines = copied(list);
      const end = Number(last.getAttribute("aria-posinset")) - 1;
      const between = Array.from({ length: end - 2 }, (_, index) => said(index + 2));
      expect(end).toBeGreaterThan(500);
      expect(lines.startsWith(`${said(1).slice(said(1).indexOf("GET") + 4)}\n${between[0]}`)).toBe(
        true,
      );
      expect(lines).toContain(between.join("\n"));
      expect(
        said(end).startsWith(
          lines.slice(lines.indexOf(between.join("\n"))).slice(between.join("\n").length + 1),
        ),
      ).toBe(true);
    });

    test("selects and copies all lines that the filters leave", async () => {
      const { list } = await mount({
        lines: serverLog,
        defaultQuery: "",
        defaultFilters: [{ key: "level", operator: "is", values: ["error"] }],
      });
      list.focus();
      await userEvent.keyboard("{Control>}a{/Control}");
      await settle();
      expect(copied(list)).toBe([said(13), said(32)].join("\n"));
    });

    test("selects 50,000 lines with few of them in the page", async () => {
      const { list, rows } = await mount({ lines: longLog, defaultQuery: "" });
      list.focus();
      await userEvent.keyboard("{Control>}a{/Control}");
      await settle();
      expect(rows().length).toBeLessThan(40);
      const text = copied(list);
      expect(text.startsWith(`${said(0)}\n${said(1)}\n`)).toBe(true);
      expect(text.endsWith(`\n${said(49_998)}\n${said(49_999)}`)).toBe(true);
    });

    test("copies every line when the selection leaves the log, from either side", async () => {
      const { list, root, row, rows, scrollTo, setLines } = await mount({
        live: true,
        defaultFollowing: false,
        lines: longLog.slice(0, 500),
        defaultQuery: "",
      });
      const after = document.createElement("p");
      after.textContent = "After the log";
      root.after(after);
      const before = document.createElement("p");
      before.textContent = "Before the log";
      root.before(before);
      getSelection()!.setBaseAndExtent(textStart(row(3)!), 0, after.firstChild!, 5);
      await scrollTo(6000);
      const down = copied(list);
      expect(down.endsWith(`\n${saidFrom(3, 497)}`)).toBe(true);
      expect(down.split("\n")[0]).toBe(longLog[2]!.text);
      const end = rows()[5]!;
      const last = Number(end.getAttribute("aria-posinset"));
      getSelection()!.setBaseAndExtent(end, end.childNodes.length, before.firstChild!, 0);
      await settle();
      await setLines(longLog.slice(0, 501));
      expect(copied(before)).toBe(saidFrom(0, last));
      getSelection()!.setBaseAndExtent(before.firstChild!, 0, after.firstChild!, 5);
      expect(copied(before)).toBe("");
    });

    test("keeps the selection on the lines that are left when the app drops old ones", async () => {
      const lines = longLog.slice(0, 500);
      const { list, setLines, rows } = await mount({ live: true, lines, defaultQuery: "" });
      list.focus();
      await userEvent.keyboard("{Control>}a{/Control}");
      await settle();
      for (const from of [1, 40]) {
        await setLines(longLog.slice(from, 500 + from));
        expect(copied(list)).toBe(saidFrom(from, 500 - from));
      }
      expect(rows().length).toBeLessThan(40);
      await setLines(longLog.slice(600, 700));
      expect(getSelection()!.isCollapsed).toBe(true);
    });

    test("a triple click on the last line selects it and stops following", async () => {
      const { control, list, root, row, setLines } = await mount({
        live: true,
        lines: serverLog,
        defaultQuery: "",
      });
      const after = document.createElement("p");
      after.textContent = "After the log";
      root.after(after);
      await userEvent.tripleClick(row(38)!.querySelector(".culmen-log-viewer__text")!);
      await settle();
      expect(control("Follow")!.ariaPressed).toBe("false");
      await setLines(longLog.slice(0, 60));
      expect(copied(list)).toBe(longLog[37]!.text);
    });

    test("copies one line with spaces and not line breaks between its columns", async () => {
      const { list, row } = await mount({ lines: longLog, defaultQuery: "" });
      getSelection()!.selectAllChildren(row(1)!);
      expect(copied(list)).toBe(said(0));
    });

    test("selecting text stops following", async () => {
      const { control, rows } = await mount({ live: true, lines: serverLog, defaultQuery: "" });
      getSelection()!.selectAllChildren(rows().at(-2)!);
      await settle();
      expect(control("Follow")!.ariaPressed).toBe("false");
    });
  });
}
