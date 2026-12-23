import type { ChangeDetails, Model } from "@culmen/core";
import spec from "@culmen/core/specs/model-picker";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface ModelPickerContract extends StaticContract<typeof spec> {
  models?: readonly Model[];
  multiple?: boolean;
  defaultValue?: string | string[];
  onValueChange?: (value: string | string[] | null, details: ChangeDetails) => void;
}

export type Render = (props: ModelPickerContract, container: HTMLElement) => () => void;

export const modelsFixture: readonly Model[] = [
  {
    value: "swift",
    label: "Swift",
    provider: "North",
    description: "Quick answers",
    abilities: ["Images"],
  },
  { value: "deep", label: "Deep", provider: "North", description: "Hard problems" },
  { value: "local", label: "Local", provider: "This device" },
  { value: "old", label: "Old", provider: "This device", disabled: true },
];

const many: readonly Model[] = [
  ...modelsFixture,
  ...["A", "B", "C", "D"].map((letter) => ({
    value: letter,
    label: `Model ${letter}`,
    provider: "Lab",
  })),
];

const list = () => document.querySelector<HTMLElement>('[role="listbox"]');

const options = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].filter(
    (option) => option.offsetHeight > 0,
  );

const search = () => document.querySelector<HTMLInputElement>(".culmen-select__search")!;

const names = () =>
  options().map((option) => option.querySelector(".culmen-model-picker__name")!.textContent);

export function describeModelPicker(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, ModelPickerContract>(
    spec,
    render,
    {},
    renderMarkup(spec),
  );

  const openWith = async (props: ModelPickerContract = {}) => {
    const button = mount(props);
    button.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(list).not.toBeNull();
    return button;
  };

  describe("ModelPicker", () => {
    test("names the button by the chosen model", () => {
      const button = mount();
      expect(button.getAttribute("aria-label")).toBe("Model: Swift");
      expect(button.textContent).toBe("Swift");
    });
  });

  describe.runIf(scripted)("ModelPicker behavior", () => {
    test("groups the models by provider, chooses by keyboard and returns focus", async () => {
      const onValueChange = vi.fn();
      const button = await openWith({ onValueChange });
      expect(button.getAttribute("aria-expanded")).toBe("true");
      expect(
        [...document.querySelectorAll('[role="group"]')].map(
          (group) => group.querySelectorAll('[role="option"]').length,
        ),
      ).toEqual([2, 2]);
      await expect.poll(() => list()!.contains(document.activeElement)).toBe(true);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["deep"]);
      await expect.poll(list).toBeNull();
      expect(button.textContent).toBe("Deep");
      expect(document.activeElement).toBe(button);
    });

    test("opens and closes by pointer, and closes with Escape", async () => {
      const button = mount();
      await userEvent.click(button);
      await expect.poll(list).not.toBeNull();
      await userEvent.click(button, { force: true });
      await expect.poll(list).toBeNull();
      expect(button.getAttribute("aria-expanded")).toBe("false");
      await userEvent.click(button);
      await expect.poll(list).not.toBeNull();
      await userEvent.keyboard("{Escape}");
      await expect.poll(list).toBeNull();
      expect(document.activeElement).toBe(button);
    });

    test("chooses several and shows how many", async () => {
      const onValueChange = vi.fn();
      const button = await openWith({ multiple: true, defaultValue: ["swift"], onValueChange });
      await userEvent.click(options()[1]!);
      expect(onValueChange.mock.lastCall![0]).toEqual(["swift", "deep"]);
      expect(button.textContent).toBe("2 models");
      expect(button.getAttribute("aria-label")).toBe("Model: 2 models, Swift and Deep");
      expect(list()).not.toBeNull();
    });

    test("searches a longer list by name, provider and ability", async () => {
      await openWith({ models: many });
      await expect.poll(() => document.activeElement).toBe(search());
      await userEvent.keyboard("images");
      await expect.poll(names).toEqual(["Swift"]);
      await userEvent.clear(search());
      await userEvent.keyboard("this dev");
      await expect.poll(names).toEqual(["Local", "Old"]);
      await userEvent.clear(search());
      await userEvent.keyboard("nothing");
      await expect.poll(names).toEqual([]);
    });

    test("keeps the model when the app refuses the change", async () => {
      const button = await openWith({ onValueChange: (_, details) => details.cancel() });
      await userEvent.click(options()[1]!);
      expect(button.textContent).toBe("Swift");
    });
  });
}
