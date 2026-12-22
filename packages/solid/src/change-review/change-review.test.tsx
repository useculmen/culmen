import "@culmen/css/change-review.css";
import { changeReviewFixture, describeChangeReview } from "@culmen/conformance/change-review";
import type { ChangeDetails } from "@culmen/core";
import {
  createStagedChanges,
  type StagedChange,
  type StagedChangesOptions,
} from "@culmen/core/engines/operate";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ChangeReview, type ChangeReviewProps } from "./change-review.tsx";

describeChangeReview((props, container) => {
  const dispose = render(
    () => (
      <ChangeReview changes={changeReviewFixture} onKeep={() => {}} onUndo={() => {}} {...props} />
    ),
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => dispose());

const mount = (props: Partial<ChangeReviewProps>) => {
  const onKeep = vi.fn();
  const onUndo = vi.fn();
  dispose = render(
    () => <ChangeReview changes={changeReviewFixture} onKeep={onKeep} onUndo={onUndo} {...props} />,
    document.body,
  );
  flush();
  return { onKeep, onUndo };
};

const undo = (name: string) => page.getByRole("button", { name: `Undo: ${name}` });

const by = { kind: "agent", id: "planner", name: "Planner" } as const;

test("a person undoes one change with the keyboard, then keeps the rest", async () => {
  const saved: Record<string, unknown> = { Name: "Atlas", Seats: 60, Active: true };
  const staged = createStagedChanges({
    write: async (writes) => {
      for (const { target, value } of writes) saved[target] = value;
      return writes.map(() => ({ status: "saved" }));
    },
  });
  const change = (target: string, before: unknown) =>
    ({ target, key: "value", label: target, before, after: saved[target], by }) as const;
  staged.record([change("Name", "Apollo"), change("Seats", 20), change("Active", false)]);
  const [changes, setChanges] = createSignal<readonly StagedChange[]>(staged.changes());
  const stop = staged.subscribe(() => setChanges(staged.changes()));
  const details: ChangeDetails[] = [];
  dispose = render(
    () => (
      <ChangeReview
        changes={changes()}
        onKeep={(ids, given) => {
          details.push(given);
          void staged.keep(ids);
        }}
        onUndo={(ids, given) => {
          details.push(given);
          void staged.undo(ids);
        }}
      />
    ),
    document.body,
  );
  flush();
  undo("Seats").element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(undo("Active")).toHaveFocus();
  expect(saved).toEqual({ Name: "Atlas", Seats: 20, Active: true });
  await userEvent.click(page.getByRole("button", { name: "Keep all" }));
  await expect.element(page.getByText("Nothing left to review")).toBeVisible();
  await expect.element(page.getByRole("region")).toHaveFocus();
  expect(details.map(({ reason, source }) => [reason, source])).toEqual([
    ["press", "keyboard"],
    ["press", "mouse"],
  ]);
  stop();
});

test("leaves out what the person changed and what a newer value replaced", () => {
  const [first, second] = changeReviewFixture as [StagedChange, StagedChange];
  mount({
    changes: [
      first,
      { ...second, by: { kind: "person", id: "me" } },
      { ...second, id: "9", covered: true },
    ],
  });
  expect([...document.querySelectorAll("li")].map((item) => item.textContent)).toEqual([
    expect.stringContaining("Project name"),
    expect.stringContaining("A newer value replaced this one"),
  ]);
  expect(document.querySelectorAll("li button")).toHaveLength(2);
});

test("a change that is being saved cannot be decided twice", async () => {
  const [first] = changeReviewFixture as [StagedChange];
  const { onKeep } = mount({ changes: [{ ...first, saving: true }] });
  await userEvent.click(page.getByRole("button", { name: "Keep: Project name" }), { force: true });
  expect(onKeep).not.toHaveBeenCalled();
});

test("shows values the way the app formats them", () => {
  mount({ format: (value, { label }) => (label === "Seats" ? `${String(value)} seats` : "…") });
  const seats = document.querySelectorAll("li")[1]!;
  expect(seats.querySelector("del")!.textContent).toBe("20 seats");
  expect(seats.textContent).toContain("The value is now 40 seats");
});

const change = (label: string) =>
  ({ target: label, key: "value", label, before: 1, after: 2, by }) as const;

const live = (write: StagedChangesOptions["write"], ...labels: string[]) => {
  const staged = createStagedChanges({ write });
  staged.record(labels.map(change));
  const [changes, setChanges] = createSignal(staged.changes());
  const stop = staged.subscribe(() => setChanges(staged.changes()));
  const unmount = render(
    () => (
      <ChangeReview
        changes={changes()}
        onKeep={(ids) => void staged.keep(ids)}
        onUndo={(ids) => void staged.undo(ids)}
      />
    ),
    document.body,
  );
  dispose = () => {
    stop();
    unmount();
  };
  flush();
  return staged;
};

test("announces why a change could not be saved, and does not move focus later", async () => {
  const staged = live(
    async (writes) => writes.map(() => ({ status: "rejected", message: "No permission." })),
    "Name",
  );
  const problems = document.querySelector<HTMLElement>(
    '.culmen-change-review__problems[role="status"]',
  )!;
  expect(problems.textContent).toBe("");
  await userEvent.click(undo("Name"));
  await expect.element(problems).toHaveTextContent("Name: No permission.");
  await expect.element(undo("Name")).toHaveAccessibleDescription("No permission.");
  (document.activeElement as HTMLElement).blur();
  staged.record([change("Seats")]);
  await expect.element(undo("Seats")).toBeVisible();
  expect(document.activeElement).toBe(document.body);
});

test("moves to the next open change when two saves overlap", async () => {
  live(
    async (writes) => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return writes.map(() => ({ status: "saved" }));
    },
    "A",
    "B",
    "C",
    "D",
  );
  undo("A").element().focus();
  await userEvent.keyboard("{Enter}");
  undo("B").element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(undo("C")).toHaveFocus();
});

test("moves to the change that could not be undone with the others", async () => {
  live(
    async (writes) =>
      writes.map(({ target }) =>
        target === "B" ? { status: "rejected", message: "No permission" } : { status: "saved" },
      ),
    "A",
    "B",
    "C",
  );
  page.getByRole("button", { name: "Undo all" }).element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(undo("B")).toHaveFocus();
});
