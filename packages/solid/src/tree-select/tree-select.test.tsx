import "@culmen/css/tree-select.css";
import { describeTreeSelect, treeSelectItems } from "@culmen/conformance/tree-select";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { TreeSelect, type TreeSelectProps } from "./tree-select.tsx";

describeTreeSelect((props, container) => {
  const dispose = render(
    () => <TreeSelect<boolean> items={treeSelectItems} {...props} />,
    container,
  );
  flush();
  return dispose;
});

const popup = () => document.querySelector('[role="dialog"][data-open]');

test.each(["readOnly", "disabled"] as const)(
  "closes the open tree when it becomes %s",
  async (name) => {
    const host = document.body.appendChild(document.createElement("div"));
    const [isLocked, setLocked] = createSignal(false);
    const dispose = render(
      () => (
        <TreeSelect label="Team" items={treeSelectItems} defaultOpen {...{ [name]: isLocked() }} />
      ),
      host,
    );
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    flush();
    await expect.poll(popup).not.toBeNull();
    setLocked(true);
    await expect.poll(popup).toBeNull();
    setLocked(false);
    await expect
      .poll(() => host.querySelector('[role="combobox"]')!.getAttribute("aria-expanded"))
      .toBe("false");
    expect(popup()).toBeNull();
  },
);

test("stays open after a choice when its props come from one reactive object", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const [given, setGiven] = createSignal<string[]>(["design"]);
  const isChecked = () => design.element().getAttribute("aria-checked");
  const design = page.getByRole("treeitem", { name: "Design" });
  const props = (): TreeSelectProps<true> => ({
    label: "Team",
    items: treeSelectItems,
    multiple: true,
    value: given(),
    onValueChange: setGiven,
  });
  const dispose = render(() => <TreeSelect<true> {...props()} />, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const trigger = host.querySelector<HTMLElement>('[role="combobox"]')!;
  await userEvent.click(trigger);
  await userEvent.click(design);
  await expect.poll(isChecked).toBe("false");
  flush();
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  await userEvent.click(design);
  await expect.poll(isChecked).toBe("true");
});
