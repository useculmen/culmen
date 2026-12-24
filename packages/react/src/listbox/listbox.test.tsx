import "@culmen/css/listbox.css";
import { describeListbox, listboxItems } from "@culmen/conformance/listbox";
import type { Choices } from "@culmen/core";
import type { ReactNode } from "react";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Listbox } from "./listbox.tsx";

describeListbox(({ class: className, ...props }, container) =>
  mount(<Listbox<boolean> items={listboxItems} {...props} className={className} />, container),
);

const show = <T,>(first: T, view: (given: T) => ReactNode, tag = "main") => {
  const container = document.body.appendChild(document.createElement(tag));
  const { dispose, set } = mountWith(first, view, container);
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  return set;
};
const zones = (items: Choices) => <Listbox label="Time zone" items={items} />;

const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')];
const focused = () => document.activeElement!.textContent;
const choices = (...values: string[]) => values.map((value) => ({ value, label: value }));
const grouped = (...values: string[]): Choices =>
  choices(...values).map((choice) => ({ ...choice, group: "Zones" }));
const picked = () =>
  options()
    .filter((option) => option.ariaSelected === "true")
    .map((option) => option.textContent);

test("keeps focus and the choice while its items change, down to an empty list", async () => {
  const set = show<Choices>(listboxItems, (items) => (
    <Listbox label="Time zone" items={items} defaultValue="utc" />
  ));
  await userEvent.click(options()[1]!);
  set([
    { value: "gmt", label: "London" },
    { value: "cet", label: "Berlin" },
  ]);
  expect(picked()).toEqual(["Berlin"]);
  expect(document.activeElement).toBe(options()[1]);
  set([{ value: "gmt", label: "London" }]);
  expect(picked()).toEqual([]);
  await userEvent.keyboard("{ArrowDown}");
  set([]);
  expect(options()).toEqual([]);
});

test("keeps focus where the browser drops it from an option that moves", async () => {
  const set = show<Choices>(choices("utc", "cet", "jst"), zones);
  await userEvent.click(options()[1]!);
  set(choices("gmt", "cet"));
  expect(focused()).toBe("cet");
  set(choices("jst", "cet", "gmt"));
  expect(focused()).toBe("cet");
  set(choices("cet", "gmt", "jst"));
  expect(focused()).toBe("cet");
  set(choices("gmt", "jst", "cet"));
  expect(focused()).toBe("cet");
  set(grouped("utc", "cet", "jst"));
  await userEvent.click(options()[1]!);
  set(grouped("jst", "cet", "utc"));
  expect(focused()).toBe("cet");
});

test("goes back to its default when the form is reset, and after a refusal", async () => {
  let isRefused = false;
  show(
    null,
    () => (
      <Listbox
        label="Time zone"
        name="zone"
        items={listboxItems}
        defaultValue="cet"
        onValueChange={(_value, details) => isRefused && details.cancel()}
      />
    ),
    "form",
  );
  const form = document.querySelector("form")!;
  const zone = () => new FormData(form).get("zone");
  await userEvent.click(options()[2]!);
  expect(zone()).toBe("ist");
  form.reset();
  await expect.poll(zone).toBe("cet");
  await expect.poll(picked).toEqual(["Amsterdam"]);
  isRefused = true;
  await userEvent.click(options()[0]!);
  expect(picked()).toEqual(["Amsterdam"]);
  expect(zone()).toBe("cet");
});
