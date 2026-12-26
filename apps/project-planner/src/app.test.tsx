import "@culmen/tokens/theme.css";
import "./app.css";
import { render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";
import { inWeek } from "./plan/days.ts";
import { showDates } from "./plan/task.ts";

let dispose: () => void;

const address = location.href;

const open = (search = "") => {
  history.replaceState(null, "", search || location.pathname);
  dispose = render(() => <App />, document.body.appendChild(document.createElement("div")));
};

const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
const view = (name: string) => page.getByRole("group", { name: "View" }).getByText(name).click();
const row = (name: string) => page.getByRole("row", { name: new RegExp(`^${name}`) });
const drawer = (name: string) => page.getByRole("dialog", { name });
const type = async (label: string, date: string, key = "{Tab}") => {
  const [year, month, day] = date.split("-");
  await page.getByLabelText(label, { exact: true }).fill(`${month}/${day}/${year}`);
  await userEvent.keyboard(key);
};

beforeEach(async () => {
  localStorage.clear();
  document.documentElement.classList.add("culmen");
  await page.viewport(1280, 800);
});

afterEach(() => {
  dispose();
  document.body.replaceChildren();
  history.replaceState(null, "", address);
});

test.for(["timeline", "list", "board", "calendar", "people", "list&task=draw"])(
  "%s fits a desktop and a phone in both modes",
  async (name) => {
    open(`?view=${name}`);
    await expect.element(page.getByText("2 of 7 tasks done")).toBeInTheDocument();
    expect(await screenProblems()).toEqual([]);
  },
);

test("a move shows which tasks follow, and changes nothing until the person agrees", async () => {
  open("?view=list&task=build");
  await type("End", inWeek(2, 5));
  const question = page.getByRole("alertdialog", { name: "Move 3 tasks?" });
  await question.getByRole("button", { name: "Cancel" }).click();
  await expect.element(page.getByLabelText("End", { exact: true })).toHaveFocus();
  await expect
    .element(row("Launch").getByText(showDates({ start: inWeek(3, 2) })))
    .toBeInTheDocument();
  await type("End", inWeek(2, 5), "{Enter}");
  await question.getByRole("button", { name: "Move them" }).click();
  await expect
    .element(row("Launch").getByText(showDates({ start: inWeek(3, 3) })))
    .toBeInTheDocument();
  await press("Undo");
  await expect
    .element(row("Launch").getByText(showDates({ start: inWeek(3, 2) })))
    .toBeInTheDocument();
});

test("a move before the task it waits for is refused with the reason", async () => {
  open("?view=list&task=scope");
  await type("Start", inWeek(-2, 2));
  await expect
    .element(page.getByText("Agree the scope has to wait until Talk to customers ends"))
    .toBeVisible();
});

test("a new task joins the plan, waits for another and is there after a reload", async () => {
  open("?view=list");
  await press("Add task");
  await page.getByLabelText("Name").fill("  Tell the press ");
  await drawer("New task").getByRole("button", { name: "Add task" }).click();
  await press("Tell the press");
  await expect.poll(() => localStorage.getItem("project-planner")).toContain(`"Tell the press"`);
  await page.getByRole("combobox", { name: "Waits for" }).click();
  await page.getByRole("option", { name: "Launch" }).click();
  await expect
    .element(page.getByText(`Moved Tell the press to ${showDates({ start: inWeek(3, 3) })}`))
    .toBeVisible();
  dispose();
  open("?view=list");
  await expect
    .element(row("Tell the press").getByText(showDates({ start: inWeek(3, 3) })))
    .toBeVisible();
});

test("a task offers no wait that would go in a circle", async () => {
  open("?view=list&task=draw");
  await page.getByRole("combobox", { name: "Waits for" }).click();
  await expect.element(page.getByRole("option", { name: "Write the copy" })).toBeVisible();
  await expect.element(page.getByRole("option", { name: "Launch" })).not.toBeInTheDocument();
});

test("deleting a task frees the ones that waited for it, and Undo brings it back", async () => {
  open("?view=list");
  await press("Draw the pages");
  await press("Delete task");
  await expect.element(row("Draw the pages")).not.toBeInTheDocument();
  await expect.element(row("Build the pages").getByText("Draw the pages")).not.toBeInTheDocument();
  await expect.element(page.getByRole("heading", { level: 1 })).toHaveFocus();
  await press("Undo");
  await expect.element(row("Draw the pages")).toBeVisible();
});

test("a status changed in one view shows in the others", async () => {
  open("?view=list");
  await press("Draw the pages");
  await userEvent.selectOptions(page.getByLabelText("Status"), "Done");
  await userEvent.keyboard("{Escape}");
  await expect
    .element(page.getByRole("button", { name: "Draw the pages", exact: true }))
    .toHaveFocus();
  await expect.element(page.getByText("3 of 7 tasks done")).toBeVisible();
  await view("Board");
  await expect.element(page.getByText("3 cards").first()).toBeVisible();
  await view("Timeline");
  await expect.element(row("Draw the pages.*100% done")).toBeVisible();
});

test("a task moves to another person with the keyboard", async () => {
  open("?view=people");
  const bar = page.getByRole("button", { name: /Write the copy/ }).first();
  await expect.element(bar).toBeVisible();
  (bar.element() as HTMLElement).focus();
  await userEvent.keyboard(" {ArrowDown} ");
  await view("List");
  await expect.element(row("Write the copy").getByText("Mona Castillo")).toBeVisible();
});

test("a task opened from the timeline can be renamed", async () => {
  open();
  await row("Draw the pages").getByText("Draw the pages").first().click();
  await press("All details");
  await drawer("Draw the pages")
    .getByRole("button", { name: /Draw the pages/ })
    .click();
  await userEvent.keyboard("Sketch the pages{Enter}");
  await userEvent.keyboard("{Escape}");
  await expect.element(row("Sketch the pages")).toBeVisible();
  await expect.poll(() => document.activeElement?.textContent).toBe("Sketch the pages");
});

test("a new wait that moves other tasks asks first", async () => {
  open("?view=list&task=draw");
  await page.getByRole("combobox", { name: "Waits for" }).click();
  await page.getByRole("option", { name: "Write the copy" }).click();
  const question = page.getByRole("alertdialog", { name: "Move 4 tasks?" });
  await question.getByRole("button", { name: "Cancel" }).click();
  await expect.element(page.getByRole("button", { name: /Remove Write/ })).not.toBeInTheDocument();
  await page.getByRole("combobox", { name: "Waits for" }).click();
  await page.getByRole("option", { name: "Write the copy" }).click();
  await question.getByRole("button", { name: "Move them" }).click();
  await expect.element(page.getByText(/Moved Draw the pages to .* and 3 others/)).toBeVisible();
});

test("a weekend date is refused with the reason", async () => {
  open("?view=list&task=draw");
  const friday = inWeek(0, 5);
  const saturday = new Date(Date.parse(friday) + 86_400_000).toISOString().slice(0, 10);
  await type("End", saturday);
  await expect.element(page.getByText("Tasks start and end on workdays.")).toBeVisible();
});

test("a saved plan of another shape gives way to the sample", async () => {
  localStorage.setItem("project-planner", '[{"id":"a"}]');
  open("?view=list");
  await expect.element(page.getByText("2 of 7 tasks done")).toBeVisible();
});
