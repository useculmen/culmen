import { test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press } = useScreenReader();

test("Scheduler says that an event repeats, and asks which ones a move changes", async () => {
  await open(
    "components-data-display-scheduler--repeating",
    '[aria-label^="Standup"]',
    "Standup",
    "Mar 22, repeats",
  );
  await press("Space", "Picked up Standup");
  await press("ArrowDown", "9:15");
  await press("Space", "Only this one", "button");
  await press("Tab", "This and later ones", "button");
  await press("Tab", "All of them", "button");
});

test("Scheduler reads its agenda event by event", async () => {
  await open("components-data-display-scheduler--agenda", ".culmen-scheduler__event", "Standup");
  await press("Tab", "Design review", "button");
});

test("RepeatField names how often, on which days and until when", async () => {
  await open("components-forms-repeatfield--weekly", "select", "Repeats", "combo box", "Weekly");
  await press("Tab", "Every", "edit", "2 weeks");
  await press("Tab", "Tuesday", "pressed");
  await press("Tab", "Ends", "combo box", "On a date");
});
