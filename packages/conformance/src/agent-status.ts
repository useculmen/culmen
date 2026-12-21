import { agentStatusIcons } from "@culmen/core";
import spec from "@culmen/core/specs/agent-status";
import { describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export type AgentStatusContract = StaticContract<typeof spec> & { label: string };

export type Render = (props: AgentStatusContract, container: HTMLElement) => () => void;

export const renderAgentStatusMarkup: Render = (props, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const state = props.state ?? spec.props.state.default;
  container
    .querySelector(".culmen-agent-status__icon use")!
    .setAttribute("href", `#${agentStatusIcons[state]}`);
  return dispose;
};

const icon = (root: HTMLElement) => root.querySelector<SVGElement>(".culmen-agent-status__icon")!;

const glyph = (root: HTMLElement) => icon(root).querySelector("use")!.getAttribute("href")!;

export function describeAgentStatus(render: Render) {
  const mount = describeStatic(spec, render, { label: "Working" }, renderAgentStatusMarkup);

  describe("AgentStatus states", () => {
    test("announces its label as a status and hides the icon from assistive technology", () => {
      const root = mount({ state: "working" });
      expect(root.getAttribute("role")).toBe("status");
      expect(root.textContent).toBe("Working");
      expect(icon(root).getAttribute("aria-hidden")).toBe("true");
    });

    test("gives every state its own icon, so color is not the only signal", () => {
      const glyphs = spec.props.state.type.map((state) => glyph(mount({ state })));
      expect(glyphs.map((href) => href.split("#")[1])).toEqual(
        spec.props.state.type.map((state) => agentStatusIcons[state]),
      );
      expect(new Set(glyphs).size).toBe(spec.props.state.type.length);
    });

    test.runIf(server.browser === "chromium")(
      "keeps its icons still when the user prefers reduced motion",
      async () => {
        await commands.emulateReducedMotion(true);
        try {
          expect(getComputedStyle(icon(mount({ state: "working" }))).animationName).toBe("none");
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );

    test("moves only while working", () => {
      const moving = spec.props.state.type.filter(
        (state) => getComputedStyle(icon(mount({ state }))).animationName !== "none",
      );
      expect(moving).toEqual(["working"]);
    });
  });
}
