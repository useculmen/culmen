import "@culmen/css/data-import.css";
import { describeDataImport } from "@culmen/conformance/data-import";
import { customerFields } from "@culmen/conformance/samples/import";
import { defineFields } from "@culmen/core/engines/form";
import { expect, onTestFinished, test } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { DataImport } from "./data-import.tsx";

const ignore = () => {};

describeDataImport(
  ({ class: className, ...props }, container) =>
    mount(
      <DataImport
        label="Import customers"
        fields={customerFields}
        onImport={ignore}
        {...props}
        className={className}
      />,
      container,
    ),
  true,
);

const times = defineFields([{ name: "at", label: "At", type: "date-time" }]);

const table = { header: ["At"], rows: [["2026-01-02 10:30"]] };

test("a new time zone reads the times of the file again", async () => {
  const host = document.body.appendChild(document.createElement("main"));
  const { set, dispose } = mountWith<string | undefined>(
    undefined,
    (timeZone) => (
      <DataImport
        label="Import times"
        fields={times}
        table={table}
        onImport={ignore}
        timeZone={timeZone}
        defaultStep="fix"
      />
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const count = () => host.querySelector(".culmen-data-import__counts")?.textContent;
  await expect.poll(count).toContain("1 row has a problem");
  set("Europe/Berlin");
  await expect.poll(count).toBe("1 row is ready");
});
