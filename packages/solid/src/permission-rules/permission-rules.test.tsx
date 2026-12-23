import "@culmen/css/permission-rules.css";
import { describePermissionRules, permissionFixture } from "@culmen/conformance/permission-rules";
import type { PermissionRule } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, createStore, flush } from "solid-js";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { PermissionRules } from "./permission-rules.tsx";

describePermissionRules((props, container) => {
  const dispose = render(
    () => (
      <PermissionRules
        items={permissionFixture}
        onDecisionChange={() => {}}
        onRemove={() => {}}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

const selects = () => [...document.querySelectorAll("select")];

const remove = () =>
  document.querySelector<HTMLElement>(".culmen-permission-rules__remove")!.focus();

test("follows rules that change in place, down to the last one", async () => {
  const [store, setStore] = createStore<{ items: PermissionRule[] }>({
    items: [
      { id: "a", title: "Send email", decision: "ask" },
      { id: "b", title: "Read files", decision: "allow" },
    ],
  });
  const dispose = render(
    () => (
      <PermissionRules
        items={store.items}
        onDecisionChange={(id, decision) =>
          setStore((draft) => {
            draft.items.find((item) => item.id === id)!.decision = decision;
          })
        }
        onRemove={(id) =>
          setStore((draft) => {
            draft.items = draft.items.filter((item) => item.id !== id);
          })
        }
      />
    ),
    document.body,
  );
  flush();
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
  dispose();
});

test("removes one rule for a held key and for a double click", async () => {
  const [items, setItems] = createSignal(
    ["a", "b", "c"].map((id): PermissionRule => ({ id, title: id, decision: "ask" })),
  );
  const dispose = render(
    () => (
      <PermissionRules
        items={items()}
        onRemove={(id) => {
          setItems((all) => all.filter((item) => item.id !== id));
        }}
      />
    ),
    document.body,
  );
  flush();
  remove();
  await userEvent.keyboard("{Enter>4/}");
  expect(document.querySelectorAll(".culmen-permission-rules__item")).toHaveLength(2);
  await userEvent.dblClick(document.querySelector(".culmen-permission-rules__remove")!);
  expect(document.querySelectorAll(".culmen-permission-rules__item")).toHaveLength(1);
  dispose();
});

test("leaves every other rule as it is when one changes", () => {
  const [items, setItems] = createSignal(
    ["a", "b", "c"].map((id): PermissionRule => ({ id, title: id, decision: "ask" })),
  );
  const dispose = render(
    () => <PermissionRules items={items()} onDecisionChange={() => {}} />,
    document.body,
  );
  flush();
  const changes = new MutationObserver(() => {});
  changes.observe(document.querySelector(".culmen-permission-rules__list")!, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  setItems((all) =>
    all.map((item) => (item.id === "b" ? { ...item, decision: "deny" } : { ...item })),
  );
  flush();
  const rows = changes.takeRecords().map(({ target }) => {
    const element = target instanceof Element ? target : target.parentElement;
    return element?.closest("li")?.querySelector("select")?.ariaLabel;
  });
  expect(new Set(rows)).toEqual(new Set(["b"]));
  dispose();
});
