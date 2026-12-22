import type { Passage } from "@culmen/core";
import spec from "@culmen/core/specs/highlight";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export interface HighlightContract extends StaticContract<typeof spec> {
  query?: string | string[];
  passages?: Passage[];
}

export type Render = (props: HighlightContract, container: HTMLElement) => () => void;

export const highlightFixture = { text: "Retry the upload after a timeout", query: "upload" };

const marks = (root: HTMLElement) =>
  [...root.querySelectorAll("mark")].map((mark) => mark.textContent);

export function describeHighlight(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, HighlightContract>(spec, render);

  describe("Highlight", () => {
    test("marks the match and keeps the whole text", () => {
      const root = mount();
      expect(marks(root)).toEqual(["upload"]);
      expect(root.textContent).toBe(highlightFixture.text);
    });

    test("gives the mark a background and keeps its text size", () => {
      const root = mount();
      const mark = getComputedStyle(root.querySelector("mark")!);
      expect(mark.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
      expect(mark.fontSize).toBe(getComputedStyle(root).fontSize);
    });
  });

  describe.runIf(scripted)("Highlight matching", () => {
    test("marks each word of a query", () => {
      expect(marks(mount({ query: "TIMEOUT retry" }))).toEqual(["Retry", "timeout"]);
    });

    test("marks a listed phrase as it is written", () => {
      expect(marks(mount({ query: ["the upload"] }))).toEqual(["the upload"]);
    });

    test("marks given passages", () => {
      expect(marks(mount({ query: [], passages: [{ start: 0, end: 5 }] }))).toEqual(["Retry"]);
    });

    test("marks nothing without a match", () => {
      const root = mount({ query: "download" });
      expect(marks(root)).toEqual([]);
      expect(root.textContent).toBe(highlightFixture.text);
    });
  });
}
