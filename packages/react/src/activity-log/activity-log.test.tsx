import "@culmen/css/activity-log.css";
import { activityLogFixture, describeActivityLog } from "@culmen/conformance/activity-log";
import { expect, test } from "vitest";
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
