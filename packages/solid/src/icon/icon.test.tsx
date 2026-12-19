import "@culmen/css/icon.css";
import { describeIcon, iconSprite } from "@culmen/conformance/icon";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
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

test("warns once in development when no IconProvider gives a sprite", () => {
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
