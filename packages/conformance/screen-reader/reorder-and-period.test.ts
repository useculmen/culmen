import { test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press, enterFocusMode } = useScreenReader();

test("ReorderList says where an item lands, and when it cannot go further", async () => {
  await open(
    "components-data-display-reorderlist--playground",
    ".culmen-reorder-list__handle",
    "Launch steps",
    "Move Check the terms",
    "button",
    "Alt with the up or down arrow moves the item",
  );
  await enterFocusMode();
  await press("Alt+ArrowDown", "Check the terms is now 2 of 4");
  await press("Alt+ArrowUp", "Check the terms is now 1 of 4");
  await press("Alt+ArrowUp", "Check the terms can't go further that way");
});

test("ReorderList moves an item from its menu and keeps the focus on it", async () => {
  await open(
    "components-data-display-reorderlist--playground",
    ".culmen-reorder-list__handle",
    "Move Check the terms",
  );
  await press("Enter", "menu");
  await press("End", "Move to bottom");
  await press("Enter", "Check the terms is now 4 of 4");
});

test("PeriodPicker reads its months and the one that is picked", async () => {
  await open(
    "components-forms-periodpicker--playground",
    ".culmen-date-picker__trigger",
    "Choose month",
    "button",
  );
  await press("Enter", "October 2026");
  await press("ArrowRight", "November 2026");
  await press("Enter", "November 2026");
});

test("PeriodPicker says what is wrong with a typed month", async () => {
  await open(
    "components-forms-periodpicker--playground",
    "input",
    "Report month",
    "edit",
    "Type it, such as December 2026, or pick it",
  );
  await press("x");
  await press("Enter", "Enter a month, such as");
});

test("PeriodPicker reads quarters with their year", async () => {
  await open(
    "components-forms-periodpicker--playground&args=unit:quarter;label:Quarter",
    ".culmen-date-picker__trigger",
    "Choose quarter",
  );
  await press("Enter", "Q 4 2026");
  await press("ArrowLeft", "Q 3 2026");
});
