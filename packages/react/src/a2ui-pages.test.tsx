import { sharedAnnouncer } from "@culmen/core";
import { useState, type ComponentType } from "react";
import { pages } from "virtual:a2ui-pages";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "./story-support/mount.tsx";

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

const open = async (name: string, callbacks: Record<string, unknown> = {}) => {
  const module = await pages.find((page) => page.name === name)!.load();
  const View = module[name] as ComponentType<Record<string, unknown>>;
  const start = Object.entries(module).find(([key]) => key.endsWith("Data"))?.[1];
  const container = document.body.appendChild(document.createElement("div"));
  const onDataChange = vi.fn();
  const App = () => {
    const [data, setData] = useState(start);
    onDataChange.mockImplementation(setData);
    return <View data={data} onDataChange={onDataChange} {...callbacks} />;
  };
  dispose = mount(<App />, container);
  return { container, onDataChange, setData: (data: unknown) => onDataChange(data) };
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

test("changes one item of a list", async () => {
  const { container, onDataChange } = await open("Surface1ButtonPage");
  await userEvent.fill(container.querySelectorAll("input")[2]!, "5");
  expect(onDataChange.mock.lastCall![0]).toMatchObject({
    class: { props: [{ name: "*/" }, { name: "", "it's": "5" }] },
  });
});

const dialog = () => document.querySelector(".culmen-dialog")?.textContent;

test("opens the dialog of a page and closes it", async () => {
  const { container } = await open("MenuPage");
  await userEvent.click(container.querySelector(".culmen-button")!);
  await expect.poll(dialog).toContain("Stew");
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialog).toBeUndefined();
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
