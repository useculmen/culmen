import "@culmen/css/color-picker.css";
import { describeColorPicker } from "@culmen/conformance/color-picker";
import { Activity, createRef, Profiler, StrictMode } from "react";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { server, userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ColorPicker } from "./color-picker.tsx";
import type { ColorPickerProps } from "./types.ts";

describeColorPicker(({ class: className, ...props }, container) =>
  mount(<ColorPicker {...props} className={className} />, container),
);

let host: HTMLElement;

beforeEach(() => {
  host = document.body.appendChild(document.createElement("form"));
  return () => host.remove();
});

const draws = vi.fn();

const show = (first: Partial<ColorPickerProps>) => {
  const { dispose, set } = mountWith(
    first,
    (props) => (
      <StrictMode>
        <Profiler id="picker" onRender={draws}>
          <ColorPicker label="Color" {...props} />
        </Profiler>
      </StrictMode>
    ),
    host,
  );
  onTestFinished(dispose);
  return set;
};

const input = () => host.querySelector("input")!;
const trigger = () => host.querySelector("button")!;
const swatch = () =>
  host
    .querySelector<HTMLElement>(".culmen-color-picker")!
    .style.getPropertyValue("--culmen-color-picker-value");
const area = () => document.querySelector<HTMLElement>(".culmen-color-picker__area");

const open = async () => {
  await userEvent.click(trigger());
  await expect.poll(() => area()?.checkVisibility()).toBe(true);
};

test("a drag over the area shows each color and draws little", async () => {
  const picked: string[] = [];
  const seen: string[] = [];
  show({ defaultValue: "#0ea5e9", onValueChange: (value) => picked.push(value) });
  await open();
  const watch = new MutationObserver(() => seen.push(swatch()));
  watch.observe(host.querySelector(".culmen-color-picker")!, { attributeFilter: ["style"] });
  onTestFinished(() => watch.disconnect());
  draws.mockClear();
  await userEvent.dragAndDrop(area()!, area()!, {
    sourcePosition: { x: 20, y: 20 },
    targetPosition: { x: 120, y: 60 },
    steps: 8,
  } as object);
  await expect.poll(swatch).toBe(picked.at(-1));
  expect(input().value).toBe(swatch());
  expect(seen.length).toBeGreaterThan(1);
  expect(draws.mock.calls.length).toBeLessThan(picked.length * 2);
  expect(trigger().ariaExpanded).toBe("true");
});

test("follows the app's color, and keeps the text a person is typing", async () => {
  const ref = createRef<HTMLInputElement>();
  const set = show({ value: "#111111", ref });
  set({ value: "#222222", ref });
  expect(input().value).toBe("#222222");
  await userEvent.fill(input(), "re");
  set({ value: "#222222", ref, invalid: true });
  expect(input().value).toBe("re");
  await userEvent.keyboard("{Escape}");
  expect(input().value).toBe("#222222");
  expect(ref.current).toBe(input());
});

test("draws once for a typed color and not at all for the same one", async () => {
  show({ defaultValue: "#ff0000" });
  await userEvent.click(input());
  draws.mockClear();
  await userEvent.fill(input(), "red");
  await userEvent.tab();
  expect(input().value).toBe("#ff0000");
  expect(draws).not.toHaveBeenCalled();
  await userEvent.fill(input(), "lime");
  await userEvent.tab();
  expect(swatch()).toBe("#00ff00");
  expect(draws).toHaveBeenCalledOnce();
});

test("reads what a script writes, and goes back to its default on a reset", async () => {
  show({ defaultValue: "#ff0000", name: "brand" });
  input().value = "blue";
  input().dispatchEvent(new Event("change", { bubbles: true }));
  expect(new FormData(host as HTMLFormElement).get("brand")).toBe("#0000ff");
  (host as HTMLFormElement).reset();
  await expect.poll(swatch).toBe("#ff0000");
  expect(input().value).toBe("#ff0000");
});

test("closes and stays closed for a field that turns read only", async () => {
  const set = show({ defaultValue: "#ff0000" });
  await open();
  set({ defaultValue: "#ff0000", readOnly: true });
  await expect.poll(area).toBe(null);
  expect(trigger().disabled).toBe(true);
});

test("shows its value again after an Activity hid typed text", async () => {
  const { dispose, set } = mountWith<"visible" | "hidden">(
    "visible",
    (mode) => (
      <Activity mode={mode}>
        <ColorPicker label="Color" />
      </Activity>
    ),
    host,
  );
  onTestFinished(dispose);
  await userEvent.type(input(), "red");
  set("hidden");
  await new Promise(requestAnimationFrame);
  set("visible");
  await expect.poll(() => input().value).toBe(swatch());
});

test("reports typed text without a React error when it is removed", async () => {
  const report = vi.spyOn(console, "error");
  onTestFinished(() => report.mockRestore());
  const onValueChange = vi.fn();
  const { dispose, set } = mountWith(
    true,
    (isShown) => isShown && <ColorPicker label="Color" onValueChange={onValueChange} />,
    host,
  );
  onTestFinished(dispose);
  await userEvent.type(input(), "red");
  set(false);
  if (server.browser === "chromium")
    expect(onValueChange.mock.calls.map(([next]) => next)).toEqual(["#ff0000"]);
  expect(report).not.toHaveBeenCalled();
});
