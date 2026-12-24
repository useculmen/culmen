import "@culmen/css/permission-rules.css";
import { describePermissionRules, permissionFixture } from "@culmen/conformance/permission-rules";
import type { PermissionRule } from "@culmen/core";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { PermissionRules } from "./permission-rules.tsx";
import type { PermissionRulesProps } from "./types.ts";

describePermissionRules(({ class: className, ...props }, container) =>
  mount(
    <PermissionRules
      items={permissionFixture}
      onDecisionChange={() => {}}
      onRemove={() => {}}
      {...props}
      className={className}
    />,
    container,
  ),
);

let dispose = () => {};

afterEach(() => dispose());

const selects = () => [...document.querySelectorAll("select")];

const remove = () =>
  document.querySelector<HTMLElement>(".culmen-permission-rules__remove")!.focus();

function Kept({
  start,
  ...props
}: Omit<PermissionRulesProps, "items"> & { start: PermissionRule[] }) {
  const [items, setItems] = useState(start);
  return (
    <PermissionRules
      items={items}
      onDecisionChange={(id, decision) =>
        setItems((all) => all.map((item) => (item.id === id ? { ...item, decision } : item)))
      }
      onRemove={(id) => setItems((all) => all.filter((item) => item.id !== id))}
      {...props}
    />
  );
}

test("follows rules that change in place, down to the last one", async () => {
  dispose = mount(
    <Kept
      start={[
        { id: "a", title: "Send email", decision: "ask" },
        { id: "b", title: "Read files", decision: "allow" },
      ]}
    />,
    document.body,
  );
  const [first] = selects();
  await userEvent.selectOptions(first!, "Never");
  await expect.poll(() => first!.value).toBe("deny");
  expect(selects()[0]).toBe(first);
  remove();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => selects().map(({ value }) => value)).toEqual(["allow"]);
  await expect.poll(() => document.activeElement).toBe(selects()[0]);
  remove();
  await userEvent.keyboard("{Enter}");
  await expect
    .poll(() => document.activeElement)
    .toBe(document.querySelector(".culmen-permission-rules__title"));
});

test("keeps the decision the app does not change", async () => {
  const onDecisionChange = vi.fn();
  dispose = mount(
    <Kept
      start={[{ id: "a", title: "Send email", decision: "ask" }]}
      onDecisionChange={onDecisionChange}
    />,
    document.body,
  );
  await userEvent.selectOptions(selects()[0]!, "Never");
  expect(onDecisionChange).toHaveBeenCalledOnce();
  expect(onDecisionChange.mock.lastCall!.slice(0, 2)).toEqual(["a", "deny"]);
  expect(selects()[0]!.value).toBe("ask");
});

test("removes one rule for a held key and for a double click", async () => {
  dispose = mount(
    <Kept start={["a", "b", "c"].map((id) => ({ id, title: id, decision: "ask" }))} />,
    document.body,
  );
  remove();
  await userEvent.keyboard("{Enter>4/}");
  expect(document.querySelectorAll(".culmen-permission-rules__item")).toHaveLength(2);
  await userEvent.dblClick(document.querySelector(".culmen-permission-rules__remove")!);
  expect(document.querySelectorAll(".culmen-permission-rules__item")).toHaveLength(1);
});

test("leaves every other rule as it is when one changes", () => {
  const start = ["a", "b", "c"].map((id): PermissionRule => ({ id, title: id, decision: "ask" }));
  const shown = mountWith(
    start,
    (items) => <PermissionRules items={items} onDecisionChange={() => {}} />,
    document.body,
  );
  dispose = shown.dispose;
  const changes = new MutationObserver(() => {});
  changes.observe(document.querySelector(".culmen-permission-rules__list")!, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  shown.set(start.map((item) => (item.id === "b" ? { ...item, decision: "deny" } : { ...item })));
  const rows = changes.takeRecords().map(({ target }) => {
    const element = target instanceof Element ? target : target.parentElement;
    return element?.closest("li")?.querySelector("select")?.ariaLabel;
  });
  expect(new Set(rows)).toEqual(new Set(["b"]));
});
