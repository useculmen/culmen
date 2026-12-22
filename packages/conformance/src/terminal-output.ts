import spec from "@culmen/core/specs/terminal-output";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";
import { scrollPast } from "./overlay.ts";

export type TerminalOutputContract = StaticContract<typeof spec> & {
  command: string;
  statusLabel: string;
};

export type Render = (props: TerminalOutputContract, container: HTMLElement) => () => void;

const pre = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-terminal-output__pre")!;

const narrow = () => {
  const host = document.createElement("main");
  host.style.inlineSize = "12rem";
  document.body.append(host);
  return host;
};

export function describeTerminalOutput(render: Render) {
  const mount = describeStatic(spec, render, {
    command: "pnpm test",
    statusLabel: "Succeeded",
    children: "128 tests passed",
  });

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
  });
}
