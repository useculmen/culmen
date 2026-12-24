import "@culmen/css/field.css";
import "@culmen/css/combobox.css";
import { comboboxItems, describeCombobox } from "@culmen/conformance/combobox";
import type { ReactNode } from "react";
import { describe, expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount as show, mountWith } from "../story-support/mount.tsx";
import { Combobox } from "./combobox.tsx";

describeCombobox(({ class: className, ...props }, container) =>
  show(<Combobox<boolean> items={comboboxItems} {...props} className={className} />, container),
);

const options = () =>
  [...document.querySelectorAll('[role="option"]:not([hidden])')].map(
    (option) => option.textContent,
  );

test("keeps the text and the focus when the items change while a person types", async () => {
  const container = document.body.appendChild(document.createElement("main"));
  const { dispose, set } = mountWith(
    ["Norway"],
    (items) => <Combobox label="Country" items={items} />,
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  const input = container.querySelector("input")!;
  await userEvent.type(input, "Po");
  await expect.poll(options).toEqual([]);
  set(["Norway", "Poland", "Portugal"]);
  await expect.poll(options).toEqual(["Poland", "Portugal"]);
  expect(input.value).toBe("Po");
  expect(document.activeElement).toBe(input);
  await userEvent.type(input, "r");
  await expect.poll(options).toEqual(["Portugal"]);
  set([]);
  await expect.poll(options).toEqual([]);
  expect(input.value).toBe("Por");
});

const inForm = <T,>(first: T, view: (given: T) => ReactNode) => {
  const form = document.body.appendChild(document.createElement("form"));
  const { dispose, set } = mountWith(first, view, form);
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  return set;
};

const country = (items: { value: string; label: string }[]) => (
  <Combobox label="Country" name="country" items={items} defaultValue="no" />
);
const input = () => document.querySelector<HTMLInputElement>("[role=combobox]")!;

describe("shows its choice", () => {
  const norway = [{ value: "no", label: "Norway" }];

  test("when its item loads after a person typed and gave up", async () => {
    const set = inForm<typeof norway>([], country);
    await userEvent.type(input(), "x");
    await userEvent.keyboard("{Escape}{Tab}");
    set(norway);
    await expect.poll(() => input().value).toBe("Norway");
  });

  test("when its item is gone", async () => {
    const set = inForm(norway, country);
    set([]);
    expect(input().value).toBe("Norway");
    expect(new FormData(document.querySelector("form")!).getAll("country")).toEqual(["no"]);
  });
});

const cities = (label: string) => [
  { value: "a", label: "Berlin", group: "Germany" },
  { value: "b", label, group: "Germany" },
  { value: "c", label: "Bern", group: "Switzerland" },
];

test("draws no option again when one label changes", async () => {
  const set = inForm(cities("Bonn"), (items) => <Combobox label="City" items={items} />);
  await userEvent.click(input());
  await expect.poll(options).toEqual(["Berlin", "Bonn", "Bern"]);
  const before = [...document.querySelectorAll('[role="option"]')];
  set(cities("Bochum"));
  expect(options()).toEqual(["Berlin", "Bochum", "Bern"]);
  expect([...document.querySelectorAll('[role="option"]')]).toEqual(before);
});

test("goes back to the chosen label when someone types and gives up", async () => {
  const set = inForm([{ value: "no", label: "Norway" }], country);
  await userEvent.fill(input(), "No");
  await userEvent.tab();
  await expect.poll(() => input().value).toBe("Norway");
  set([{ value: "no", label: "Norge" }]);
  expect(input().value).toBe("Norge");
});
