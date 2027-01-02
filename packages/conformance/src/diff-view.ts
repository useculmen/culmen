import spec from "@culmen/core/specs/diff-view";
import type { ChangeDetails } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";
import { scrollPast } from "./overlay.ts";

export type DiffViewContract = StaticContract<typeof spec> & {
  fileName: string;
  patch?: string;
  newText?: string;
  onOpenFoldsChange?: (openFolds: readonly number[], details: ChangeDetails) => void;
};

export type Render = (props: DiffViewContract, container: HTMLElement) => () => void;

export const diffViewFixture = `@@ -10,4 +10,5 @@
 export async function retry(run) {
-  await run();
+  const result = await run();
+  if (result.ok) return result;
 }
`;

const changedWords = [
  '<span data-token="keyword">const</span> result = ',
  '<mark class="culmen-diff-view__word" data-token="keyword">const</mark><mark class="culmen-diff-view__word"> result =</mark> ',
] as const;

export const renderDiffViewMarkup: Render = (props, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const code = container.querySelector(".culmen-diff-view__code")!;
  if (props.words) code.innerHTML = code.innerHTML.replace(...changedWords);
  if (props.layout === "split") {
    for (const line of code.querySelectorAll('[data-kind="context"]')) {
      const copy = line.cloneNode(true) as Element;
      copy.setAttribute("aria-hidden", "true");
      line.before(copy);
    }
  }
  return dispose;
};

const all = (root: HTMLElement, part: string) => [
  ...root.querySelectorAll<HTMLElement>(`.culmen-diff-view__${part}`),
];

const host = (width: string) => {
  const element = document.createElement("main");
  element.style.inlineSize = width;
  document.body.append(element);
  return element;
};

const shown = (elements: readonly HTMLElement[]) =>
  elements.filter((element) => element.checkVisibility());

const codeOf = (line: HTMLElement) =>
  line.querySelector<HTMLElement>(".culmen-diff-view__text")!.textContent;

const fileLines = Array.from({ length: 40 }, (_, index) => `line ${index + 1}`);

const longDiff = {
  newText: fileLines.join("\n"),
  patch: [
    "@@ -20 +20 @@",
    "-line twenty",
    "+line 20",
    ...fileLines.slice(20, 32).map((line) => ` ${line}`),
  ].join("\n"),
};

const foldsIn = (root: HTMLElement) =>
  all(root, "fold").map((fold) => [fold.textContent, fold.getAttribute("aria-expanded")]);

export function describeDiffView(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, { fileName: "src/retry.ts" }, renderDiffViewMarkup);

  describe("DiffView", () => {
    test("keeps the header in view while the page scrolls past it", () => {
      const root = mount();
      const header = root.querySelector(".culmen-diff-view__header")!;
      const body = root.querySelector<HTMLElement>(".culmen-diff-view__pre")!;
      expect(scrollPast(header, root.parentElement!, body)).toBe(true);
    });

    test("marks added and removed lines with elements and signs, not only with color", () => {
      const lines = [...mount().querySelectorAll<HTMLElement>(".culmen-diff-view__line")];
      expect(
        lines.map((line) => [
          line.localName,
          line.dataset.kind,
          line.querySelector(".culmen-diff-view__marker")!.textContent,
        ]),
      ).toEqual([
        ["span", "hunk", ""],
        ["span", "context", ""],
        ["del", "remove", "-"],
        ["ins", "add", "+"],
        ["ins", "add", "+"],
        ["span", "context", ""],
      ]);
      const [, context, removed, added] = lines.map((line) => getComputedStyle(line));
      expect(
        new Set([context!.backgroundColor, removed!.backgroundColor, added!.backgroundColor]).size,
      ).toBe(3);
      expect(removed!.textDecorationLine).toBe("none");
    });

    test("keeps the code readable without the line numbers and aligns them in columns", () => {
      const root = mount();
      expect(
        [...root.querySelectorAll(".culmen-diff-view__number")].every(
          (number) => number.getAttribute("aria-hidden") === "true",
        ),
      ).toBe(true);
      const starts = [...root.querySelectorAll(".culmen-diff-view__text")].map(
        (text) => text.getBoundingClientRect().left,
      );
      expect(new Set(starts).size).toBe(1);
    });

    test("scrolls long lines sideways from the keyboard with the line colors intact", () => {
      const root = mount({}, host("12rem"));
      const pre = root.querySelector<HTMLElement>(".culmen-diff-view__pre")!;
      expect(pre.tabIndex).toBe(0);
      expect(pre.scrollWidth).toBeGreaterThan(pre.clientWidth);
      expect(root.querySelector("ins")!.getBoundingClientRect().width).toBeGreaterThan(
        pre.clientWidth,
      );
    });

    test("colors code by its kind on every line color", () => {
      const root = mount();
      const colors = ["keyword", "function"].map(
        (kind) => getComputedStyle(root.querySelector(`ins [data-token="${kind}"]`)!).color,
      );
      expect(new Set([...colors, getComputedStyle(root).color]).size).toBe(3);
    });

    test("keeps code left to right on a right-to-left page", () => {
      document.body.dir = "rtl";
      try {
        const [number] = all(mount(), "number");
        const [text] = all(document.body, "text");
        expect(text!.getBoundingClientRect().left).toBeGreaterThan(
          number!.getBoundingClientRect().right,
        );
        expect(getComputedStyle(text!).direction).toBe("ltr");
      } finally {
        document.body.removeAttribute("dir");
      }
    });
  });

  describe("DiffView header", () => {
    test.skipIf(server.browser === "webkit")("stays clear of a focused button", () => {
      const root = mount();
      const [pre] = all(root, "pre");
      const button = document.createElement("button");
      pre!.prepend(button);
      pre!.style.blockSize = "60rem";
      const scroller = root.parentElement!;
      scroller.style.cssText += "block-size: 16rem; overflow: auto";
      scroller.scrollTop +=
        button.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      button.focus();
      expect(button.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        all(root, "header")[0]!.getBoundingClientRect().bottom,
      );
    });
  });

  describe("DiffView changed words", () => {
    test("marks them with a color and an underline", () => {
      const root = mount({ words: true });
      const words = all(root, "word");
      expect(words.map((word) => word.textContent).join("")).toBe("const result =");
      const [word, line] = [words[0]!, root.querySelector("ins")!].map((element) =>
        getComputedStyle(element),
      );
      expect(word!.backgroundColor).not.toBe(line!.backgroundColor);
      expect(word!.textDecorationLine).toBe("underline");
    });

    test.runIf(server.browser === "chromium")(
      "keeps the underline when the system picks the colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const [word] = all(mount({ words: true }), "word");
          expect(getComputedStyle(word!).textDecorationLine).toBe("underline");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe("DiffView side by side", () => {
    test("puts a removed line beside the line that replaces it, with one number each", () => {
      const root = mount({ layout: "split" }, host("60rem"));
      const [removed, added] = [root.querySelector("del")!, root.querySelector("ins")!];
      const [left, right] = [removed.getBoundingClientRect(), added.getBoundingClientRect()];
      expect(left.top).toBe(right.top);
      expect(left.right).toBeLessThanOrEqual(right.left);
      expect(Math.abs(left.width - right.width)).toBeLessThan(2);
      expect(shown(all(removed, "number")).map(({ textContent }) => textContent)).toEqual(["11"]);
      expect(shown(all(added, "number")).map(({ textContent }) => textContent)).toEqual(["11"]);
    });

    test("shows an unchanged line on both sides and reads it once", () => {
      const lines = all(mount({ layout: "split" }, host("60rem")), "line").filter(
        ({ dataset }) => dataset["kind"] === "context",
      );
      const last = lines.slice(-2);
      expect(last.map(codeOf)).toEqual(["}", "}"]);
      expect(last.map((line) => line.getAttribute("aria-hidden"))).toEqual(["true", null]);
      expect(
        last.map((line) => shown(all(line, "number")).map(({ textContent }) => textContent)),
      ).toEqual([["12"], ["13"]]);
    });

    test("wraps long lines, so nothing scrolls sideways", () => {
      const root = mount({ layout: "split" }, host("41rem"));
      const [text] = all(root.querySelector("ins")!, "text");
      text!.textContent = "long".repeat(200);
      const [pre] = all(root, "pre");
      expect(pre!.scrollWidth).toBe(pre!.clientWidth);
    });

    test("stacks the lines in one column when there is no room for two", () => {
      const root = mount({ layout: "split" }, host("20rem"));
      const lines = shown(all(root, "line"));
      expect(lines.map((line) => line.dataset["kind"])).toEqual([
        "hunk",
        "context",
        "remove",
        "add",
        "add",
        "context",
      ]);
      expect(new Set(lines.map((line) => line.getBoundingClientRect().left)).size).toBe(1);
      expect(shown(all(lines.at(-1)!, "number"))).toHaveLength(2);
    });
  });

  describe.runIf(scripted)("DiffView folds", () => {
    test("say how many lines they hide and which", () => {
      const root = mount({ ...longDiff, fold: true });
      expect(foldsIn(root)).toEqual([
        ["19 unchanged lines, 1 to 19", "false"],
        ["17 unchanged lines, 24 to 40", "false"],
      ]);
      expect(all(root, "line").map(codeOf).slice(1)).toEqual([
        "line twenty",
        "line 20",
        "line 21",
        "line 22",
        "line 23",
      ]);
    });

    test("offer only the lines the patch leaves out unless fold is set", () => {
      expect(foldsIn(mount({ ...longDiff }))).toEqual([
        ["19 unchanged lines, 1 to 19", "false"],
        ["8 unchanged lines, 33 to 40", "false"],
      ]);
      expect(foldsIn(mount({ patch: longDiff.patch }))).toEqual([]);
    });

    test("open and close from the keyboard and keep focus on the button", async () => {
      const root = mount({ ...longDiff, fold: true });
      all(root, "pre")[0]!.focus();
      await userEvent.keyboard("{Tab}");
      const [first, last] = all(root, "fold");
      expect(document.activeElement).toBe(first);
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => all(root, "line")).toHaveLength(25);
      expect(document.activeElement).toBe(first);
      expect(foldsIn(root)[0]).toEqual(["19 unchanged lines, 1 to 19", "true"]);
      await userEvent.keyboard("{Tab} ");
      await expect.poll(() => all(root, "line")).toHaveLength(42);
      expect(document.activeElement).toBe(last);
      await userEvent.keyboard(" ");
      await expect.poll(() => all(root, "line")).toHaveLength(25);
    });
  });
}
