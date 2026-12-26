import "@culmen/css/data-import.css";
import { describeDataImport } from "@culmen/conformance/data-import";
import { customerFields } from "@culmen/conformance/samples/import";
import { defineFields } from "@culmen/core/engines/form";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { DataImport } from "./data-import.tsx";

const ignore = () => {};

describeDataImport((props, container) => {
  const dispose = render(
    () => (
      <DataImport label="Import customers" fields={customerFields} onImport={ignore} {...props} />
    ),
    container,
  );
  flush();
  return dispose;
}, true);

const times = defineFields([{ name: "at", label: "At", type: "date-time" }]);

test("a new time zone reads the times of the file again", async () => {
  const [timeZone, setTimeZone] = createSignal<string>();
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = render(
    () => (
      <DataImport
        label="Import times"
        fields={times}
        table={{ header: ["At"], rows: [["2026-01-02 10:30"]] }}
        onImport={ignore}
        timeZone={timeZone()}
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
  setTimeZone("Europe/Berlin");
  await expect.poll(count).toBe("1 row is ready");
});
