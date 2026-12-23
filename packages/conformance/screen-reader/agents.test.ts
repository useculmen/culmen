import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press } = useScreenReader();

test("RunTree reads the status, the level and the open requests of a run", async () => {
  await open(
    "components-agents-runtree--nested-runs",
    '[role="treeitem"][tabindex="0"]',
    "Working",
  );
  await press("ArrowDown", "Reproduce it 50 times", "Done", "level 3");
  await press("ArrowDown", "Patch the retry loop", "Waiting for you", "2 to answer");
  await press("ArrowLeft", "Fix the flaky upload test", "level 2");
  await press("ArrowLeft", "2 to answer", "collapsed");
});

test("RunTimeline reads the moment and how long each run took", async () => {
  await open("components-agents-runtimeline--replay", 'input[type="range"]', "15 minutes");
  await press("ArrowLeft", "14 minutes 46 seconds into the run");
  await press("Home", "0 seconds into the run");
  await press("Tab", "Copy the invoice table", "Done", "Stopped on an error: 48 seconds");
  await press("ArrowDown", "Compare the totals", "lasts 7 minutes 24 seconds");
});

test("Handoff says who has control after each answer", async () => {
  await open("components-agents-handoff--waiting-for-you", "button", "Take over", "button");
  await press("Enter", "You are working on it");
});

test("LiveView says who has control after each press", async () => {
  await open("components-agents-liveview--agent-works", "button", "Take over", "button");
  await press("Enter", "You are in control");
  await press("Enter", "Filling in the number of pieces");
});

test("RequestInbox reads a request and says which one is open", async () => {
  await open(
    "components-agents-requestinbox--answer-in-turn",
    'button:has-text("Which region")',
    "Which region should the load test use",
    "Question",
    "1 run waits for this",
  );
  await press("Enter", "current");
});

test("PlanReview reads a button with the step it belongs to", async () => {
  await open(
    "components-agents-planreview--playground",
    "button",
    "Comment on step 1: Build the index",
  );
  await press("Tab", "1 resolved comment", "collapsed");
  await press("Tab", "Comment on step 2: Back up the orders table");
});

test("ActivityLog reads out only the entry that is new", async () => {
  await open("components-data-display-activitylog--adds-entries", "button", "Run the next step");
  await press("Enter", "Fixed the retry loop", "10:43, 2 files changed");
  await press("Enter", "Test run failed", "10:44, 3 of 128 tests failed");
});

test("Question does not call a choice invalid before an answer", async () => {
  const heard = await open(
    "components-agents-question--playground",
    'input[type="radio"]',
    "radio",
  );
  expect(heard).not.toContain("invalid");
});
