import "@culmen/css/color-picker.css";
import "@culmen/tokens/theme.css";
import { StrictMode, type ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { ColorPicker } from "./color-picker.tsx";

const load = vi.hoisted(() => ({ isDown: true, count: 0 }));

vi.mock(import("./load-panel.ts"), async (original) => {
  const { loadPanel } = await original();
  return {
    loadPanel: async () => {
      load.count += 1;
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (load.isDown) throw new Error("offline");
      return loadPanel();
    },
  };
});

const show = (picker: ReactNode) => {
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = mount(<StrictMode>{picker}</StrictMode>, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
};

const trigger = () => document.querySelector("button")!;
const dialog = () => document.querySelector("[role=dialog]");
const black = () => document.querySelector<HTMLElement>(".culmen-color-picker__preset");

test("closes again when its panel does not load, and loads at the next press", async () => {
  onTestFinished(() => {
    load.isDown = false;
  });
  show(<ColorPicker label="Color" />);
  await userEvent.click(trigger());
  expect(trigger().ariaExpanded).toBe("true");
  await expect.poll(() => trigger().ariaExpanded, { timeout: 5000 }).toBe("false");
  expect(load.count).toBe(1);
  load.isDown = false;
  await userEvent.click(trigger());
  await expect.poll(dialog, { timeout: 5000 }).not.toBe(null);
  expect(load.count).toBe(2);
});

test("opens for a key pressed while its panel is still loading", async () => {
  show(<ColorPicker label="Color" />);
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  expect(trigger().ariaExpanded).toBe("true");
  expect(dialog()).toBe(null);
  await expect.poll(dialog, { timeout: 5000 }).not.toBe(null);
  await expect.poll(() => dialog()!.contains(document.activeElement)).toBe(true);
});

test("stays closed when a second press takes the first back while it loads", async () => {
  show(<ColorPicker label="Color" />);
  await userEvent.click(trigger());
  await userEvent.click(trigger());
  await new Promise((resolve) => setTimeout(resolve, 900));
  expect(dialog()).toBe(null);
  await userEvent.click(trigger());
  await expect.poll(dialog).not.toBe(null);
});

test("picks black from a preset while the field is empty, again after a clear", async () => {
  const picked: string[] = [];
  show(
    <ColorPicker
      label="Color"
      presets={["#000000", "#ffffff"]}
      onValueChange={(value) => picked.push(value)}
    />,
  );
  await userEvent.click(trigger());
  await expect.poll(black, { timeout: 5000 }).not.toBe(null);
  await userEvent.click(black()!);
  expect(document.querySelector("input")!.value).toBe("#000000");
  await userEvent.keyboard("{Escape}");
  await userEvent.fill(document.querySelector("input")!, "");
  await userEvent.tab();
  await userEvent.click(trigger());
  await expect.poll(() => black()?.checkVisibility()).toBe(true);
  await userEvent.click(black()!);
  expect(picked).toEqual(["#000000", "", "#000000"]);
});
