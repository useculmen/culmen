import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press, hear } = useScreenReader();

const times = (heard: string, words: string) => heard.split(words).length - 1;

test("Toast is read once", async () => {
  await open("components-overlays-toast--playground", "button", "Send message", "button");
  const heard = await hear("Enter", 8);
  expect(times(heard, "Message sent")).toBe(1);
  expect(times(heard, "Delivered to 3 people")).toBe(1);
});

test("Toast reads an error before the messages that wait", async () => {
  await open("components-overlays-toast--error-goes-first", "button", "Sync the folder", "button");
  const heard = await hear("Enter", 15);
  const [first, ...others] = ["Upload failed", "Sync started", "Draft saved"].map((words) => {
    expect(times(heard, words)).toBe(1);
    return heard.indexOf(words);
  });
  expect(first).toBeLessThan(Math.min(...others));
});

test("DataTable says how it is sorted after each press", async () => {
  await open("components-data-display-datatable--selectable-rows", "thead button", "Email");
  await press("Enter", "Sorted by Email, ascending");
  await press("Enter", "Sorted by Email, descending");
});

test("DataTable says how many rows are selected", async () => {
  await open(
    "components-data-display-datatable--selectable-rows",
    'tbody input[type="checkbox"]',
    "check box",
    "not checked",
  );
  await press("Space", "1 selected");
  await press("Tab", "check box");
  await press("Space", "2 selected");
});
