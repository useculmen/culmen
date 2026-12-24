import "@culmen/css/pivot-table.css";
import { pivotFields } from "@culmen/conformance/pivot-table";
import { createMemoryPivot } from "@culmen/core/engines/pivot";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { PivotTable } from "./pivot-table.tsx";

vi.mock("./pivot-menu.tsx", () => {
  throw new Error("offline");
});

test("a field closes again when its menu does not load", async () => {
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = mount(
    <PivotTable
      aria-label="Sales"
      fields={pivotFields}
      source={createMemoryPivot({ rows: [{ region: "North" }] })}
      defaultLayout={{ rows: ["region"], columns: [], measures: [] }}
    />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const field = host.querySelector<HTMLElement>(".culmen-pivot-table__field")!;
  const states: (string | null)[] = [];
  const watcher = new MutationObserver(() => states.push(field.ariaExpanded));
  watcher.observe(field, { attributeFilter: ["aria-expanded"] });
  await userEvent.click(field);
  await expect.poll(() => states.at(-1)).toBe("false");
  watcher.disconnect();
  expect(document.querySelector('[role="menu"]')).toBeNull();
});
