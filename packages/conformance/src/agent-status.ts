import spec from "@culmen/core/specs/agent-status";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export type AgentStatusContract = StaticContract<typeof spec> & { label: string };

export type Render = (props: AgentStatusContract, container: HTMLElement) => () => void;

const dot = (root: HTMLElement) =>
  getComputedStyle(root.querySelector(".culmen-agent-status__dot")!);

export function describeAgentStatus(render: Render) {
  const mount = describeStatic(spec, render, { label: "Working" });

  describe("AgentStatus states", () => {
    test("announces its label as a status and hides the dot from assistive technology", () => {
      const root = mount({ state: "working" });
      expect(root.getAttribute("role")).toBe("status");
      expect(root.textContent).toBe("Working");
      expect(root.querySelector(".culmen-agent-status__dot")!.getAttribute("aria-hidden")).toBe(
        "true",
      );
    });

    test("gives every state its own dot, so color is not the only signal", () => {
      const shapes = spec.props.state.type.map((state) => {
        const style = dot(mount({ state }));
        return [
          style.borderRadius,
          style.backgroundImage,
          style.backgroundColor,
          style.borderBlockStartWidth,
          style.rotate,
          style.animationName,
        ].join();
      });
      expect(new Set(shapes).size).toBe(spec.props.state.type.length);
    });

    test("moves only while working", () => {
      const moving = spec.props.state.type.filter(
        (state) => dot(mount({ state })).animationName !== "none",
      );
      expect(moving).toEqual(["working"]);
    });
  });
}
