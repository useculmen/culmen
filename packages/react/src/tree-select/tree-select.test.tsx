import "@culmen/css/tree-select.css";
import { describeTreeSelect, treeSelectItems } from "@culmen/conformance/tree-select";
import { expect, onTestFinished, test } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { TreeSelect } from "./tree-select.tsx";

describeTreeSelect(({ class: className, ...props }, container) =>
  mount(
    <TreeSelect<boolean> items={treeSelectItems} {...props} className={className} />,
    container,
  ),
);

const popup = () => document.querySelector('[role="dialog"][data-open]');

test.each(["readOnly", "disabled"] as const)(
  "closes the open tree when it becomes %s",
  async (name) => {
    const host = document.body.appendChild(document.createElement("div"));
    const { dispose, set } = mountWith(
      false,
      (isLocked) => (
        <TreeSelect label="Team" items={treeSelectItems} defaultOpen {...{ [name]: isLocked }} />
      ),
      host,
    );
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    await expect.poll(popup).not.toBeNull();
    set(true);
    await expect.poll(popup).toBeNull();
    set(false);
    await expect
      .poll(() => host.querySelector('[role="combobox"]')!.getAttribute("aria-expanded"))
      .toBe("false");
    expect(popup()).toBeNull();
  },
);
