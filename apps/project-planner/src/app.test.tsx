import "@culmen/tokens/theme.css";
import "./app.css";
import { render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { ToolResult } from "@culmen/core/engines/bridge";
import type { VoiceConnection, VoiceTransport } from "@culmen/core/engines/voice-session";
import { page, userEvent } from "vitest/browser";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";
import { inWeek } from "./plan/days.ts";
import { askSpacing } from "./plan/proposals.ts";
import { showDates } from "./plan/task.ts";
import { respond } from "./voice/sample-agent.ts";

let dispose: () => void;

const address = location.href;

const open = (search = "", voice?: () => Promise<VoiceTransport>) => {
  history.replaceState(null, "", search || location.pathname);
  dispose = render(
    () => <App {...(voice && { voice })} />,
    document.body.appendChild(document.createElement("div")),
  );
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
  vi.restoreAllMocks();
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

const silence = () => new AudioContext().createMediaStreamDestination().stream;

const createScriptedVoice = () => {
  const answers = new Map<string, (result: ToolResult) => void>();
  let connection!: VoiceConnection;
  let count = 0;
  vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(async () => silence());
  const voice = async (): Promise<VoiceTransport> => ({
    connect: async (given) => {
      connection = given;
      return {
        sound: silence(),
        cut: () => undefined,
        close: () => undefined,
        answer: (id, result) => answers.get(id)?.(result),
      };
    },
  });
  const say = async (text: string, points: readonly (string | readonly string[])[]) => {
    const id = `person-${++count}`;
    const start = performance.now() / 1000;
    const words: { text: string; start: number; end: number }[] = [];
    connection.onEvent({ type: "person-started", id });
    const spoken = text.split(" ");
    const pointAt = [...points];
    for (const [index, word] of spoken.entries()) {
      if (pointAt.length > 0 && /^(this|that|these)$/.test(spoken[index]!)) {
        for (const name of [pointAt.shift()!].flat()) {
          await userEvent.hover(row(name).getByRole("cell").nth(1));
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
      const now = performance.now() / 1000 - start + 0.3;
      words.push({ text: word, start: now, end: now });
    }
    await userEvent.hover(page.getByRole("heading", { level: 1 }));
    connection.onEvent({ type: "person-stopped", id });
    connection.onEvent({ type: "person-text", id, text, done: true, words });
    return respond(
      (tool, input) =>
        new Promise((resolve) => {
          const call = `call-${++count}`;
          answers.set(call, resolve);
          connection.onEvent({ type: "tool-call", id: call, tool, input });
        }),
    );
  };
  return { voice, say };
};

const pause = () => new Promise((resolve) => setTimeout(resolve, 1600));

const review = () => page.getByRole("region", { name: /changes? to review/ });

test("a person points at a task and says a change, which waits until they keep it", async () => {
  const { voice, say } = createScriptedVoice();
  open("?view=list", voice);
  await press("Start talking");
  await expect.element(page.getByText("Listening")).toBeVisible();
  const before = showDates({ start: inWeek(3, 2) });
  const after = showDates({ start: inWeek(4, 1) });

  expect(await say("move this a week later", [])).toBe(
    "Which task do you mean? Point at it while you say this.",
  );
  expect(await say("move this a week later", ["Build the pages"])).toContain(
    `That also moves Check with a screen reader to`,
  );
  await expect
    .element(page.getByText("move this a week later [Build the pages]"))
    .toBeInTheDocument();
  expect(row("Build the pages").element().hasAttribute("data-culmen-pointed")).toBe(true);
  await expect.element(row("Launch").getByText(before)).toBeVisible();
  expect(localStorage.getItem("project-planner")).toBeNull();
  expect(await screenProblems()).toEqual([]);

  await page.getByRole("button", { name: "Keep: Launch: dates" }).click();
  await expect.element(row("Launch").getByText(after)).toBeVisible();
  await press("Undo all");
  await expect.element(review()).not.toBeInTheDocument();
  await press("Undo");
  await expect.element(row("Launch").getByText(before)).toBeVisible();

  await say("move this a week later", ["Build the pages"]);
  await page.getByRole("button", { name: "Keep: Build the pages: dates" }).click();
  await expect
    .element(
      review()
        .getByText(/Keep all of these changes together/)
        .first(),
    )
    .toBeVisible();
  await press("Keep all");
  await expect.element(row("Launch").getByText(after)).toBeVisible();
});

test("a second request for a task replaces the first, and take that back removes it", async () => {
  const { voice, say } = createScriptedVoice();
  open("?view=list", voice);
  await press("Start talking");
  await expect.element(page.getByText("Listening")).toBeVisible();
  await say("move this a week later", ["Launch"]);
  await say("move this two weeks later", ["Launch"]);
  await expect.element(review().getByText(showDates({ start: inWeek(5, 2) }))).toBeVisible();
  await say("give this to Mona", ["Launch"]);
  await say("take that back", []);
  await expect.element(review()).not.toBeInTheDocument();
});

test("a proposal for a task that was deleted leaves the review with the next request", async () => {
  const { voice, say } = createScriptedVoice();
  open("?view=list", voice);
  await press("Start talking");
  await expect.element(page.getByText("Listening")).toBeVisible();
  await say("give this to Mona", ["Launch"]);
  await expect.element(page.getByRole("button", { name: "Keep: Launch: owner" })).toBeVisible();
  await row("Launch").getByRole("button", { name: "Launch" }).click();
  await press("Delete task");
  await pause();
  await say("give this to Mona", ["Build the pages"]);
  await expect
    .element(page.getByRole("button", { name: "Keep: Build the pages: owner" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Keep: Launch: owner" }))
    .not.toBeInTheDocument();
});

test("one date for several tasks asks what it means before it proposes anything", async () => {
  const { voice, say } = createScriptedVoice();
  open("?view=list", voice);
  await press("Start talking");
  await expect.element(page.getByText("Listening")).toBeVisible();
  const month = new Date(new Date().getFullYear(), new Date().getMonth() + 2, 1).toLocaleDateString(
    "en-US",
    { month: "long" },
  );
  const request = `move these to ${month}`;
  expect(await say(request, [["Draw the pages", "Write the copy"]])).toBe(askSpacing);
  await expect.element(review()).not.toBeInTheDocument();
  await pause();
  expect(await say("they all start together", [])).toContain("I would move");
  await expect
    .element(page.getByRole("button", { name: "Keep: Write the copy: dates" }))
    .toBeVisible();
});
