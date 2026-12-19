import type { QuestionOption } from "@culmen/core";
import spec from "@culmen/core/specs/question";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export type QuestionContract = StaticContract<typeof spec> & { prompt: string };

export type Render = (props: QuestionContract, container: HTMLElement) => () => void;

export const questionFixture: readonly QuestionOption[] = [
  { value: "postgres", label: "Postgres", detail: "Already runs in staging" },
  { value: "sqlite", label: "SQLite", detail: "No server to manage" },
  { value: "later", label: "Decide later", detail: "Keep the in-memory store for now" },
];

const inputs = (root: HTMLElement) => [...root.querySelectorAll<HTMLInputElement>("input")];

export function describeQuestion(render: Render) {
  const mount = describeStatic(spec, render, { prompt: "Which database should I set up?" });

  describe("Question", () => {
    test("groups the options under the prompt as one required choice", () => {
      const root = mount();
      expect(root.querySelector("fieldset > legend")!.textContent).toBe(
        "Which database should I set up?",
      );
      expect(inputs(root).map((input) => [input.type, input.name, input.required])).toEqual(
        questionFixture.map(() => ["radio", "answer", true]),
      );
    });

    test("names each option by its label and detail", () => {
      expect(inputs(mount()).map((input) => input.labels![0]!.textContent)).toEqual(
        questionFixture.map((option) => option.label + option.detail),
      );
    });

    test("marks the chosen option with more than the native control", () => {
      const root = mount();
      const [first, second] = [...root.querySelectorAll<HTMLElement>(".culmen-question__option")];
      inputs(root)[0]!.click();
      expect(getComputedStyle(first!).borderColor).not.toBe(getComputedStyle(second!).borderColor);
    });

    test("turns every option and button off when disabled", () => {
      const root = mount({ disabled: true });
      expect(
        [...root.querySelectorAll<HTMLInputElement | HTMLButtonElement>("input, button")].every(
          (control) => control.matches(":disabled"),
        ),
      ).toBe(true);
    });
  });
}
