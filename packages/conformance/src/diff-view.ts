import spec from "@culmen/core/specs/diff-view";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";
import { scrollPast } from "./overlay.ts";

export type DiffViewContract = StaticContract<typeof spec> & { fileName: string };

export type Render = (props: DiffViewContract, container: HTMLElement) => () => void;

export const diffViewFixture = `@@ -10,4 +10,5 @@
 export async function retry(run) {
-  await run();
+  const result = await run();
+  if (result.ok) return result;
 }
`;

export function describeDiffView(render: Render) {
  const mount = describeStatic(spec, render, { fileName: "src/retry.ts" });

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
      const host = document.createElement("main");
      host.style.inlineSize = "12rem";
      document.body.append(host);
      const root = mount({}, host);
      const pre = root.querySelector<HTMLElement>(".culmen-diff-view__pre")!;
      expect(pre.tabIndex).toBe(0);
      expect(pre.scrollWidth).toBeGreaterThan(pre.clientWidth);
      expect(root.querySelector("ins")!.getBoundingClientRect().width).toBeGreaterThan(
        pre.clientWidth,
      );
    });
  });
}
