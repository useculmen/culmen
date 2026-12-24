import type { ChatMessage } from "@culmen/core";
import spec from "@culmen/core/specs/captions";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

const say = (id: string, from: ChatMessage["from"], text: string): ChatMessage => ({
  id,
  from,
  parts: [{ type: "text", id, text, streaming: false }],
});

export const captionMessages = [
  say("0", "assistant", "Good morning."),
  say("1", "user", "Which invoices are still open?"),
  say("2", "assistant", "Three invoices are open. The oldest one is from March."),
];

export function describeCaptions(render: Render) {
  const mount = describeStatic(spec, render);

  describe("Captions layout", () => {
    test("keeps the newest line of a long text in view", () => {
      const root = mount();
      root.style.inlineSize = "16rem";
      const line = root.querySelectorAll<HTMLElement>(".culmen-captions__text")[1]!;
      const text = line.firstElementChild!;
      const lineHeight = parseFloat(getComputedStyle(line).lineHeight);
      text.textContent = "The oldest one is from March. ".repeat(20);
      expect(line.getBoundingClientRect().height).toBeCloseTo(lineHeight * 3, 0);
      expect(text.getBoundingClientRect().bottom).toBeCloseTo(
        line.getBoundingClientRect().bottom,
        0,
      );
    });
  });
}
