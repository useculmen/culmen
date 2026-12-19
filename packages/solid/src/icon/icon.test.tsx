import "@culmen/css/icon.css";
import { describeIcon, iconSprite } from "@culmen/conformance/icon";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { Icon, IconProvider } from "./icon.tsx";

describeIcon(({ label, ...props }, container) => {
  const dispose = render(
    () => (
      <IconProvider sprite={iconSprite}>
        {label === undefined ? <Icon {...props} decorative /> : <Icon {...props} label={label} />}
      </IconProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

test("warns once in development when no IconProvider is present", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const container = document.createElement("div");
  const dispose = render(
    () => (
      <>
        <Icon name="close" decorative />
        <Icon name="check" decorative />
      </>
    ),
    container,
  );
  flush();
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn.mock.calls[0]![0]).toContain("IconProvider");
  dispose();
  warn.mockRestore();
});

test("does not warn under a provider with a reactive sprite URL", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const [url, setUrl] = createSignal("");
  const container = document.createElement("div");
  const dispose = render(
    () => (
      <IconProvider sprite={url()}>
        <Icon name="close" decorative />
      </IconProvider>
    ),
    container,
  );
  flush();
  setUrl(iconSprite);
  flush();
  expect(warn).not.toHaveBeenCalled();
  expect(container.querySelector("use")!.getAttribute("href")).toBe(`${iconSprite}#close`);
  dispose();
  warn.mockRestore();
});
