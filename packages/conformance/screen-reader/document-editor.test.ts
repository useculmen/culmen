import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { hear, open, press } = useScreenReader();

const field = '[role="textbox"][contenteditable="true"]';
const story = (name: string) => `components-data-display-documenteditor--${name}`;

test("DocumentEditor reads its text with headings, links and lists", async () => {
  await open(story("playground"), field, "Launch plan", "edit", "multi line");
  await press("Control+Home", "heading", "Launch plan");
  await press("ArrowDown", "Open the new checkout");
  await press("ArrowDown");
  await press("ArrowDown");
  await press("ArrowDown", "Turn it on for");
  await press("ArrowDown", "Turn it on for");
});

test("DocumentEditor reaches the toolbar and returns to the text", async () => {
  await open(story("playground"), field, "Launch plan");
  await press("Control+Home", "heading");
  await press("Alt+F10", "Formatting", "Kind of text: Heading 1");
  await press("ArrowRight", "Bold", "not pressed");
  await press("Enter", "pressed");
  await press("Escape");
  await press("Escape", "Launch plan");
});

test("DocumentEditor reads the menu that a slash opens", async () => {
  await open(story("empty"), field, "Launch plan");
  expect(await hear("/", 2)).toContain("12 options");
  await press("ArrowDown", "Heading 2", "2 of 12");
  await press("ArrowDown", "Heading 3");
  await press("Enter", "heading", "level 3");
});

test("DocumentEditor reads the changes an agent suggests", async () => {
  await open(story("agent-changes"), field, "Launch plan");
  await press("Control+Home");
  for (let line = 0; line < 3; line++) await press("ArrowDown");
  await press("ArrowDown", "one customer in ten", "inserted", "and wait two full days");
  await open(story("agent-changes"), 'button[aria-label="Next change"]', "Next change");
  await press("Enter", "Change 2 of 3", "Add a week at half of the customers");
  await press("Tab", "Undo: Add a week at half of the customers");
  await press("Tab", "Keep: Add a week at half of the customers");
  await press("Enter", "Change 2 of 2", "Use the limit from the pilot");
});

test("DocumentEditor says which words have a comment", async () => {
  await open(story("with-comments"), field, "Launch plan");
  await press("Control+Home");
  for (let line = 0; line < 3; line++) await press("ArrowDown");
  await press("ArrowDown", "Turn it on for", "commented", "one customer in ten");
  await press("ArrowDown", "Turn it on for everyone");
  await press("Control+Alt+m", "Your comment", "edit");
});
