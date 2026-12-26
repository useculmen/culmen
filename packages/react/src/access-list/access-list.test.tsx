import "@culmen/css/access-list.css";
import { accessFixture, accessRoles, describeAccessList } from "@culmen/conformance/access-list";
import type { AccessEntry } from "@culmen/core/engines/access";
import { createOperator } from "@culmen/core/engines/bridge";
import { useState } from "react";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { AccessList } from "./access-list.tsx";
import type { AccessListProps } from "./types.ts";

describeAccessList(({ class: className, ...props }, container) =>
  mount(
    <AccessList
      label="People on Atlas"
      entries={accessFixture}
      roles={accessRoles}
      ownerRole="owner"
      onInvite={() => {}}
      onRoleChange={() => {}}
      onRemove={() => {}}
      onResend={() => {}}
      {...props}
      className={className}
    />,
    container,
  ),
);

let dispose = () => {};

afterEach(() => dispose());

const named = (name: string) => document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;

const chip = () => document.querySelector(".culmen-combobox__chip-label")?.textContent;

const people = ["Bo", "Cy", "Di"].map((name): AccessEntry => ({
  id: name,
  kind: "person",
  name,
  role: "editor",
}));

function Kept({
  start,
  wait = false,
  ...props
}: Pick<AccessListProps, "onRoleChange"> & { start: readonly AccessEntry[]; wait?: boolean }) {
  const [entries, setEntries] = useState(start);
  const drop = (id: string) => setEntries((all) => all.filter((entry) => entry.id !== id));
  return (
    <AccessList
      label="People"
      entries={entries}
      roles={accessRoles}
      onRemove={(id) => (wait ? Promise.resolve().then(() => drop(id)) : drop(id))}
      {...props}
    />
  );
}

test("moves focus to the next row when a removal is done, and to the list after the last", async () => {
  dispose = mount(<Kept start={people.slice(0, 2)} wait onRoleChange={() => {}} />, document.body);
  named("Remove Bo").focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement).toBe(named("Role of Cy"));
  named("Remove Cy").focus();
  await userEvent.keyboard("{Enter}");
  await expect
    .poll(() => document.activeElement)
    .toBe(document.querySelector(".culmen-load-state"));
});

test("removes one entry for a held key and for a double click", async () => {
  dispose = mount(<Kept start={people} />, document.body);
  named("Remove Bo").focus();
  await userEvent.keyboard("{Enter>4/}");
  expect(document.querySelectorAll("li")).toHaveLength(2);
  await userEvent.dblClick(named("Remove Cy"));
  expect(document.querySelectorAll("li")).toHaveLength(1);
});

test("lets an agent read the list and fill in an invitation that only a person sends", async () => {
  const operator = createOperator();
  dispose = mount(
    <AccessList
      label="People"
      entries={accessFixture}
      roles={accessRoles}
      ownerRole="owner"
      onInvite={() => {}}
      onRemove={() => {}}
      operator={operator}
    />,
    document.body,
  );
  const agent = operator.agent({ id: "planner" });
  const run = (name: string, input = {}) =>
    agent
      .tools()
      .find((tool) => tool.name === name)!
      .run(input);
  expect(agent.snapshot().filter(({ offPage }) => !offPage)).toEqual([]);
  expect(await run("readAccess")).toMatchObject({
    result: { entries: [{ name: "Ada Okafor", role: "owner" }, {}, { status: "pending" }] },
  });
  expect(await run("draftInvite", { emails: ["mia@acme.io"], role: "owner" })).toMatchObject({
    ok: false,
  });
  expect(await run("draftInvite", { emails: ["mia@acme.io"], role: "editor" })).toMatchObject({
    ok: true,
    result: { emails: ["mia@acme.io"], role: "editor", problems: [] },
  });
  await expect.poll(chip).toBe("mia@acme.io");
  await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
  await expect.poll(chip).toBeUndefined();
  operator.destroy();
});
