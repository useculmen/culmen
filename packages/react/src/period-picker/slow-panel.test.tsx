import "@culmen/css/period-picker.css";
import "@culmen/tokens/theme.css";
import { StrictMode } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { PeriodPicker } from "./period-picker.tsx";

const load = vi.hoisted(() => ({ isDown: true, last: Promise.resolve() as Promise<unknown> }));

vi.mock(import("./load-panel.ts"), async (original) => {
  const { loadPanel } = await original();
  return {
    loadPanel: () => {
      const loading = new Promise((resolve) => setTimeout(resolve, 600)).then(() => {
        if (load.isDown) throw new Error("offline");
        return loadPanel();
      });
      load.last = loading;
      return loading;
    },
  };
});

beforeEach(() => {
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = mount(
    <StrictMode>
      <PeriodPicker label="Month" defaultValue="2026-08" />
    </StrictMode>,
    host,
  );
  return () => {
    dispose();
    host.remove();
  };
});

const trigger = () => document.querySelector<HTMLElement>(".culmen-date-picker__trigger")!;
const dialog = () => document.querySelector("[role=dialog]");

test("closes again when its panel does not load, and loads at the next press", async () => {
  await userEvent.click(trigger());
  expect(trigger().ariaExpanded).toBe("true");
  await expect.poll(() => trigger().ariaExpanded, { timeout: 5000 }).toBe("false");
  load.isDown = false;
  await userEvent.click(trigger());
  await expect.poll(dialog, { timeout: 5000 }).not.toBe(null);
});

test("opens for a key pressed while its panel is still loading", async () => {
  load.isDown = false;
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  expect(trigger().ariaExpanded).toBe("true");
  expect(dialog()).toBe(null);
  await expect.poll(dialog, { timeout: 5000 }).not.toBe(null);
  await expect.poll(() => document.activeElement?.ariaLabel).toBe("August 2026");
});

test("moves focus into a panel that is pressed the moment it has loaded", async () => {
  load.isDown = false;
  await userEvent.hover(trigger());
  await load.last;
  trigger().click();
  await expect.poll(() => document.activeElement?.ariaLabel).toBe("August 2026");
});
