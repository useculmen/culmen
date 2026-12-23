import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press } = useScreenReader();

const firstCell = '[role="treegrid"] [tabindex="0"]';

test("Gantt reads each cell with its task and column", async () => {
  await open(
    "components-data-display-gantt--playground",
    firstCell,
    "Design",
    "Press Enter to open the task",
  );
  await press("ArrowRight", "Mar 1 – 5", "Dates");
  await press("ArrowRight", "Waits for");
  await press("ArrowRight", "1 day to spare", "Timeline");
  const next = await press("ArrowDown", "Build", "1 day to spare");
  expect(next).not.toContain("Press Enter");
  await press("ArrowLeft", "Design", "Waits for");
  await press("Enter", "Design", "Task");
  await press("Backspace", "Design", "Build");
});

test("Gantt says which tasks a move takes along, before and after it", async () => {
  await open("components-data-display-gantt--playground", firstCell);
  for (const key of ["ArrowDown", "ArrowRight", "ArrowRight", "ArrowRight"]) await press(key);
  await press("Space", "Picked up Build, Mar 8 – 19");
  await press("ArrowRight", "Mar 9 – 22", "Also moves Test");
  await press("ArrowRight", "Mar 10 – 23", "Also moves Test and Launch");
  await press("Escape", "Put Build back, Mar 8 – 19");
  await press("Space", "Picked up Build");
  await press("ArrowRight", "Also moves Test");
  await press("Space", "Moving Build to Mar 9 – 22 also moves Test", "Move 2 tasks", "button");
  await press("Enter", "Mar 9 – 22");
});

test("Gantt says when a phase opens and closes", async () => {
  await open("components-data-display-gantt--project", firstCell, "Plan");
  await press("ArrowLeft", "collapsed");
  await press("ArrowRight", "expanded");
  await press("ArrowDown", "Talk to customers");
});

test("Gantt opens a task in a dialog and comes back to it", async () => {
  await open("components-data-display-gantt--playground", firstCell);
  await press("ArrowDown", "Build");
  await press("Enter", "Build", "dialog", "Mar 8 – 19");
  await press("Escape", "Build");
});

test("Scheduler reads an event with its time and opens its form", async () => {
  await open(
    "components-data-display-scheduler--playground",
    'button:has-text("Standup")',
    "Standup",
    "9:00 – 9:30 AM",
    "Mon, Mar 22",
  );
  await press("Enter", "Standup", "dialog", "Start date");
});

test("ResourceTimeline reads a booking with its row and opens its form", async () => {
  await open(
    "components-data-display-resourcetimeline--playground",
    'button:has-text("Early")',
    "Early",
    "6:00 AM – 2:00 PM",
    "Ana",
  );
  await press("Enter", "Early", "dialog", "Team");
});

test("Scheduler moves an event with the keyboard", async () => {
  await open(
    "components-data-display-scheduler--playground",
    'button:has-text("Standup")',
    "Press Space to pick it up",
  );
  expect(await press("ArrowDown", "Review", "9:15")).not.toContain("Press Space");
  await press("ArrowUp", "Standup");
  await press("Space", "Picked up Standup");
  await press("ArrowDown", "9:15 – 9:45 AM");
  await press("Escape", "Put Standup back");
  await press("Enter", "Standup", "dialog");
});

test("ResourceTimeline moves a booking with the keyboard", async () => {
  await open(
    "components-data-display-resourcetimeline--playground",
    'button:has-text("Early")',
    "Press Space to pick it up",
  );
  await press("Space", "Picked up Early");
  await press("ArrowRight", "Tue, Mar 23");
  await press("Space", "Early", "Tue, Mar 23");
});
