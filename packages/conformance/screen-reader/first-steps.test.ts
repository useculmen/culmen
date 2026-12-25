import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press, hear } = useScreenReader();

test("Checklist says how many tasks are done after a press, and no more", async () => {
  await open(
    "components-feedback-checklist--playground",
    ".culmen-checklist__actions button",
    "Get started",
    "Invite your team",
    "Start",
    "button",
  );
  const heard = await hear("Enter", 2);
  expect(heard).toContain("2 of 4 done");
  expect(heard).not.toContain("Import your issues");
});

test("Coachmark reads what is new, and goes back to the part it marks", async () => {
  await open(
    "components-overlays-coachmark--playground",
    ".culmen-coachmark__trigger",
    "New: Export to a file",
    "button",
  );
  await press(
    "Enter",
    "Export to a file",
    "dialog",
    "Send a report to people outside the app",
    "Got it",
  );
  await press("Enter", "Export", "button");
});

test("Tour reads each stop and returns to the task that started it", async () => {
  await open(
    "components-feedback-checklist--with-tour",
    ".culmen-checklist__actions button",
    "Take the tour",
  );
  await press("Enter", "Report a problem", "dialog", "Write down what went wrong");
  await press("Enter", "Find any issue", "Search by title or number");
  await press("Enter", "Take the tour", "2 of 2 done");
});
