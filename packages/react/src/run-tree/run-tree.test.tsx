import "@culmen/css/run-tree.css";
import { describeRunTree, runFixture } from "@culmen/conformance/run-tree";
import type { RunRow } from "@culmen/core";
import { flushSync } from "react-dom";
import { afterEach, describe, expect, test, vi } from "vitest";
import { mount as mountView, mountWith } from "../story-support/mount.tsx";
import { RunTree } from "./run-tree.tsx";
import type { RunTreeProps } from "./types.ts";

describeRunTree(({ class: className, ...props }, container) =>
  mountView(
    <RunTree
      items={runFixture}
      defaultExpanded={["release"]}
      defaultValue="release"
      {...props}
      className={className}
    />,
    container,
  ),
);

const item = (title: string) =>
  [...document.querySelectorAll<HTMLElement>("[role=treeitem]")].find(
    (entry) => entry.querySelector(".culmen-run-tree__title")!.textContent === title,
  );

let dispose = () => {};

const press = (title: string) =>
  flushSync(() => item(title)!.querySelector<HTMLElement>(".culmen-tree__indicator")!.click());

const mount = (props: Partial<RunTreeProps> = {}, given: readonly RunRow[] = runFixture) => {
  const changing = mountWith(given, (items) => <RunTree items={items} {...props} />, document.body);
  dispose = changing.dispose;
  return { show: changing.set };
};

describe("RunTree while runs change", () => {
  afterEach(() => {
    dispose();
    document.body.replaceChildren();
  });

  const lead = "Prepare release 2.4";
  const branch = "Fix the flaky upload test";
  const leaf = "Patch the retry loop";

  test("starts with every branch open, also one that starts runs later", () => {
    const { show } = mount();
    expect(item(leaf)).toBeDefined();
    show([
      runFixture[0]!,
      { ...runFixture[1]!, children: [{ id: "new", title: "Read the changelog", status: "idle" }] },
    ]);
    expect(item("Read the changelog")).toBeDefined();
  });

  test("keeps a branch closed and focus in place while the runs in it change", () => {
    const { show } = mount();
    press(branch);
    expect(item(leaf)).toBeUndefined();
    const focused = item(branch)!;
    focused.focus();
    const release = runFixture[0]!;
    show([
      {
        ...release,
        waiting: 4,
        children: [{ ...release.children![0]!, status: "waiting", waiting: 3 }],
      },
    ]);
    expect(item(branch)).toBe(focused);
    expect(document.activeElement).toBe(focused);
    expect(focused.getAttribute("aria-expanded")).toBe("false");
    expect(focused.textContent).toContain("3 to answer");
  });

  test("follows controlled state and changes nothing on its own", () => {
    const onExpandedChange = vi.fn();
    const onValueChange = vi.fn();
    mount({
      value: "deps",
      expanded: ["release"],
      onExpandedChange,
      onValueChange,
    });
    press(lead);
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(
      [],
      expect.objectContaining({ reason: "trigger-press" }),
    );
    expect(item(lead)!.getAttribute("aria-expanded")).toBe("true");
    flushSync(() => item(lead)!.click());
    expect(onValueChange.mock.calls[0]![0]).toBe("release");
    expect(item("Update dependencies")!.getAttribute("aria-selected")).toBe("true");
  });
});
