import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, focus, press, hear, resize, enterFocusMode } = useScreenReader();

test("DataTable moves and resizes a column from its menu", async () => {
  await open(
    "components-data-display-datatable--column-move-and-resize",
    '[aria-label="Column options, Email"]',
    "Column options, Email",
    "button",
  );
  await press("Enter", "Column options, Email", "menu");
  await press("ArrowDown", "Move left");
  await press("ArrowDown", "Move right");
  await press("Enter", "Email moved to column 2 of 4");
  await press("Enter", "menu");
  await press("End", "Reset width");
  await press("ArrowUp", "Make wider");
  await press("Enter", "Email is wider");
});

test("DataTable says how an export ended", async () => {
  await open(
    "components-data-display-datatable--export-rows",
    'button[aria-haspopup="menu"]:has-text("Export")',
    "Export",
    "button",
  );
  await press("Enter", "Export", "menu");
  await press("ArrowDown", "CSV");
  expect(await hear("Enter", 3)).toContain("Export finished. Rows: 6");
});

test("DataTable sorts on a phone and reads what it folded under a row", async () => {
  await open(
    "components-data-display-datatable--folds-on-phones",
    '[aria-label="Select Ada Lovelace"]',
    "Select Ada Lovelace",
  );
  await resize(390);
  await focus(".culmen-data-table__sort-by select", "Sort by", "combo box");
  await press("ArrowDown", "Sorted by Name, ascending");
  await focus('[aria-label="Select Ada Lovelace"]', "Select Ada Lovelace", "check box");
  const lines: string[] = [];
  for (let line = 0; line < 10; line++) lines.push(await press("ArrowDown"));
  const heard = lines.join(" ").toLowerCase();
  for (const word of ["Active", "Email", "ada at northwind dot example", "Team", "Research"])
    expect.soft(heard).toContain(word.toLowerCase());
});

test("RecordList opens a saved view and counts what a search finds", async () => {
  await open("components-data-display-recordlist--playground", "button", "All", "pressed");
  await enterFocusMode();
  await press("ArrowRight", "To ship");
  await press("Space", "21 results");
  await focus('input[type="search"]', "Search", "edit");
  await press("z");
  await press("q", "0 results");
});

test("RecordList says how an action on the selected rows ended", async () => {
  await open(
    "components-data-display-recordlist--from-a-source",
    'tbody input[type="checkbox"]',
    "Select SO-4096",
    "check box",
  );
  await press("Space", "checked", "1 selected");
  await focus('button:has-text("Hold")', "Hold", "button");
  expect(await hear("Enter", 3)).toContain("Hold finished. Rows: 1");
});
