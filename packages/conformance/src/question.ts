import type { QuestionOption } from "@culmen/core";
import spec from "@culmen/core/specs/question";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { commandEnter } from "./command-enter.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export type QuestionContract = StaticContract<typeof spec> & { question: string };

export type Render = (props: QuestionContract, container: HTMLElement) => () => void;

export const questionFixture: readonly QuestionOption[] = [
  { value: "postgres", label: "Postgres", description: "Already runs in staging" },
  { value: "sqlite", label: "SQLite", description: "No server to manage" },
  { value: "later", label: "Decide later", description: "Keep the in-memory store for now" },
];

const named = (label: HTMLLabelElement) =>
  [...label.children]
    .filter((child) => child.ariaHidden !== "true")
    .map((child) => child.textContent)
    .join("");

const radios = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLInputElement>(".culmen-question__input"),
];

export function describeQuestion(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, { question: "Which database should I set up?" });

  describe("Question", () => {
    test("groups the options under the question as one required choice", () => {
      const root = mount();
      expect(root.querySelector("fieldset > legend")!.textContent).toBe(
        "Which database should I set up?",
      );
      expect(radios(root).map((input) => [input.name, input.required])).toEqual(
        [...questionFixture, "other"].map(() => ["answer", true]),
      );
    });

    test("names each option by its label and description", () => {
      expect(radios(mount()).map((input) => named(input.labels![0]!))).toEqual([
        ...questionFixture.map((option) => option.label + option.description),
        "Other",
      ]);
    });

    test("numbers each option, on screen and as its key shortcut", () => {
      const root = mount();
      expect(radios(root).map((input) => input.getAttribute("aria-keyshortcuts"))).toEqual([
        "1",
        "2",
        "3",
        "4",
      ]);
      expect(
        [...root.querySelectorAll<HTMLElement>(".culmen-question__key")].map((key) => [
          key.textContent,
          key.ariaHidden,
          key.checkVisibility(),
        ]),
      ).toEqual(["1", "2", "3", "4"].map((key) => [key, "true", true]));
    });

    test("marks the chosen option with more than the native control", () => {
      const root = mount();
      const [first, second] = [...root.querySelectorAll<HTMLElement>(".culmen-question__option")];
      radios(root)[0]!.click();
      expect(getComputedStyle(first!).borderColor).not.toBe(getComputedStyle(second!).borderColor);
    });

    test("shows a named field for a typed answer only while Other is chosen", () => {
      const root = mount();
      const field = root.querySelector<HTMLInputElement>(".culmen-question__other")!;
      expect(field.getAttribute("aria-label")).toBe("Your answer");
      expect(getComputedStyle(field).display).toBe("none");
      radios(root).at(-1)!.click();
      expect(getComputedStyle(field).display).toBe("block");
      radios(root)[0]!.click();
      expect(getComputedStyle(field).display).toBe("none");
    });

    test("labels the note field", () => {
      const note = mount().querySelector<HTMLTextAreaElement>(".culmen-question__note-input")!;
      expect(note.labels[0]!.textContent).toBe("Add a note");
    });

    test.runIf(scripted)("answers once from the note, and not before a choice", async () => {
      const root = mount();
      const answered = vi.fn((event: Event) => event.preventDefault());
      root.addEventListener("submit", answered, true);
      root.querySelector<HTMLElement>(".culmen-question__note-input")!.focus();
      await userEvent.keyboard(commandEnter);
      expect(answered).not.toHaveBeenCalled();
      radios(root)[0]!.click();
      root.querySelector<HTMLElement>(".culmen-question__note-input")!.focus();
      await userEvent.keyboard(commandEnter);
      expect(answered).toHaveBeenCalledOnce();
    });

    test("turns every option, field and button off when disabled", () => {
      const root = mount({ disabled: true });
      expect(
        [...root.querySelectorAll<HTMLElement>("input, textarea, button")].every((control) =>
          control.matches(":disabled"),
        ),
      ).toBe(true);
    });
  });
}
