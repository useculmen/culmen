import type { StagedChange } from "@culmen/core/engines/operate";
import spec from "@culmen/core/specs/change-review";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export type ChangeReviewContract = StaticContract<typeof spec> & { title: string };

export type Render = (props: ChangeReviewContract, container: HTMLElement) => () => void;

const change = (
  id: string,
  label: string,
  before: unknown,
  after: unknown,
  rest: Partial<StagedChange> = {},
): StagedChange => ({
  id,
  target: label,
  key: "value",
  label,
  before,
  after,
  by: { kind: "agent", id: "planner", name: "Planner" },
  at: 0,
  status: "open",
  applied: true,
  covered: false,
  saving: false,
  ...rest,
});

export const changeReviewFixture: readonly StagedChange[] = [
  change("1", "Project name", "Apollo", "Atlas"),
  change("2", "Seats", 20, 60, { problem: { status: "conflict", current: 40 } }),
  change("3", "Active", false, true, { status: "kept" }),
  change("4", "Role", "Viewer", "Admin", { status: "undone", applied: false }),
];

export function describeChangeReview(render: Render) {
  const mount = describeStatic(spec, render, { title: "2 changes to review" });

  describe("ChangeReview", () => {
    test("is a region named by its title, which announces what is left", () => {
      const root = mount();
      const title = document.getElementById(root.getAttribute("aria-labelledby")!)!;
      expect(title.textContent).toBe("2 changes to review");
      expect(title.getAttribute("role")).toBe("status");
    });

    test("names each button after its change and offers none for a decided change", () => {
      const names = [...mount().querySelectorAll("li")].map((item) =>
        [...item.querySelectorAll("button")].map((button) => button.getAttribute("aria-label")),
      );
      expect(names).toEqual([
        ["Undo: Project name", "Keep: Project name"],
        ["Undo: Seats", "Keep: Seats"],
        [],
        [],
      ]);
    });
  });
}
