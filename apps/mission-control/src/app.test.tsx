import "@culmen/tokens/theme.css";
import "./app.css";
import { render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";
import type { Connect } from "./fleet/fleet.ts";
import { patchOf } from "./runs/patch.ts";

let dispose: () => void;

const address = location.href;

const open = (search = "", connect?: Connect) => {
  history.replaceState(null, "", search || location.pathname);
  dispose = render(
    () => <App {...(connect && { connect })} />,
    document.body.appendChild(document.createElement("div")),
  );
};

const heading = (name: string) => page.getByRole("heading", { level: 2, name });
const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
const run = (name: RegExp) => page.getByRole("treeitem", { name });
const soon = { timeout: 5000 };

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

test.for([
  ["the runs", "", "Waiting for you"],
  ["a plan to review", "?run=billing", "Move billing to the new API"],
  ["a question", "?run=uploads", "Fix the endless upload retry"],
  ["a failed run", "?run=dates", "Upgrade the date library"],
  ["a missing run", "?run=none", "Waiting for you"],
  ["a replay", "?run=billing&replay=1", "Move billing to the new API"],
] as const)("%s fit a desktop and a phone in both modes", async ([, search, name]) => {
  open(search);
  await expect.element(heading(name)).toBeVisible();
  expect(await screenProblems()).toEqual([]);
});

test("a request in the inbox opens its run, and closing the run returns to the list", async () => {
  open();
  await page.getByRole("button", { name: /How often should/ }).click();
  await expect.element(heading("Fix the endless upload retry")).toHaveFocus();
  await press("Close the run");
  await expect.element(page.getByText("No run is open")).toBeVisible();
  await expect.poll(() => document.activeElement?.role).toBe("treeitem");
});

test("a comment and a request for changes bring a second version of the plan", async () => {
  open("?run=billing");
  await page
    .getByRole("button", { name: /Comment/ })
    .first()
    .click();
  await userEvent.keyboard("Keep a backup first");
  await userEvent.keyboard("{Control>}{Enter}{/Control}");
  await expect.element(page.getByText("You commented")).toBeVisible();
  await press("Ask for changes");
  await expect.element(heading("Move billing to the new API")).toHaveFocus();
  await expect.element(page.getByText("Read from both for one day"), soon).toBeVisible();
  await press("Approve");
  await expect.element(run(/Copy the invoice table/)).toBeVisible();
  await expect
    .element(page.getByRole("region", { name: "Create an API key for billing?" }), soon)
    .toBeVisible();
});

test("a person's own answer reaches the change that the agent makes", async () => {
  open("?run=uploads");
  await page.getByRole("radio", { name: "Other" }).click();
  await page.getByRole("textbox").fill("4");
  await press("Submit");
  await expect.element(page.getByText("const attempts = 4;")).toBeVisible();
  await expect
    .element(page.getByRole("region", { name: "Push the branch fix/upload-retry?" }), {
      timeout: 8000,
    })
    .toBeVisible();
});

test("a paused run waits, and a canceled run stays canceled", async () => {
  open("?run=prices");
  await press("Pause");
  await expect.element(run(/Update the price list/)).toHaveAccessibleName(/Paused/);
  await press("Resume");
  await press("Cancel run");
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel run" }).click();
  await expect.element(heading("Update the price list")).toHaveFocus();
  await expect.element(run(/Update the price list/)).toHaveAccessibleName(/Canceled/);
});

test("canceling a run takes its request out of the inbox", async () => {
  open("?run=billing");
  await press("Cancel run");
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel run" }).click();
  await expect.element(page.getByRole("button", { name: /Move billing/ })).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Approve" })).not.toBeInTheDocument();
});

test("the replay shows the run as it was, one change at a time", async () => {
  open("?run=dates&replay=1");
  await expect.element(page.getByText(/I stopped before/)).toBeVisible();
  await press("Previous change");
  await press("Previous change");
  await expect.element(page.getByText(/what people see/)).not.toBeInTheDocument();
  await press("Play the replay");
  await expect.element(page.getByText(/what people see/)).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Play the replay" })).toBeVisible();
});

test("the command palette finds a run by its agent", async () => {
  open();
  await press("Go to a run");
  await userEvent.keyboard("catalog{Enter}");
  await expect.element(heading("Update the price list")).toHaveFocus();
});

test("canceling a helper ends the run that needs it", async () => {
  open("?run=billing");
  await press("Approve");
  await run(/Copy the invoice table/).click();
  await press("Cancel run");
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel run" }).click();
  await expect.element(run(/Compare the totals/)).toHaveAccessibleName(/Canceled/);
  await run(/Move billing/)
    .getByText("Move billing to the new API")
    .click();
  const key = page.getByRole("region", { name: "Create an API key for billing?" });
  await expect.element(key).toBeVisible();
  await key.getByRole("button", { name: "Deny" }).click();
  await expect.element(page.getByText(/billing stays on the old API/), soon).toBeVisible();
  await expect.element(page.getByText("Stopped with a problem"), soon).toBeVisible();
});

const approval = (id: string, title: string) =>
  ({ kind: "approval", id, title, effect: "change" }) as const;

test("an answer that does not arrive can be sent again, with the option that the agent gave", async () => {
  const sent: unknown[] = [];
  open("?run=a", (log) => {
    log.report({ type: "run.started", id: "1", runId: "a", agentId: "Agent", title: "Run" });
    const options = [{ id: "once", label: "Just once", decision: "approve" }] as const;
    const request = { ...approval("r", "Send the email"), options };
    log.report({ type: "request", id: "2", runId: "a", request });
    return {
      supports: ["answer"],
      send: async (command) => {
        sent.push(command);
        if (sent.length === 1) throw new Error("offline");
      },
      stop: () => {},
    };
  });
  await expect.element(page.getByRole("button", { name: "Cancel run" })).not.toBeInTheDocument();
  await press("Just once");
  await expect.element(page.getByText("Agent did not get your answer")).toBeVisible();
  await press("Send again");
  await expect.element(page.getByText("Agent did not get your answer")).not.toBeInTheDocument();
  const answer = { kind: "approval", decision: "approve", optionId: "once" };
  const command = { type: "answer", runId: "a", requestId: "r", answer };
  expect(sent).toEqual([command, command]);
});

test("the inbox opens the request that the person chose, and a replay holds every helper", async () => {
  open("", (log) => {
    for (const [id, parentId] of [["a"], ["b", "a"], ["c", "b"]] as const)
      log.report({
        type: "run.started",
        id,
        runId: id,
        agentId: "Agent",
        title: `Run ${id}`,
        ...(parentId && { parentId }),
      });
    for (const title of ["First", "Second"])
      log.report({ type: "request", id: title, runId: "c", request: approval(title, title) });
    return { supports: ["answer"], send: async () => {}, stop: () => {} };
  });
  await page.getByRole("button", { name: /Second/ }).click();
  await expect.element(page.getByRole("region", { name: "Second?" })).toBeVisible();
  await page.getByText("Replay", { exact: true }).click();
  await expect.element(page.getByRole("article").getByText("Run a")).toBeVisible();
});

test("Back and a finished run keep the focus on the page", async () => {
  open();
  await run(/Update the price list/).click();
  await expect.element(heading("Update the price list")).toHaveFocus();
  history.back();
  await expect.poll(() => document.activeElement?.role).toBe("treeitem");
  history.forward();
  await expect.element(heading("Update the price list")).toBeVisible();
  const pause = page.getByRole("button", { name: "Pause", exact: true });
  (pause.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await press("Cancel run");
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel run" }).click();
  await expect.element(heading("Update the price list")).toHaveFocus();
});

test("a phone shows that a run is missing and leads back to the runs", async () => {
  await page.viewport(390, 844);
  open("?run=none");
  await expect.element(page.getByText("Run not found")).toBeVisible();
  await press("Show the runs");
  await expect.element(run(/Update the price list/)).toBeVisible();
  await expect.poll(() => document.activeElement?.role).toBe("treeitem");
});

test("a new file and an emptied file have no blank line in their patch", () => {
  expect(patchOf({ newText: "one\n" })).toBe("@@ -0,0 +1,1 @@\n+one\n");
  expect(patchOf({ oldText: "one\n", newText: "" })).toBe("@@ -1,1 +0,0 @@\n-one\n");
});
