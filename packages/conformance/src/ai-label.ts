import { aiLabelMessages } from "@culmen/core";
import spec from "@culmen/core/specs/ai-label";
import { describe, expect, test } from "vitest";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const renderAiLabelMarkup: Render = (props, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const { work = "written", confidence = "unstated" } = props;
  container.querySelector(".culmen-ai-label__work")!.textContent =
    aiLabelMessages[`aiLabel.${work}`];
  const sure = container.querySelector(".culmen-ai-label__confidence")!;
  if (confidence === "unstated") sure.remove();
  else sure.textContent = aiLabelMessages[`aiLabel.${confidence}`];
  return dispose;
};

export function describeAiLabel(render: Render) {
  const mount = describeStatic(
    spec,
    render,
    { children: "It found no invoice for March." },
    renderAiLabelMarkup,
  );

  describe("AiLabel words", () => {
    test("says what AI did and nothing about confidence that was not given", () => {
      const said = spec.props.work.type.map((work) =>
        [...mount({ work }).children].map(({ textContent }) => textContent).filter(Boolean),
      );
      expect(said).toEqual([
        ["Written by AI", "It found no invoice for March."],
        ["Edited by AI", "It found no invoice for March."],
        ["Made with AI", "It found no invoice for March."],
      ]);
    });

    test("says each level of confidence in its own words, without a number", () => {
      const said = (["low", "medium", "high"] as const).map(
        (confidence) =>
          mount({ confidence }).querySelector(".culmen-ai-label__confidence")!.textContent,
      );
      expect(new Set(said).size).toBe(3);
      expect(said.join()).not.toMatch(/\d/);
    });
  });
}
