import "@culmen/css/sources.css";
import { describeSources } from "@culmen/conformance/sources";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Sources } from "./sources.tsx";

describeSources((props, container) => {
  const dispose = render(() => <Sources {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("wires defaultOpen and onOpenChange to the details element", async () => {
  const onOpenChange = vi.fn();
  dispose = render(
    () => (
      <Sources
        sources={[{ title: "Details", url: "https://example.com/a" }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />
    ),
    document.body,
  );
  flush();
  expect(document.querySelector("details")!.open).toBe(true);
  await userEvent.click(document.querySelector("summary")!);
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
