import { agentStatusIcons } from "@culmen/core";
import spec from "@culmen/core/specs/agent-status";
import { describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";
import { drawnIcon, renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export type AgentStatusContract = StaticContract<typeof spec> & { label: string };

export type Render = (props: AgentStatusContract, container: HTMLElement) => () => void;

export const renderAgentStatusMarkup: Render = (props, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const status = props.status ?? spec.props.status.default;
  container
    .querySelector(".culmen-agent-status__icon use")!
    .setAttribute("href", `#${agentStatusIcons[status].name}`);
  return dispose;
};

const icon = (root: HTMLElement) => root.querySelector<SVGElement>(".culmen-agent-status__icon")!;

export function describeAgentStatus(render: Render) {
  const mount = describeStatic(spec, render, { label: "Working" }, renderAgentStatusMarkup);

  describe("AgentStatus statuses", () => {
    test("announces its label as a status and hides the icon from assistive technology", () => {
      const root = mount({ status: "running" });
      expect(root.getAttribute("role")).toBe("status");
      expect(root.textContent).toBe("Working");
      expect(icon(root).getAttribute("aria-hidden")).toBe("true");
    });

    test("gives every status its own icon, so color is not the only signal", () => {
      const glyphs = spec.props.status.type.map((status) => drawnIcon(icon(mount({ status }))));
      expect(glyphs).toEqual(spec.props.status.type.map((status) => agentStatusIcons[status].name));
      expect(new Set(glyphs).size).toBe(spec.props.status.type.length);
    });

    test.runIf(server.browser === "chromium")(
      "keeps its icons still when the user prefers reduced motion",
      async () => {
        await commands.emulateReducedMotion(true);
        try {
          expect(getComputedStyle(icon(mount({ status: "running" }))).animationName).toBe("none");
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );

    test("moves only while running", () => {
      const moving = spec.props.status.type.filter(
        (status) => getComputedStyle(icon(mount({ status }))).animationName !== "none",
      );
      expect(moving).toEqual(["running"]);
    });
  });
}
