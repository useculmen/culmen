import spec from "@culmen/core/specs/error-summary";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export interface ErrorSummaryErrorContract {
  message: string;
  field?: string;
}

export type ErrorSummaryContract = StaticContract<typeof spec> & { title: string };

export type Render = (props: ErrorSummaryContract, container: HTMLElement) => () => void;

export const errorSummaryFixture: readonly ErrorSummaryErrorContract[] = [
  { field: "email", message: "Enter an email address, like name@example.com" },
  { field: "start", message: "Enter a start time" },
  { message: "Your session ran out, so sign in again" },
];

export function describeErrorSummary(render: Render) {
  const mount = describeStatic(spec, render, { title: "There is a problem" });

  describe("ErrorSummary", () => {
    test("is an alert named by its title", () => {
      const root = mount();
      expect(root.getAttribute("role")).toBe("alert");
      expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "There is a problem",
      );
    });

    test("links each error to its field and leaves an error with no field as text", () => {
      const items = [...mount().querySelectorAll(".culmen-error-summary__item")];
      expect(
        items.map((item) => [item.textContent, item.querySelector("a")?.getAttribute("href")]),
      ).toEqual([
        ["Enter an email address, like name@example.com", "#email"],
        ["Enter a start time", "#start"],
        ["Your session ran out, so sign in again", undefined],
      ]);
    });

    test("can take focus without joining the tab order, and gives links a 24 pixel target", () => {
      const root = mount();
      expect(root.tabIndex).toBe(-1);
      for (const link of root.querySelectorAll(".culmen-error-summary__link"))
        expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test("tells links from the text around them by more than color", () => {
      const link = mount().querySelector(".culmen-error-summary__link")!;
      expect(getComputedStyle(link).textDecorationLine).toBe("underline");
    });
  });
}
