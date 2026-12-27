import "@culmen/tokens/theme.css";
import "./app.css";
import { render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";

const people = {
  ada: { id: "ada", name: "Ada Reyes" },
  ben: { id: "ben", name: "Ben Ito" },
};

let opened: (() => void)[] = [];

const open = (user = people.ada) => {
  const root = document.body.appendChild(document.createElement("div"));
  root.dataset.testid = `${user.id}-${opened.length}`;
  const dispose = render(() => <App user={user} />, root);
  opened.push(dispose);
  const screen = page.getByTestId(root.dataset.testid);
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const start = () => screen.getByRole("banner").getByRole("button", { name: "Comment" });
  return {
    screen,
    button,
    start,
    object: (name: string) => screen.getByRole("option", { name, exact: false }),
    row: (name: string) => screen.getByRole("treeitem", { name, exact: false }),
  };
};

type Opened = ReturnType<typeof open>;

const press = (target: Locator) => {
  (target.element() as HTMLElement).focus();
  return userEvent.keyboard("{Enter}");
};

const comment = async ({ screen, start }: Opened, body: string) => {
  await press(start());
  await screen.getByRole("textbox").last().fill(body);
  await userEvent.keyboard("{Enter}");
};

beforeEach(async () => {
  localStorage.clear();
  document.documentElement.classList.add("culmen");
  await page.viewport(1280, 800);
});

afterEach(() => {
  for (const dispose of opened) dispose();
  opened = [];
  document.body.replaceChildren();
});

test("the board fits a desktop and a phone in both modes", async () => {
  const { object } = open();
  await expect.element(object("Note: The import worked")).toBeInTheDocument();
  expect(await screenProblems()).toEqual([]);
});

test.for(["Outline", "Discuss"])("%s fits a phone in both modes", async (name) => {
  const ada = open();
  const { screen, button } = ada;
  await comment(ada, "Who said this?");
  await page.viewport(320, 640);
  await press(button("Suggest next steps"));
  await expect.element(screen.getByText("3 changes to review")).toBeInTheDocument();
  await screen.getByRole("group", { name: "Show" }).getByText(name).click();
  expect(await screenProblems()).toEqual([]);
});

const twoPeople = async () => {
  const [ada, ben] = [open(), open(people.ben)];
  for (const { screen } of [ada, ben])
    await expect.element(screen.getByRole("img", { name: "Ada Reyes" })).toBeInTheDocument();
  await expect.element(ada.screen.getByRole("img", { name: "Ben Ito" })).toBeInTheDocument();
  return { ada, ben };
};

const choose = async ({ object }: Opened, name: string) => {
  (object(name).element() as HTMLElement).focus();
  await userEvent.keyboard(" ");
};

test("a person sees what another one writes and selects", async () => {
  const { ada, ben } = await twoPeople();
  await choose(ada, "Note: The import worked");
  await expect
    .element(ben.object("Note: The import worked on the first try, selected by Ada Reyes"))
    .toBeInTheDocument();
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard("{End}, says Mia{Escape}");
  await expect.element(ben.object("first try, says Mia")).toBeInTheDocument();
});

test("the board is still there after everyone has left", async () => {
  const ada = open();
  await choose(ada, "Note: The import worked");
  await userEvent.keyboard("{Delete}");
  await expect.element(ada.object("Note: The import worked")).not.toBeInTheDocument();
  opened.pop()!();
  document.body.replaceChildren();
  const ben = open(people.ben);
  await expect.element(ben.object("Rectangle: Sign up")).toBeInTheDocument();
  await expect.element(ben.object("Note: The import worked")).not.toBeInTheDocument();
});

test("a comment reaches the other person, and stays when its note is removed", async () => {
  const { ada, ben } = await twoPeople();
  await choose(ada, "Note: The import worked");
  await comment(ada, "Which file was it?");
  const thread = ben.screen.getByRole("region", { name: "Comments" });
  await expect.element(thread.getByText("Which file was it?")).toBeInTheDocument();
  await expect
    .element(thread.getByText("Note: The import worked", { exact: false }))
    .toBeInTheDocument();
  await choose(ben, "Note: The import worked");
  await userEvent.keyboard("{Delete}");
  await expect.element(thread.getByText("Which file was it?")).toBeInTheDocument();
  await expect
    .element(thread.getByText("What this is about has changed or is gone."))
    .toBeInTheDocument();
});

test("undoing what the agent added keeps what another person added", async () => {
  const { ada, ben } = await twoPeople();
  await press(ada.button("Suggest next steps"));
  await expect.element(ben.object("Note: Start with a sample project")).toBeInTheDocument();
  (ben.object("Rectangle: Sign up").element() as HTMLElement).focus();
  await userEvent.keyboard("n");
  await userEvent.keyboard("Call them{Escape}");
  await expect.element(ada.object("Note: Call them")).toBeInTheDocument();
  await press(ada.button("Undo all"));
  await expect.element(ben.object("Note: Start with a sample project")).not.toBeInTheDocument();
  await expect.element(ben.object("Note: Call them")).toBeInTheDocument();
});

test("the outline and the board share what is selected", async () => {
  const ada = open();
  await choose(ada, "Diamond: Has data?");
  await expect.element(ada.row("Diamond: Has data?")).toHaveAttribute("aria-selected", "true");
  await ada.row("Rectangle: Show a sample").click();
  await expect
    .element(ada.object("Rectangle: Show a sample"))
    .toHaveAttribute("aria-selected", "true");
  await expect.element(ada.object("Diamond: Has data?")).toHaveAttribute("aria-selected", "false");
});

test("a comment that is not sent yet stays while the person does something else", async () => {
  const { screen, button, start, object } = open();
  await expect.element(object("Note: The import worked")).toBeInTheDocument();
  await press(start());
  await userEvent.keyboard("Half");
  await expect.element(screen.getByRole("textbox")).toHaveTextContent("Half");
  await press(button("Suggest next steps"));
  await expect.element(screen.getByText("3 changes to review")).toBeInTheDocument();
  await press(start());
  await expect.element(screen.getByRole("textbox")).toHaveTextContent("Half");
  await userEvent.keyboard(" done");
  await userEvent.keyboard("{Enter}");
  await expect.element(screen.getByRole("paragraph").getByText("Half done")).toBeInTheDocument();
});

test("on a phone the comments start at the top", async () => {
  await page.viewport(320, 640);
  const ada = open();
  await choose(ada, "Note: The first screen was empty");
  await comment(ada, "Was it a new account?");
  await expect.element(ada.screen.getByRole("textbox")).toBeInTheDocument();
  const thread = ada.screen.getByRole("paragraph").getByText("Was it a new account?");
  await expect.poll(() => thread.element().getBoundingClientRect().top).toBeLessThan(400);
});

test("a comment is about what is still selected", async () => {
  const { ada, ben } = await twoPeople();
  await choose(ada, "Note: The import worked");
  (ada.object("Note: The first screen was empty").element() as HTMLElement).focus();
  await userEvent.keyboard("{Shift>} {/Shift}");
  await expect
    .element(ada.object("Note: The import worked"))
    .toHaveAttribute("aria-selected", "true");
  await choose(ben, "Note: The import worked");
  await userEvent.keyboard("{Delete}");
  await expect.element(ada.object("Note: The import worked")).not.toBeInTheDocument();
  await press(ada.start());
  const thread = ada.screen.getByRole("region", { name: "Comments" });
  await expect
    .element(thread.getByText("Note: The first screen was empty", { exact: false }))
    .toBeInTheDocument();
});

test("two people who leave at the same moment both keep their changes", async () => {
  const { ada, ben } = await twoPeople();
  await choose(ada, "Note: The import worked");
  await choose(ben, "Note: The first screen was empty");
  const remove = new KeyboardEvent("keydown", { key: "Delete", bubbles: true });
  ben.object("Note: The first screen was empty").element().dispatchEvent(remove);
  ada
    .object("Note: The import worked")
    .element()
    .dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
  for (const dispose of opened) dispose();
  opened = [];
  document.body.replaceChildren();
  const cal = open();
  await expect.element(cal.object("Rectangle: Sign up")).toBeInTheDocument();
  await expect.element(cal.object("Note: The import worked")).not.toBeInTheDocument();
  await expect.element(cal.object("Note: The first screen was empty")).not.toBeInTheDocument();
});
