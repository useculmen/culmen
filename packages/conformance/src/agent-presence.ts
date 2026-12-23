import type { AgentPosition } from "@culmen/core/engines/bridge";
import spec from "@culmen/core/specs/agent-presence";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

const control = (y: number) => {
  const element = document.createElement("div");
  element.style.cssText = `position: fixed; inset: ${y}px auto auto 24px; inline-size: 160px; block-size: 36px;`;
  document.body.append(element);
  return element;
};

export const agentPresenceFixture = (): readonly AgentPosition[] => [
  {
    agent: { kind: "agent", id: "planner", name: "Planner" },
    element: control(48),
    status: "running",
  },
  {
    agent: { kind: "agent", id: "buyer", name: "Buyer" },
    element: control(120),
    status: "waiting",
  },
];

export function describeAgentPresence(render: Render) {
  const mount = describeStatic(spec, render);

  describe("AgentPresence", () => {
    test("says which agents work and which wait, and keeps the frames to the eye", () => {
      const root = mount();
      expect(root.querySelector('[role="status"]')!.textContent).toBe(
        "Planner is using this page. Buyer is waiting for you",
      );
      expect(root.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
    });

    test("lets clicks through to the page", () => {
      expect(getComputedStyle(mount()).pointerEvents).toBe("none");
    });

    test("marks a waiting agent by the shape of its frame, not only a color", () => {
      const [running, waiting] = [...mount().querySelectorAll(".culmen-agent-presence__agent")].map(
        (frame) => getComputedStyle(frame).outlineStyle,
      );
      expect(running).not.toBe(waiting);
    });
  });
}
