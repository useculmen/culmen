import "@culmen/css/period-picker.css";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { PeriodPicker } from "./period-picker.tsx";

vi.mock(import("./period-panel.tsx"), async (load) => {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return load();
});

const trigger = () => document.querySelector<HTMLElement>(".culmen-date-picker__trigger")!;
const dialog = () => document.querySelector("[role=dialog]");

test("opens for a key pressed while its panel is still loading", async () => {
  onTestFinished(
    render(() => <PeriodPicker label="Month" defaultValue="2026-08" />, document.body),
  );
  flush();
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  expect(trigger().ariaExpanded).toBe("true");
  expect(dialog()).toBe(null);
  await expect.poll(dialog, { timeout: 5000 }).not.toBe(null);
  await expect.poll(() => document.activeElement?.ariaLabel).toBe("August 2026");
});
