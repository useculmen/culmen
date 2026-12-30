import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { focus, open, press, hear, type } = useScreenReader();

test("CodeField counts its suggestions and reads the highlighted one", async () => {
  await open(
    "components-forms-codefield--empty",
    "textarea",
    "Query",
    "edit",
    "multi line",
    "select star from orders",
  );
  await type("c");
  await press("o", "country", "2 suggestions");
  await press("ArrowDown", "count");
  await press("Enter", "count");
  await press("Escape");
});

test("CodeField names a problem with its line and selects its place", async () => {
  await open("components-forms-codefield--problems", "textarea", "Query", "invalid entry");
  await press("Tab", "Problems", "Error on line 1 There is no column totl.", "button");
  await press("Tab", "Warning on line 2 This reads the whole table.", "button");
  await press("Shift+Tab", "Error on line 1");
  await press("Enter", "Query", "totl");
});

test("CodeField says how to leave it when Tab indents", async () => {
  await open(
    "components-forms-codefield--settings",
    "textarea",
    "Settings",
    "Tab indents. To leave the field, press Escape and then Tab.",
  );
});

test("LogViewer counts the matches and reads the line of each one", async () => {
  await open("components-data-display-logviewer--playground", "input", "Search the log", "edit");
  await type("invoic");
  await press("e", "12 matches");
  await press("Enter", "1 of 12", "Debug", "Picked up job 2 from the invoices queue");
  await press("Enter", "2 of 12", "Sent invoice 3");
  await press("Shift+Enter", "1 of 12", "Picked up job 2");
  await focus('button[aria-label="Only matching lines"]', "Only matching lines", "not pressed");
  await press("Space", "pressed");
});

test("LogViewer reads its lines one by one", async () => {
  await open(
    "components-data-display-logviewer--playground",
    ".culmen-log-viewer__lines",
    "Shop server",
    "list",
  );
  await press("ArrowDown", "Info api GET");
  await press("ArrowDown", "09:41:03.257");
  await press("ArrowDown", "Info api GET");
});

test("LogViewer reads no lines while a live log runs, and offers the way back", async () => {
  await open(
    "components-data-display-logviewer--live",
    'button:has-text("Start the server")',
    "Start the server",
    "button",
  );
  expect(await hear("Enter", 4)).not.toContain("GET");
  await press("Tab", "Follow", "pressed");
  await press("Space", "not pressed");
  const jump = await focus(".culmen-log-viewer__jump", "new lines", "button");
  expect(jump.match(/new lines/g)).toHaveLength(1);
});

test("PdfViewer says on which page a cited passage is", async () => {
  await open(
    "components-data-display-pdfviewer--from-a-citation",
    'a[aria-label^="Source 2"]',
    "Source 2: Hosting agreement, page 4",
    "link",
  );
  expect(await hear("Enter", 3)).toContain("The passage is on page 4.");
  await focus(".culmen-pdf-viewer__viewport", "agreement dot pdf", "region");
  await press("ArrowDown", "Service and uptime");
  await press("ArrowDown", "The supplier hosts");
});

test("PdfViewer names its controls and counts what it finds", async () => {
  await open("components-data-display-pdfviewer--playground", "input", "Page", "edit", "1");
  await focus(".culmen-pdf-viewer__find", "Find in the file", "button", "collapsed");
  await press("Enter", "Find in the file", "edit");
  await type("supplier");
  await press("Enter", "2 of 7");
  await press("Escape");
  await press("Escape", "Find in the file", "button", "collapsed");
});
