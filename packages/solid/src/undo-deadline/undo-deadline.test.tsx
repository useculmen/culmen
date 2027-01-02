import "@culmen/css/undo-deadline.css";
import { describeUndoDeadline } from "@culmen/conformance/undo-deadline";
import { sharedAnnouncer, type UndoState, type UndoStatus } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { UndoDeadline } from "./undo-deadline.tsx";

describeUndoDeadline((props, container) => {
  const dispose = render(() => <UndoDeadline {...props} />, container);
  flush();
  return dispose;
});

test("follows a new deadline and status, and says only the result", async () => {
  const now = Date.now();
  const [undo, setUndo] = createSignal<UndoState>({ until: now + 5000 });
  const dispose = render(() => <UndoDeadline {...undo()} now={() => now} />, document.body);
  flush();
  const say = vi.spyOn(sharedAnnouncer(), "say");
  const root = document.querySelector<HTMLElement>(".culmen-undo-deadline")!;
  expect(root.dataset.time).toBe("soon");
  setUndo({ until: now + 120_000 });
  flush();
  expect(root.textContent).toContain("2 minutes left");
  setUndo({ status: "failed", description: "The money has left.", until: now - 1 });
  flush();
  await expect
    .poll(() => say.mock.calls.map(([text]) => text).filter(Boolean))
    .toEqual([expect.stringMatching(/^ Not undone · Too late .* · The money has left\. $/)]);
  dispose();
});

test("keeps the focus on More time when the action is undone elsewhere", () => {
  const [undo, setUndo] = createSignal<UndoState>({ until: Date.now() + 120_000 });
  const dispose = render(() => <UndoDeadline {...undo()} onExtend={vi.fn()} />, document.body);
  flush();
  const extend = document.querySelector<HTMLElement>(".culmen-undo-deadline__extend")!;
  extend.focus();
  setUndo({ status: "done" });
  flush();
  expect(document.activeElement).toBe(extend);
  extend.blur();
  expect(extend.checkVisibility()).toBe(false);
  dispose();
});

test("says the result of a request without the focus, also when one item was too late", async () => {
  const now = Date.now();
  const late = { id: "a", until: now - 1000 };
  const both = (status: UndoStatus) => [
    late,
    { id: "b", status, until: now + 90_000 },
    { id: "c", status, until: now + 90_000 },
  ];
  const [items, setItems] = createSignal(both("idle"));
  const dispose = render(() => <UndoDeadline items={items()} now={() => now} />, document.body);
  flush();
  const say = vi.spyOn(sharedAnnouncer(), "say");
  const said = () => say.mock.calls.map(([text]) => text).filter(Boolean);
  setItems(both("running"));
  flush();
  await expect.poll(said).toEqual([expect.stringContaining("Undoing")]);
  setItems(both("done"));
  flush();
  await expect
    .poll(said)
    .toEqual([
      expect.stringContaining("Undoing"),
      expect.stringMatching(/2 of 3 undone · Too late/),
    ]);
  dispose();
});
