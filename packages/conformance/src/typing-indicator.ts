import spec from "@culmen/core/specs/typing-indicator";
import { afterEach, describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export type TypingIndicatorContract = StaticContract<typeof spec>;

export type Render = (props: TypingIndicatorContract, container: HTMLElement) => () => void;

export type RenderLive = (
  names: readonly string[],
  container: HTMLElement,
) => { update: (names: readonly string[]) => void; dispose: () => void };

export function describeTypingIndicator(render: Render, renderLive?: RenderLive) {
  const mount = describeStatic<typeof spec, TypingIndicatorContract>(spec, render);
  const disposers: (() => void)[] = [];
  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
  });

  describe("TypingIndicator", () => {
    test("says who is typing in words", () => {
      expect(mount().querySelector(".culmen-typing-indicator__label")!.textContent).toBe(
        "Ada Reyes is typing",
      );
    });
  });

  describe.runIf(renderLive)("TypingIndicator behavior", () => {
    test("announces the start only, and keeps its height when nobody types", () => {
      const host = document.body.appendChild(document.createElement("main"));
      const { update, dispose } = renderLive!([], host);
      disposers.push(dispose);
      const root = host.querySelector<HTMLElement>(".culmen-typing-indicator")!;
      const region = root.querySelector(".culmen-live-region")!;
      const height = root.offsetHeight;
      expect(height).toBeGreaterThan(0);
      expect(region.textContent).toBe("");
      update(["Ada Reyes"]);
      expect(region.textContent).toBe("Ada Reyes is typing");
      expect(root.offsetHeight).toBe(height);
      update(["Ada Reyes", "Ben Ito"]);
      expect(root.querySelector(".culmen-typing-indicator__label")!.textContent).toBe(
        "Ada Reyes and Ben Ito are typing",
      );
      expect(region.textContent).toBe("Ada Reyes is typing");
      update([]);
      expect(root.querySelector(".culmen-typing-indicator__label")).toBeNull();
      expect(root.offsetHeight).toBe(height);
    });
  });
}
