import spec from "@culmen/core/specs/checkpoint";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export type CheckpointContract = StaticContract<typeof spec> & {
  label: string;
  time?: string | undefined;
};

export type Render = (props: CheckpointContract, container: HTMLElement) => () => void;

const named = (element: Element) =>
  element
    .getAttribute("aria-labelledby")!
    .split(" ")
    .map((id) => document.getElementById(id)!.textContent)
    .join(" ");

export function describeCheckpoint(render: Render) {
  const mount = describeStatic(spec, render, {
    label: "Before the refactor",
    time: "2 minutes ago",
  });

  describe("Checkpoint", () => {
    test("is a group named by its label, with a restore button named after it", () => {
      const root = mount();
      expect(named(root)).toBe("Before the refactor");
      expect(named(root.querySelector(".culmen-checkpoint__restore")!)).toBe(
        "Restore Before the refactor",
      );
    });

    test("leaves the time out when none is given", () => {
      const root = mount({ time: undefined });
      expect(root.querySelector(".culmen-checkpoint__time")).toBeNull();
    });

    test("turns the restore button off when disabled", () => {
      const button = mount({ disabled: true }).querySelector<HTMLButtonElement>(
        ".culmen-checkpoint__restore",
      )!;
      expect(button.disabled).toBe(true);
    });
  });
}
