import { expect, test } from "vitest";
import type { ScreenNode } from "../../live-view.ts";
import { isScreenText, screenControl, screenPlace, showScreen } from "./index.ts";

const page = (name: string, isAsking = false): ScreenNode[] => [
  {
    id: "form",
    role: "form",
    children: [
      { id: "field", role: "textbox", name: "Pieces" },
      { id: "note", role: "text", name },
    ],
  },
  ...(isAsking ? [{ id: "ask", role: "dialog" as const, name: "Send it?" }] : []),
];

test("keeps the parts of a tree that say the same", () => {
  const first = showScreen(undefined, page("One"));
  const same = showScreen(first, page("One"));
  expect(same.tree).toBe(first.tree);
  const next = showScreen(same, page("Two"));
  expect(next.tree[0]!.children![0]).toBe(first.tree[0]!.children![0]);
  expect(next.tree[0]!.children![1]).not.toBe(first.tree[0]!.children![1]);
  expect(next.behind).toBe(first.behind);
});

test("says what a dialog covers, and keeps the answer while it stays the same", () => {
  const plain = showScreen(undefined, page("One"));
  expect([...plain.behind]).toEqual([]);
  const asking = showScreen(plain, page("One", true));
  expect([...asking.behind]).toEqual(["form"]);
  expect(showScreen(asking, page("Two", true)).behind).toBe(asking.behind);
  expect([...showScreen(asking, page("Two")).behind]).toEqual([]);
});

test("sorts nodes by how a person uses them", () => {
  const kinds = (["link", "combobox", "radio", "row"] as const).map((role) =>
    screenControl({ id: role, role }),
  );
  expect(kinds).toEqual(["press", "field", "check", "plain"]);
  expect(isScreenText({ id: "a", role: "cell", name: "400" })).toBe(true);
  expect(isScreenText({ id: "a", role: "cell", children: page("One") })).toBe(false);
  expect(screenPlace(undefined)).toBeUndefined();
});
