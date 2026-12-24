import "@culmen/css/undo-deadline.css";
import { describeUndoDeadline } from "@culmen/conformance/undo-deadline";
import { sharedAnnouncer, type UndoState } from "@culmen/core";
import { expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { UndoDeadline } from "./undo-deadline.tsx";

describeUndoDeadline(({ class: className, ...props }, container) =>
  mount(<UndoDeadline {...props} className={className} />, container),
);

test("follows a new deadline and status, and says only the result", async () => {
  const now = Date.now();
  const { dispose, set } = mountWith<UndoState>(
    { until: now + 5000 },
    (undo) => <UndoDeadline {...undo} now={() => now} />,
    document.body,
  );
  const say = vi.spyOn(sharedAnnouncer(), "say");
  const root = document.querySelector<HTMLElement>(".culmen-undo-deadline")!;
  expect(root.dataset.time).toBe("soon");
  set({ until: now + 120_000 });
  expect(root.textContent).toContain("2 minutes left");
  set({ status: "failed", detail: "The money has left.", until: now - 1 });
  await expect
    .poll(() => say.mock.calls.map(([text]) => text).filter(Boolean))
    .toEqual([expect.stringMatching(/^ Not undone · Too late .* · The money has left\. $/)]);
  dispose();
});

test("keeps the focus on More time when the action is undone elsewhere", () => {
  const { dispose, set } = mountWith<UndoState>(
    { until: Date.now() + 120_000 },
    (undo) => <UndoDeadline {...undo} onExtend={vi.fn()} />,
    document.body,
  );
  const extend = document.querySelector<HTMLElement>(".culmen-undo-deadline__extend")!;
  extend.focus();
  set({ status: "done" });
  expect(document.activeElement).toBe(extend);
  extend.blur();
  expect(extend.checkVisibility()).toBe(false);
  dispose();
});
