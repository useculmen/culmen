import "@culmen/css/reorder-list.css";
import { describeReorderList, reorderListFixture } from "@culmen/conformance/reorder-list";
import type { ReactNode } from "react";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ReorderList } from "./reorder-list.tsx";
import type { ReorderListItem } from "./types.ts";

const drawField = ({ label }: ReorderListItem) => <input aria-label={`Note for ${label}`} />;

describeReorderList(({ class: className, hasFields, ...props }, container) =>
  mount(
    <ReorderList
      aria-label="Stops"
      defaultItems={reorderListFixture}
      {...props}
      className={className}
    >
      {hasFields ? drawField : undefined}
    </ReorderList>,
    container,
  ),
);

type Items = readonly ReorderListItem[];

const renderList = (view: (items: Items) => ReactNode) => {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith<Items>(reorderListFixture, view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const row = (id: string) => host.querySelector<HTMLElement>(`[data-item="${id}"]`)!;
  const handle = (id: string) => row(id).querySelector<HTMLElement>("button")!;
  const order = () =>
    [...host.querySelectorAll<HTMLElement>("[data-item]")]
      .map((entry) => entry.dataset["item"])
      .join(" ");
  return { row, handle, order, set };
};

const renderLateList = () => {
  const answers: (() => void)[] = [];
  const list = renderList((items) => (
    <ReorderList items={items} onItemsChange={(next) => answers.push(() => list.set(next))} />
  ));
  return { ...list, answers };
};

test("a move builds on the one before it when the app stores moves late", async () => {
  const { handle, order, answers } = renderLateList();
  handle("lisbon").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{ArrowDown}{/Alt}");
  handle("porto").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  expect(answers).toHaveLength(3);
  for (const answer of answers) answer();
  expect(order()).toBe("braga porto lisbon");
});

test("a move back to the stored order counts when the app stores moves late", async () => {
  const { handle, order, answers } = renderLateList();
  handle("lisbon").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{ArrowUp}{/Alt}");
  expect(answers).toHaveLength(2);
  for (const answer of answers) answer();
  expect(order()).toBe("lisbon porto braga");
});

test("focus stays in a row that moves", async () => {
  const { row, handle, order, set } = renderList((items) => (
    <ReorderList items={items} onItemsChange={(next) => set(next)}>
      {drawField}
    </ReorderList>
  ));
  for (const id of ["lisbon", "braga"]) {
    handle(id).focus();
    await userEvent.keyboard(`{Alt>}{${id === "braga" ? "ArrowUp" : "ArrowDown"}}{/Alt}`);
    await expect.poll(() => document.activeElement).toBe(handle(id));
  }
  expect(order()).toBe("porto braga lisbon");
  const field = row("lisbon").querySelector("input")!;
  field.focus();
  set(reorderListFixture.toReversed());
  expect(document.activeElement).toBe(field);
  expect(order()).toBe("braga porto lisbon");
});

test("storing the items before a move undoes it for good", async () => {
  const { handle, order, set } = renderList((items) => (
    <ReorderList items={items} onItemsChange={(next) => set(next)} />
  ));
  handle("braga").focus();
  await userEvent.keyboard("{Alt>}{ArrowUp}{ArrowUp}{/Alt}");
  await expect.poll(order).toBe("braga lisbon porto");
  set(reorderListFixture);
  expect(order()).toBe("lisbon porto braga");
  handle("porto").focus();
  await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
  await expect.poll(order).toBe("porto lisbon braga");
});
