import "@culmen/tokens/theme.css";
import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { axeViolations } from "./axe-violations.ts";

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
  document.body.className = "";
  vi.restoreAllMocks();
});

export default (path: string, { Example }: { Example: () => JSX.Element }) => {
  test(`${path} renders without a warning and passes axe`, async () => {
    const logs = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    document.body.className = "culmen";
    dispose = render(() => <Example />, document.body);
    flush();
    expect(document.body.childElementCount).toBeGreaterThan(0);
    expect(await axeViolations()).toEqual([]);
    expect(logs.flatMap((log) => log.mock.calls.map(([message]) => String(message)))).toEqual([]);
  }, 30_000);
};
