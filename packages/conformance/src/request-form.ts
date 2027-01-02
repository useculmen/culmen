import type { FormField } from "@culmen/core";
import spec from "@culmen/core/specs/request-form";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const requestFormTitle = "Where should I deploy the preview?";

export const requestFormDetail = "I need these before I can start the deploy.";

export const requestFormFixture: readonly FormField[] = [
  {
    name: "name",
    label: "Name",
    type: "text",
    required: true,
    description: "Shows in the address.",
  },
  {
    name: "region",
    label: "Region",
    type: "choice",
    required: true,
    options: [
      { value: "eu", label: "Europe" },
      { value: "us", label: "United States" },
    ],
  },
  { name: "copies", label: "Copies", type: "integer", min: 1, max: 5 },
  { name: "seed", label: "Fill it with sample data", type: "boolean" },
];

const controls = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLInputElement | HTMLButtonElement>("input, button"),
];

export function describeRequestForm(render: Render) {
  const mount = describeStatic(spec, render);

  describe("RequestForm", () => {
    test("groups the fields under what the agent asks for", () => {
      expect(mount().querySelector("fieldset > legend")!.textContent).toBe(requestFormTitle);
    });

    test("names every control, and never by a name the agent chose", () => {
      const inputs = [...mount().querySelectorAll("input")];
      expect(inputs.map((input) => [input.name, input.labels![0]!.textContent])).toEqual([
        ["field-0", "Name"],
        ["field-1", "Europe"],
        ["field-1", "United States"],
        ["field-2", "Copies"],
        ["field-3", "Fill it with sample data"],
      ]);
    });

    test("leaves the check of the values to the form, so its own messages show", () => {
      expect((mount() as HTMLFormElement).noValidate).toBe(true);
    });

    test("turns every field and button off when disabled", () => {
      expect(
        controls(mount({ disabled: true })).every((control) => control.matches(":disabled")),
      ).toBe(true);
    });
  });
}
