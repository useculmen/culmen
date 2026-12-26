import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press, hear } = useScreenReader();

test("DataImport says which column is missing, and names what each one becomes", async () => {
  await open(
    "components-forms-dataimport--missing-required",
    'button:has-text("Continue")',
    "Continue",
    "button",
  );
  await press("Enter", "Match a column to Email before you go on.");
});

test("DataImport opens the next step and says how many rows are ready", async () => {
  await open("components-forms-dataimport--given-table", 'button:has-text("Continue")');
  await press("Enter", "Fix problems", "heading", "2 rows are ready.");
});

test("DataImport says how an import ended", async () => {
  await open(
    "components-forms-dataimport--all-ready",
    'button:has-text("Import 2 rows")',
    "Import 2 rows",
    "button",
  );
  expect(await hear("Enter", 3)).toContain("2 rows imported.");
});

test("JobTray counts its jobs and names the button of each one", async () => {
  await open(
    "components-feedback-jobtray--mixed",
    "button",
    "Background work: 1 running, 1 failed",
    "button",
    "expanded",
  );
  await press("Enter", "collapsed");
  await press("Enter", "Clear finished", "button");
  await press("Tab", "Cancel Import customers dot csv", "button");
  await press("Tab", "Try again: Build the monthly report", "button");
});

test("ChangeHistory asks before it restores, and names the entry", async () => {
  await open("components-data-display-changehistory--with-restore", "button");
  await press("Enter", "Restore Ada Okafor", "button");
  await press("Enter", "Restore the earlier values?", "Status goes back to Packed", "Cancel");
});
