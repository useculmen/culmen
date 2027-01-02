import type { FileChange } from "@culmen/core";
import spec from "@culmen/core/specs/file-changes";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export type FileChangesContract = StaticContract<typeof spec> & { title: string };

export type Render = (props: FileChangesContract, container: HTMLElement) => () => void;

export const fileChangesFixture: readonly FileChange[] = [
  { path: "src/retry.ts", status: "modified", additions: 12, deletions: 3 },
  { path: "src/retry.test.ts", status: "added", additions: 48 },
  { path: "src/legacy-retry.ts", status: "deleted", deletions: 20 },
];

export function describeFileChanges(render: Render) {
  const mount = describeStatic(spec, render, { title: "3 files changed" });

  describe("FileChanges", () => {
    test("is a region named by its title that lists every file", () => {
      const root = mount();
      expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "3 files changed",
      );
      expect(
        [...root.querySelectorAll("ul > li .culmen-file-changes__path")].map(
          (path) => path.textContent,
        ),
      ).toEqual(fileChangesFixture.map((change) => change.path));
    });

    test("says each file's status in words and shows it as a letter, not only a color", () => {
      const files = [...mount().querySelectorAll(".culmen-file-changes__file")];
      expect(
        files.map((file) => [
          file.querySelector(".culmen-file-changes__status")!.textContent,
          getComputedStyle(file, "::before").content,
        ]),
      ).toEqual([
        ["Modified", '"M" / ""'],
        ["Added", '"A" / ""'],
        ["Deleted", '"D" / ""'],
      ]);
    });
  });
}
