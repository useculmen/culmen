import type { ChangeDetails, PermissionDecision, PermissionRule } from "@culmen/core";
import spec from "@culmen/core/specs/permission-rules";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { describeStatic } from "./static.ts";

export const permissionFixture: readonly PermissionRule[] = [
  {
    id: "mail",
    title: "Send email",
    description: "To people outside the company",
    decision: "ask",
  },
  { id: "delete", title: "Delete invoices", decision: "deny", setBy: "Finance" },
];

export interface PermissionRulesContract {
  class?: string;
  onDecisionChange?: (id: string, decision: PermissionDecision, details: ChangeDetails) => void;
  onRemove?: (id: string, details: ChangeDetails) => void;
}

export type Render = (props: PermissionRulesContract, container: HTMLElement) => () => void;

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-permission-rules__${name}`)!;

export function describePermissionRules(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, PermissionRulesContract>(spec, render);

  describe("PermissionRules parts", () => {
    test("offers no control on a rule that someone else set", () => {
      const fixed = mount().querySelectorAll(".culmen-permission-rules__item")[1]!;
      expect(fixed.querySelector("select, button")).toBeNull();
      expect(fixed.textContent).toContain("Set by Finance");
      expect(fixed.textContent).toContain("Never");
    });

    test("stays inside a phone screen", () => {
      const root = mount();
      root.style.inlineSize = "18rem";
      expect(root.scrollWidth).toBe(root.clientWidth);
    });
  });

  describe.runIf(scripted)("PermissionRules behavior", () => {
    test("reports a new decision, and shows what the app has", async () => {
      const onDecisionChange = vi.fn();
      const root = mount({ onDecisionChange });
      const select = root.querySelector("select")!;
      expect(select.value).toBe("ask");
      await userEvent.selectOptions(select, "Allow");
      expect(onDecisionChange.mock.calls[0]!.slice(0, 2)).toEqual(["mail", "allow"]);
      expect(select.value).toBe("ask");
    });

    test("reports a removal", async () => {
      const onRemove = vi.fn();
      const root = mount({ onRemove });
      part(root, "remove").focus();
      await userEvent.keyboard("{Enter}");
      expect(onRemove.mock.calls[0]![0]).toBe("mail");
    });
  });
}
