import spec from "@culmen/core/specs/terminal-output";
import { describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { addLines, foldLabel, type LinedContract } from "./lines.ts";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";
import { scrollPast } from "./overlay.ts";

export type TerminalOutputContract = StaticContract<typeof spec> &
  LinedContract & {
    command: string;
    statusLabel: string;
  };

export type Render = (props: TerminalOutputContract, container: HTMLElement) => () => void;

export const renderTerminalOutputMarkup: Render = (lined, container) => {
  const { startLine: _, markedLines: __, foldAfter: ___, ...props } = lined;
  const output = props.children ?? "";
  const fold = foldLabel(lined, output);
  const dispose = renderMarkup(spec)({ ...props, ...fold }, container);
  const root = container.lastElementChild!;
  root.querySelector(".culmen-terminal-output__jump")!.remove();
  if (!("foldLabel" in fold)) root.querySelector(".culmen-code-block__fold")!.remove();
  addLines(
    root.querySelector<HTMLElement>(".culmen-terminal-output__code")!,
    lined,
    [{ text: output }],
    ({ text }) => text,
  );
  return dispose;
};

const printed = "one\ntwo\nthree\nfour\n";

const pre = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-terminal-output__pre")!;

const narrow = () => {
  const host = document.createElement("main");
  host.style.inlineSize = "12rem";
  document.body.append(host);
  return host;
};

export function describeTerminalOutput(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(
    spec,
    render,
    { command: "pnpm test", statusLabel: "Succeeded", children: "128 tests passed" },
    renderTerminalOutputMarkup,
  );

  describe("TerminalOutput", () => {
    test("keeps the header in view while the page scrolls past it", () => {
      const root = mount();
      const header = root.querySelector(".culmen-terminal-output__header")!;
      const body = root.querySelector<HTMLElement>(".culmen-terminal-output__pre")!;
      expect(scrollPast(header, root.parentElement!, body)).toBe(true);
    });

    test("shows the command, its status in words and the output", () => {
      const root = mount({ status: "failed", statusLabel: "Exit 1" });
      expect(root.querySelector(".culmen-terminal-output__command")!.textContent).toBe("pnpm test");
      expect(root.querySelector(".culmen-terminal-output__status")!.textContent).toBe("Exit 1");
      expect(pre(root).textContent).toBe("128 tests passed");
    });

    test("scrolls long lines sideways from the keyboard, and wraps them on request", () => {
      const children = "error: expected the retry helper to stop after three attempts";
      const scrolling = pre(mount({ children }, narrow()));
      expect(scrolling.tabIndex).toBe(0);
      expect(scrolling.scrollWidth).toBeGreaterThan(scrolling.clientWidth);
      const wrapping = pre(mount({ children, wrap: true }, narrow()));
      expect(wrapping.scrollWidth).toBe(wrapping.clientWidth);
    });

    test("numbers and marks lines without putting numbers in the text", () => {
      const root = mount({ children: printed, lineNumbers: true, markedLines: [2] });
      const lines = [...root.querySelectorAll<HTMLElement>(".culmen-code-block__line")];
      expect(lines.map((line) => [line.localName, line.dataset["line"]])).toEqual([
        ["span", "1"],
        ["mark", "2"],
        ["span", "3"],
        ["span", "4"],
      ]);
      expect(getComputedStyle(lines[0]!, "::before").content).toContain('"1"');
      expect(parseFloat(getComputedStyle(lines[1]!).borderInlineStartWidth)).toBeGreaterThan(0);
      expect(pre(root).textContent).toBe(printed);
    });

    test.runIf(server.browser === "chromium")(
      "keeps the bar of a marked line in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount({ markedLines: [1] }).querySelector("mark")!);
          expect(style.borderInlineStartStyle).toBe("solid");
          expect(style.borderInlineStartColor).not.toBe(style.backgroundColor);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );

    test("limits the height of followed output", () => {
      const children = "line\n".repeat(60);
      const followed = pre(mount({ children, follow: true }));
      expect(followed.scrollHeight).toBeGreaterThan(followed.clientHeight);
      const whole = pre(mount({ children }));
      expect(whole.scrollHeight).toBe(whole.clientHeight);
    });
  });

  describe.runIf(scripted)("TerminalOutput folding", () => {
    test("folds long output behind a button that says how long it is", async () => {
      const root = mount({ children: printed, foldAfter: 2 });
      const fold = root.querySelector<HTMLElement>(".culmen-code-block__fold")!;
      expect([fold.textContent, fold.getAttribute("aria-expanded")]).toEqual([
        "Show all 4 lines",
        "false",
      ]);
      expect(pre(root).textContent).toBe("one\ntwo\n");
      await userEvent.click(fold);
      await vi.waitFor(() => expect(pre(root).textContent).toBe(printed));
      expect([fold.textContent, fold.getAttribute("aria-expanded")]).toEqual([
        "Show fewer lines",
        "true",
      ]);
    });
  });
}
