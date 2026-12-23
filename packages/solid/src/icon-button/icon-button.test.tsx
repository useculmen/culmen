import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import { describeIconButton } from "@culmen/conformance/icon-button";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { IconButton } from "./icon-button.tsx";

describeIconButton((props, container) => {
  const dispose = render(() => <IconButton {...props} />, container);
  flush();
  return dispose;
});

test("its tooltip loads without a warning", async () => {
  const warn = vi.spyOn(console, "warn");
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <IconButton icon="close" aria-label="Close" />, host);
  flush();
  await userEvent.keyboard("{Tab}");
  await expect.poll(() => document.querySelector(".culmen-tooltip")?.textContent).toBe("Close");
  expect(warn.mock.calls).toEqual([]);
  warn.mockRestore();
  dispose();
  host.remove();
});
