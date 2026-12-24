import "@culmen/css/sources.css";
import { describeSources } from "@culmen/conformance/sources";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { Sources } from "./sources.tsx";

describeSources(({ class: className, ...props }, container) =>
  mount(<Sources {...props} className={className} />, container),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("starts closed with defaultOpen and reports onOpenChange to the details element", async () => {
  const onOpenChange = vi.fn();
  dispose = mount(
    <Sources
      sources={[{ title: "Details", url: "https://example.com/a" }]}
      defaultOpen={false}
      onOpenChange={onOpenChange}
    />,
    document.body,
  );
  expect(document.querySelector("details")!.open).toBe(false);
  await userEvent.click(document.querySelector("summary")!);
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
});
