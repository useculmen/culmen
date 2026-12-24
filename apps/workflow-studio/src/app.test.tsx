import "@culmen/tokens/theme.css";
import "./app.css";
import { render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";
import type { Backend } from "./studio/backend.ts";
import { finishRun, startRun, type Ticket } from "./studio/run.ts";
import { createSampleBackend } from "./studio/sample-backend.ts";
import { sample, ticketEvents, type Workflow } from "./studio/steps.ts";

let dispose: () => void;
let sendTicket: (ticket: Ticket) => void;

const address = location.href;
const invoice: Ticket = {
  id: "T-1",
  from: "Mona Castillo",
  subject: "Where do I find my invoice?",
};
const noAddress: Ticket = {
  id: "T-4",
  from: "A former customer",
  subject: "Please delete my data",
};

const open = (search = "", change: Partial<Backend> = {}) => {
  history.replaceState(null, "", search || location.pathname);
  const createBackend = (): Backend => ({
    ...createSampleBackend({
      sendTickets: (send) => {
        sendTicket = send;
        return () => {};
      },
    }),
    ...change,
  });
  dispose = render(
    () => <App createBackend={createBackend} />,
    document.body.appendChild(document.createElement("div")),
  );
};

const step = (id: string, kind = "message", event = "") => ({
  id,
  kind,
  label: id,
  x: 0,
  y: 0,
  settings: { event },
});
const link = (from: string, to: string) => ({
  id: `${from}-${to}`,
  from,
  output: "out",
  to,
  input: "in",
});
const orderOf = async (workflow: Workflow, ticket: Ticket) => {
  const order: string[] = [];
  await finishRun(workflow, startRun(ticket), {
    signal: new AbortController().signal,
    onChange: () => {},
    runStep: async ({ id }) => {
      order.push(id);
      return { detail: "" };
    },
  });
  return order;
};

const tile = (name: string) => page.getByRole("heading", { name, exact: true });
const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
const soon = { timeout: 8000 };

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
  ["the canvas", "?page=build", "Choose a step to see its settings."],
  ["the runs", "?page=runs", "Lena Vogel"],
  ["the results", "?page=results", "How runs end"],
] as const)("%s fits a desktop and a phone in both modes", async ([, search, text]) => {
  open(search);
  await expect.element(page.getByText(text).first()).toBeVisible();
  expect(await screenProblems()).toEqual([]);
});

test("a test run shows how each step went and stays out of the runs", async () => {
  open();
  await press("Send the reply");
  await press("Test run");
  await expect
    .element(page.getByText("Not sent in a test. It goes to the customer."))
    .toBeVisible();
  await expect.element(page.getByText("The test run is done.")).toBeInTheDocument();
  await expect.element(page.getByText("Skipped")).toBeVisible();
  await page.getByRole("tab", { name: "Results" }).click();
  await expect.element(page.getByText("61", { exact: true })).toBeVisible();
});

test("a step that is not set up stops Publish and gets the focus", async () => {
  open();
  await press("Write a reply");
  await page.getByLabelText("What to write").fill("");
  await expect.element(page.getByText("Changes not live")).toBeVisible();
  await press("Tell the team");
  await press("Publish");
  await expect.element(page.getByText("1 step is not set up.")).toBeVisible();
  await expect.element(page.getByLabelText("What to write")).toHaveFocus();
  await userEvent.keyboard("Say thanks.");
  await press("Publish");
  await expect.element(page.getByText("Live", { exact: true })).toBeVisible();
  dispose();
  document.body.replaceChildren();
  open();
  await expect.element(page.getByText("Live", { exact: true })).toBeVisible();
  await press("Write a reply");
  await expect.element(page.getByLabelText("What to write")).toHaveValue("Say thanks.");
});

test("a new ticket runs through the live workflow, and a failed run can start again", async () => {
  open("?page=runs", { read: async () => ({ published: sample, runs: [] }) });
  await expect.element(page.getByText("No runs yet. They start with a ticket.")).toBeVisible();
  sendTicket(noAddress);
  await expect.element(page.getByText("Running")).toBeVisible();
  await expect.element(page.getByText("Failed")).toBeVisible();
  await page.getByRole("table").getByRole("button", { expanded: false }).click();
  await expect.element(page.getByText("This customer has no email address.")).toBeVisible();
  await press("Run again");
  await expect.element(page.getByText("Running").first()).toBeVisible();
});

test("a person stops a run", async () => {
  open("?page=runs", { read: async () => ({ published: sample, runs: [] }) });
  sendTicket(invoice);
  await page.getByRole("table").getByRole("button", { expanded: false }).click();
  await press("Stop");
  await expect.element(page.getByText("Stopped by you")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Stop", exact: true })).toHaveFocus();
});

test("an answer about the runs adds its table to the results", async () => {
  open("?page=results");
  await press("Why do runs fail?");
  await expect.element(page.getByText("9 of 61 runs"), soon).toBeVisible();
  await press("Add to the results");
  await expect.element(page.getByRole("heading", { name: "Failed runs" })).toBeVisible();
  await press("Add to the results");
  await expect.element(page.getByText("Failed runs is already in the results")).toBeVisible();
});

test("an answer that breaks off says so", async () => {
  open("?page=results", {
    ask: async function* () {
      yield "Nine runs";
      throw new Error("offline");
    },
  });
  await press("Why do runs fail?");
  await expect.element(page.getByText("The answer did not arrive. Ask again.")).toBeVisible();
});

test("a step waits for every step that leads to it, and a trigger only starts for its event", async () => {
  const workflow: Workflow = {
    nodes: [
      step("new", "trigger", ticketEvents.arrived),
      step("again", "trigger", ticketEvents.reopened),
      step("mail"),
      step("write"),
      step("polish"),
    ],
    links: [
      link("new", "mail"),
      link("new", "write"),
      link("write", "polish"),
      link("polish", "mail"),
      link("again", "mail"),
    ],
  };
  expect(await orderOf(workflow, invoice)).toEqual(["new", "write", "polish", "mail"]);
  expect(await orderOf(workflow, { ...invoice, isReopened: true })).toEqual(["again", "mail"]);
});

test("a step without a link stops Publish", async () => {
  open();
  await press("Is it urgent?");
  await userEvent.keyboard("{Delete}");
  await press("Publish");
  await expect.element(page.getByText("3 steps are not linked to a trigger.")).toBeVisible();
});

test("a failed publish keeps the old workflow live", async () => {
  open("", {
    publish: async () => {
      throw new Error("offline");
    },
  });
  await press("Write a reply");
  await page.getByLabelText("What to write").fill("Say thanks.");
  await press("Publish");
  await expect
    .element(page.getByText("The workflow was not published. Try again.").first())
    .toBeVisible();
  await expect.element(page.getByText("Changes not live")).toBeVisible();
});

test("a new run does not move the run that a person reads", async () => {
  open("?page=runs&run=past-9-0");
  const detail = page.getByRole("log", { name: "Steps of the run" });
  await expect.element(detail).toBeVisible();
  sendTicket(invoice);
  await expect.element(page.getByRole("button", { name: "Show 1 new run" })).toBeVisible();
  await expect.element(detail).toBeVisible();
  await press("Show 1 new run");
  await expect.element(page.getByText("Running").first()).toBeVisible();
});

test("Undo puts back one tile and keeps the later changes", async () => {
  open("?page=results");
  await press("Edit");
  document.querySelector<HTMLElement>('[data-tile="runs"] button')!.focus();
  await userEvent.keyboard("{Delete}");
  await expect.element(tile("Runs")).not.toBeInTheDocument();
  document.querySelector<HTMLElement>('[data-tile="failed"] button')!.focus();
  await userEvent.keyboard("{Delete}");
  await expect.element(tile("Failed")).not.toBeInTheDocument();
  for (const name of ["Runs", "Failed"]) {
    await expect.element(page.getByText(`Removed ${name}`, { exact: true })).toBeInTheDocument();
    [...document.querySelectorAll(".culmen-toast")]
      .find((toast) => toast.textContent.includes(`Removed ${name}`))!
      .querySelector("button")!
      .click();
    await expect.element(tile(name)).toBeVisible();
  }
  await expect.element(tile("Runs")).toBeVisible();
});

test("a stopped answer drops its unfinished part and stays when the page changes", async () => {
  open("?page=results", {
    ask: async function* (_, _runs, signal) {
      yield 'Here they are.\n\n<Chart aria-label="Runs per day" data={[{';
      await new Promise((resolve) => signal.addEventListener("abort", resolve));
    },
  });
  await press("Why do runs fail?");
  await expect.element(page.getByText("Here they are.")).toBeVisible();
  await press("Stop");
  await expect.element(page.getByText("Stopped.")).toBeVisible();
  await expect.element(page.getByText("<Chart")).not.toBeInTheDocument();
  await page.getByRole("tab", { name: "Runs" }).click();
  await page.getByRole("tab", { name: "Results" }).click();
  await expect.element(page.getByText("Here they are.")).toBeVisible();
});

test("a run that starts again shows on a sorted table and gets the focus", async () => {
  open("?page=runs");
  await page.getByRole("button", { name: "Status" }).click();
  await page.getByRole("table").getByRole("button", { expanded: false }).nth(2).click();
  await press("Run again");
  const opened = page.getByRole("table").getByRole("button", { expanded: true });
  await expect.element(opened).toHaveFocus();
  await expect.element(page.getByText("Running").first()).toBeVisible();
});

test("a run that the backend refuses goes away, and the focus stays on the page", async () => {
  open("?page=runs", {
    start: async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
      throw new Error("offline");
    },
  });
  await page.getByRole("table").getByRole("button", { expanded: false }).first().click();
  await press("Run again");
  await expect
    .element(page.getByText("The run did not start. Try again.").first())
    .toBeInTheDocument();
  await expect.poll(() => document.activeElement?.className).toBe("scroll");
  expect(location.search).not.toContain("run=");
});

test("closing a run keeps the new runs back until a person asks for them", async () => {
  open("?page=runs");
  const tenth = page.getByRole("table").getByRole("button", { expanded: false }).nth(9);
  await tenth.click();
  sendTicket(invoice);
  await expect.element(page.getByRole("button", { name: "Show 1 new run" })).toBeVisible();
  await userEvent.keyboard("{Enter}");
  await expect.element(tenth).toHaveFocus();
  await expect.element(page.getByRole("button", { name: "Show 1 new run" })).toBeVisible();
});

test("the results wait for the earlier runs and can load them again", async () => {
  let isOnline = false;
  const { read } = createSampleBackend();
  open("?page=results", {
    read: async () => {
      if (!isOnline) throw new Error("offline");
      return read();
    },
  });
  await expect.element(page.getByText("The earlier runs did not load").first()).toBeVisible();
  await expect.element(page.getByText("How runs end")).not.toBeInTheDocument();
  isOnline = true;
  await press("Try again");
  await expect.element(page.getByText("How runs end").first()).toBeVisible();
});

test("damaged saved data gives the sample workflow", async () => {
  const [node] = sample.nodes;
  const broken = { nodes: [{ ...node, settings: { event: 5 } }], links: [] };
  const saved = { draft: broken, published: broken, tiles: [] };
  localStorage.setItem("workflow-studio", JSON.stringify(saved));
  open();
  await expect
    .element(page.getByRole("button", { name: "Send the reply", exact: true }))
    .toBeVisible();
});
