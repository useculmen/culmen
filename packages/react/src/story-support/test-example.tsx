import "@culmen/tokens/theme.css";
import type { ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, test, vi } from "vitest";
import { axeViolations } from "./axe-violations.ts";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
  document.body.className = "";
  vi.restoreAllMocks();
});

export default (path: string, { Example }: { Example: ComponentType }) => {
  test(`${path} renders without a warning and passes axe`, async () => {
    const logs = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    document.body.className = "culmen";
    const host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
    root.render(<Example />);
    await expect.poll(() => host.childElementCount).toBeGreaterThan(0);
    expect(await axeViolations()).toEqual([]);
    expect(logs.flatMap((log) => log.mock.calls.map(([message]) => String(message)))).toEqual([]);
  }, 30_000);
};
