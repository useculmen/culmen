import { afterEach, expect, test, vi } from "vitest";
import { mountWith } from "./story-support/mount.tsx";
import { Root as Tree } from "./tree/tree.tsx";
import { sameProps } from "./use-kept.ts";

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("a kept callback calls the newest function", () => {
  const [first, second] = [vi.fn(), vi.fn()];
  const shown = mountWith(
    first,
    (onValueChange) => (
      <Tree
        aria-label="Files"
        items={[{ value: "readme", label: "Readme" }]}
        onValueChange={onValueChange}
      />
    ),
    document.body,
  );
  dispose = shown.dispose;
  shown.set(second);
  document.querySelector<HTMLElement>(".culmen-tree__label")!.click();
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledOnce();
});

test("props are the same when their data is equal and their children are the same element", () => {
  const child = <p>Text</p>;
  expect(sameProps({ items: [{ id: 1 }] }, { items: [{ id: 1 }] })).toBe(true);
  expect(sameProps({ children: child }, { children: child })).toBe(true);
  expect(sameProps({ children: child }, { children: <p>Text</p> })).toBe(false);
});
