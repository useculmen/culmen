import { toHexColor } from "@culmen/core/controls";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { ColorPicker } from "./color-picker.tsx";

vi.mock(import("./color-panel.tsx"), async (load) => {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return load();
});

test("opens for a key pressed while its panel is still loading", async () => {
  onTestFinished(render(() => <ColorPicker label="Color" />, document.body));
  flush();
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  expect(document.querySelector("button")!.ariaExpanded).toBe("true");
  expect(document.querySelector("[role=dialog]")).toBe(null);
  await expect
    .poll(() => document.querySelector("[role=dialog]"), { timeout: 5000 })
    .not.toBe(null);
  await expect
    .poll(() => document.querySelector("[role=dialog]")!.contains(document.activeElement))
    .toBe(true);
});

const black = () => document.querySelector<HTMLElement>(".culmen-color-picker__preset");

test("picks black from a preset while the field is empty, again after a clear", async () => {
  const picked: string[] = [];
  onTestFinished(
    render(
      () => (
        <ColorPicker
          label="Color"
          presets={["#000000", "#ffffff"]}
          onValueChange={(value) => picked.push(value)}
        />
      ),
      document.body,
    ),
  );
  flush();
  await userEvent.click(document.querySelector("button")!);
  await expect.poll(black, { timeout: 5000 }).not.toBe(null);
  await userEvent.click(black()!);
  expect(document.querySelector("input")!.value).toBe("#000000");
  await userEvent.keyboard("{Escape}");
  await userEvent.fill(document.querySelector("input")!, "");
  await userEvent.tab();
  await userEvent.click(document.querySelector("button")!);
  await expect.poll(() => black()?.checkVisibility()).toBe(true);
  await userEvent.click(black()!);
  expect(picked).toEqual(["#000000", "", "#000000"]);
});

test("reads see-through colors exactly", () => {
  expect(toHexColor("#0ea5e91a", { alpha: true })).toBe("#0ea5e91a");
  expect(toHexColor("#ffffff00", { alpha: true })).toBe("#ffffff00");
  expect(toHexColor("transparent")).toBe(undefined);
  expect(toHexColor("env(x)")).toBe(undefined);
  expect(toHexColor("color-mix(in srgb, var(--a), blue)")).toBe(undefined);
  expect(toHexColor("white")).toBe("#ffffff");
  expect(toHexColor("black")).toBe("#000000");
  expect(toHexColor("#ff000080")).toBe("#ff0000");
});
