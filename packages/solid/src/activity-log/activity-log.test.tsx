import "@culmen/css/activity-log.css";
import { activityLogFixture, describeActivityLog } from "@culmen/conformance/activity-log";
import { render } from "@solidjs/web";
import { sharedAnnouncer, type ActivityEntry } from "@culmen/core";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { ActivityLog } from "./activity-log.tsx";

describeActivityLog((props, container) => {
  const dispose = render(() => <ActivityLog entries={activityLogFixture} {...props} />, container);
  flush();
  return dispose;
});

test("keeps the row and its focus while an entry is undone, and does not announce it again", () => {
  const entry: ActivityEntry = { id: "refund", title: "Refunded $42.00", undo: {} };
  const onUndo = vi.fn();
  const [entries, set] = createSignal<readonly ActivityEntry[]>([entry]);
  const dispose = render(() => <ActivityLog entries={entries()} onUndo={onUndo} />, document.body);
  flush();
  const button = document.querySelector<HTMLButtonElement>(".culmen-undo-deadline__undo")!;
  button.focus();
  button.click();
  expect(onUndo.mock.calls[0]![0]).toEqual(entry);
  const announcer = vi.spyOn(sharedAnnouncer(), "say");
  set([{ ...entry, undo: { status: "running" } }]);
  flush();
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(announcer).not.toHaveBeenCalled();
  dispose();
});
