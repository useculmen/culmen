import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press, hear } = useScreenReader();

test("Tree says where an item lands, and when it cannot go further", async () => {
  await open(
    "components-data-display-tree--movable",
    '[role="treeitem"][tabindex="0"]',
    "home dot tsx",
    "level 3",
  );
  await press("ArrowDown", "settings dot tsx");
  await press("Alt+ArrowUp", "settings dot tsx is now 1 of 2 in routes");
  await press("Alt+ArrowUp", "settings dot tsx can't go further that way");
  await press("Shift+F10", "Move down");
  await press("Escape", "settings dot tsx");
});

test("Chart says which part it shows after a zoom", async () => {
  await open(
    "components-data-display-chart--zoom",
    ".culmen-chart__plot",
    "Line chart of Uploads and Failed, 12 June to 21 June",
  );
  await press("ArrowRight", "12 June: Uploads 81, Failed 7");
  expect(await hear("+", 1)).toContain("5 of 30, 12 June to 16 June");
  await press("0", "All 30 shown");
});

test("Whiteboard names a drawing and says that the pen is ready", async () => {
  await open(
    "components-data-display-whiteboard--with-drawings",
    '[role="option"][tabindex="0"]',
    "Frame: What went well",
  );
  await press("ArrowRight", "Note: Docs were ready first");
  await press("ArrowRight", "Rectangle: Plan");
  await press("ArrowDown", "Drawing");
  await press("v");
  await press("p", "Pen. Draw on the board. Escape goes back to selecting.");
});

test("Whiteboard names an image by its description and opens it for editing", async () => {
  await open(
    "components-data-display-whiteboard--with-images",
    '[role="option"][tabindex="0"]',
    "Image: Two hills under a low sun",
  );
  await press("ArrowRight", "Image: Sign-ups in four weeks");
  await press("Enter", "Image description", "edit");
});

test("Treemap and Sankey read the part that a person moves to", async () => {
  await open("components-data-display-treemap--grouped", ".culmen-chart__plot", "Treemap");
  await press("ArrowRight", "Salaries: Cost 412K, Share 37.9 percent");
  await open("components-data-display-sankey--visits", ".culmen-chart__plot", "Flow diagram");
  await press("ArrowRight", "Search to Pricing: Visitors 1.4K");
});
