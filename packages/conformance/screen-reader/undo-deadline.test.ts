import { expect, test } from "vitest";
import { undoNow } from "../src/samples/undo-deadline.ts";
import { useScreenReader } from "./reader.ts";

const { open, press, change } = useScreenReader();

const inSeconds = (seconds: number) => undoNow + seconds * 1000;

test("UndoDeadline reads the deadline with the button, not the countdown, and then the result", async () => {
  await open(
    "components-agents-undodeadline--playground",
    ".culmen-undo-deadline button",
    "Refund of order 1042",
    "Undo",
    "button",
    "Until 3:36 PM",
  );
  for (const seconds of [27 * 60, 45, 25]) {
    const heard = await change(`${seconds} seconds left`, { until: inSeconds(seconds) });
    expect(heard).not.toContain("left");
  }
  await change("running", { status: "running" }, "Undoing");
  await change("done", { status: "done" }, "Undone");
});

test("UndoDeadline says once when the last minute starts and when it is too late", async () => {
  await open("components-agents-undodeadline--more-time", ".culmen-undo-deadline button", "Undo");
  await change("5 minutes left", { until: inSeconds(300) });
  await press("Tab", "More time", "button");
  await change("45 seconds left", { until: inSeconds(45) }, "45 seconds left");
  expect(await change("44 seconds left", { until: inSeconds(44) })).not.toMatch(/left/i);
  await change("too late", { until: inSeconds(-1) }, "Too late to undo");
  await press("Shift+Tab", "Undo", "unavailable", "Too late to undo");
});

test("UndoDeadline says how many of several actions can be undone", async () => {
  await open(
    "components-agents-undodeadline--several-at-once",
    ".culmen-undo-deadline button",
    "Emails to 3 customers",
    "All 3 can be undone",
    "Emails are sent when the time is over",
  );
  await press("Tab", "2 of 3 can still be undone");
});

test("ActivityLog names the entry that each undo button belongs to", async () => {
  await open(
    "components-data-display-activitylog--undoes-entries",
    ".culmen-undo-deadline button:visible",
    "Changed the delivery address of order 1051",
    "Undo",
    "The order ships then",
  );
  await press("Tab", "Refunded $42.00 for order 1042", "Undo", "Until 3:36 PM");
});
