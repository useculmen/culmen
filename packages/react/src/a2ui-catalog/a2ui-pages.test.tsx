import { a2uiDeliveryFixture } from "@culmen/conformance/a2ui-fixtures";
import { a2uiPageMedia } from "@culmen/conformance/a2ui-page-media";
import { outline } from "@culmen/conformance/outline";
import { sharedAnnouncer } from "@culmen/core";
import { useState, type ComponentType, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { pages } from "virtual:a2ui-pages";
import { A2uiSurface, a2uiCatalogs } from "../a2ui-surface/index.ts";
import { mount as draw } from "../story-support/mount.tsx";
import { culmenCatalogs, loadA2uiSpecs } from "./index.ts";

const catalogs = { ...a2uiCatalogs, ...culmenCatalogs };

const disposers: (() => void)[] = [];

beforeEach(() => commands.movePointerAway());

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  document.body.replaceChildren();
});

const mount = (element: ReactNode) => {
  const container = document.body.appendChild(document.createElement("div"));
  disposers.push(draw(element, container));
  return container;
};

const outlineIn = (container: Element) => () => {
  container.normalize();
  return outline(container.querySelector(".culmen-a2ui-surface")!);
};

const load = async (name: string) => {
  const page = pages.find((entry) => entry.name === name)!;
  const module = await page.load();
  return {
    Page: module[name] as ComponentType<Record<string, unknown>>,
    start: Object.entries(module).find(([key]) => key.endsWith("Data"))?.[1],
  };
};

test.each(pages)("$name draws the markup of its surface", async ({ name, surface }) => {
  const { Page, start } = await load(name);
  const expected = outlineIn(
    mount(<A2uiSurface surface={surface} catalogs={catalogs} media={a2uiPageMedia} />),
  );
  await expect.poll(expected, { timeout: 5000 }).not.toContain("culmen-a2ui-surface__pending");
  const actual = outlineIn(mount(<Page data={start} onDataChange={() => {}} />));
  await vi.waitFor(() => expect(actual()).toBe(expected()), { timeout: 5000 });
});

const open = async (name: string, callbacks: Record<string, unknown> = {}) => {
  const { Page, start } = await load(name);
  let current: unknown = start;
  let change: ((data: unknown) => void) | undefined;
  const App = () => {
    const [data, setData] = useState(start);
    current = data;
    change = setData;
    return <Page data={data} onDataChange={setData} {...callbacks} />;
  };
  const container = mount(<App />);
  return {
    container,
    data: () => current,
    setData: (data: unknown) => flushSync(() => change?.(data)),
  };
};

test("shows a failed check once edited and hands a press to the app", async () => {
  const onSignUp = vi.fn();
  const { container } = await open("SignUpPage", { onSignUp });
  const input = container.querySelector("input")!;
  const submit = container.querySelector("button")!;
  const error = () => container.querySelector(".culmen-field__error")?.textContent;
  expect([error(), submit.disabled, submit.textContent]).toEqual([undefined, false, "Sign up Ada"]);
  await userEvent.clear(input);
  await expect.poll(() => [error(), submit.disabled]).toEqual(["Enter a name", true]);
  await userEvent.type(input, "Mona");
  await userEvent.click(container.querySelectorAll<HTMLElement>("fieldset label")[1]!);
  await userEvent.click(submit);
  expect(onSignUp).toHaveBeenCalledExactlyOnceWith({ person: { name: "Mona" }, days: ["tue"] });
});

test("changes one field of one item in a list inside a list", async () => {
  const { container, data } = await open("OrderPage");
  await userEvent.click(container.querySelector<HTMLElement>(".culmen-checkbox")!);
  await userEvent.fill(container.querySelectorAll("input[inputmode]")[1]!, "3");
  expect(data()).toMatchObject({
    number: 7,
    items: [
      { name: "Soup", count: "1", extras: [{ name: "Bread", on: false }] },
      { name: "Stew", count: "3", extras: [] },
    ],
  });
});

test("keeps the field that a person is in while the data around it changes", async () => {
  const { container, data, setData } = await open("TripPage");
  const input = container.querySelector("input")!;
  await userEvent.fill(input, "4C");
  setData({ ...(data() as object), name: "Back" });
  expect(container.querySelector("[role=tab]")!.textContent).toBe("Back");
  expect(document.activeElement).toBe(input);
  expect(container.querySelector("input")!.value).toBe("4C");
});

const dialogs = () => document.querySelectorAll(".culmen-dialog").length;

const dialog = () => document.querySelector(".culmen-dialog")?.textContent;

test("opens the dialog of a page and closes it", async () => {
  const { container } = await open("MenuPage");
  await userEvent.click(container.querySelector(".culmen-button")!);
  await expect.poll(dialog).toContain("Stew");
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialog).toBeUndefined();
});

test("opens a dialog inside a dialog and closes them one by one", async () => {
  const { container } = await open("DialogsPage");
  await userEvent.click(container.querySelector(".culmen-button")!);
  await expect.poll(dialog).toContain("More");
  await userEvent.click(document.querySelector(".culmen-dialog .culmen-button")!);
  await expect.poll(dialogs).toBe(2);
  expect(document.body.textContent).toContain("The end");
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toBe(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toBe(0);
});

test("stops a press until the person answers, and keeps each event apart", async () => {
  const [onGo, onPress, onPress2] = [vi.fn(), vi.fn(), vi.fn()];
  const { container, data } = await open("ConsentPage", { onGo, onPress, onPress2 });
  const [pay, save, remove] = container.querySelectorAll<HTMLButtonElement>(".culmen-button");
  expect(pay!.disabled).toBe(true);
  await userEvent.click(container.querySelector<HTMLElement>(".culmen-checkbox")!);
  await userEvent.click(pay!);
  await userEvent.click(save!);
  await userEvent.click(remove!);
  expect([onGo, onPress, onPress2].map(({ mock }) => mock.calls.length)).toEqual([1, 1, 1]);
  expect(data()).toEqual({ accept: true });
});

test("starts without the data that the surface lacks, and adds it as a person types", async () => {
  const onOrder = vi.fn();
  const { container, data } = await open("AddressPage", { onOrder });
  const order = [...container.querySelectorAll<HTMLButtonElement>(".culmen-button")].at(-1)!;
  expect(order.disabled).toBe(true);
  await userEvent.fill(container.querySelectorAll("input")[0]!, "High Street");
  await userEvent.fill(container.querySelectorAll("input")[1]!, "Pune");
  await userEvent.click(order);
  expect(onOrder).toHaveBeenCalledExactlyOnceWith({ address: { street: "High Street" } });
  expect(data()).toMatchObject({ home: { town: { city: "Pune" } } });
});

test("queues what changes in the live parts of a page", async () => {
  const { container, setData } = await open("ParcelPage");
  const live = [...container.querySelectorAll("[aria-live]")];
  expect(live.map((part) => part.getAttribute("aria-live"))).toEqual(["off", "off"]);
  await new Promise((done) => setTimeout(done, 50));
  setData({ place: "In Pune", delay: "Two hours late" });
  await expect
    .poll(() => sharedAnnouncer().history().at(-1))
    .toEqual({ text: "Two hours late", priority: "next" });
});

test("loads only the specs that a surface needs", async () => {
  const specs = await loadA2uiSpecs(a2uiDeliveryFixture);
  expect(specs.map(({ name }) => name).toSorted()).toEqual(["NumberField", "Select", "Switch"]);
});
