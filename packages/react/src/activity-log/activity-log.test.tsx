import "@culmen/css/activity-log.css";
import { activityLogFixture, describeActivityLog } from "@culmen/conformance/activity-log";
import { sharedAnnouncer, type ActivityEntry } from "@culmen/core";
import { expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ActivityLog } from "./activity-log.tsx";

describeActivityLog(({ class: className, ...props }, container) =>
  mount(<ActivityLog entries={activityLogFixture} {...props} className={className} />, container),
);

test("keeps every row but the one that leaves, given equal copies", () => {
  const items = Array.from({ length: 6 }, (_, index) => ({ title: `Entry ${index}` }));
  const { dispose, set } = mountWith(
    items.slice(0, 5),
    (entries) => <ActivityLog entries={entries} />,
    document.body,
  );
  const before = [...document.querySelectorAll("li")];
  set(structuredClone(items.slice(1)));
  const after = [...document.querySelectorAll("li")];
  expect(after.slice(0, 4)).toEqual(before.slice(1));
  expect(after.map(({ textContent }) => textContent)).toEqual(
    items.slice(1).map(({ title }) => title),
  );
  dispose();
});

test("keeps the row and its focus while an entry is undone, and does not announce it again", () => {
  const entry: ActivityEntry = { id: "refund", title: "Refunded $42.00", undo: {} };
  const onUndo = vi.fn();
  const { dispose, set } = mountWith<readonly ActivityEntry[]>(
    [entry],
    (entries) => <ActivityLog entries={entries} onUndo={onUndo} />,
    document.body,
  );
  const button = document.querySelector<HTMLButtonElement>(".culmen-undo-deadline__undo")!;
  button.focus();
  button.click();
  expect(onUndo.mock.calls[0]![0]).toEqual(entry);
  const announcer = vi.spyOn(sharedAnnouncer(), "say");
  set([{ ...entry, undo: { status: "running" } }]);
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(announcer).not.toHaveBeenCalled();
  dispose();
});
