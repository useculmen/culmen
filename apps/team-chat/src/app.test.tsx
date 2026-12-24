import "@culmen/tokens/theme.css";
import "./app.css";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";
import { createSampleService } from "./chat/sample-service.ts";
import type { ChatEvent, ChatService } from "./chat/service.ts";

const address = location.href;

let root: Root | undefined;

const close = () => {
  root?.unmount();
  root = undefined;
  document.body.replaceChildren();
};

const open = (at = "", changes: Partial<ChatService> = {}) => {
  history.replaceState(null, "", at ? `?at=${at}` : location.pathname);
  root = createRoot(document.body.appendChild(document.createElement("div")));
  root.render(<App service={{ ...createSampleService({ pace: 0.02 }), ...changes }} />);
};

const heading = (name: string, level = 1) => page.getByRole("heading", { level, name });
const link = (name: string | RegExp) =>
  page.getByRole("navigation", { name: "Conversations" }).getByRole("link", { name });
const field = (name: string) => page.getByRole("textbox", { name });
const messages = (name: string) => page.getByRole("log", { name });
const launch = messages("Messages in launch");
const thread = messages("Messages in the thread");

const refuse = () => Promise.reject(new Error("offline"));

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const listen = (service: ChatService) => {
  let tell: ((event: ChatEvent) => void) | undefined;
  const connect: ChatService["connect"] = (listener) => {
    tell = listener;
    return service.connect(listener);
  };
  return { connect, tell: (event: ChatEvent) => tell?.(event) };
};

const write = async (name: string, text: string) => {
  await field(name).click();
  await userEvent.keyboard(text);
  await userEvent.keyboard("{Enter}");
};

beforeEach(async () => {
  localStorage.clear();
  document.documentElement.classList.add("culmen");
  await page.viewport(1280, 800);
});

afterEach(() => {
  close();
  history.replaceState(null, "", address);
});

test.for([
  ["a channel", "", "# launch", 1],
  ["a thread", "launch.staging", "Thread", 2],
  ["a person", "with-ada", "Ada Lindqvist", 1],
  ["the activity", "activity", "Activity", 1],
  ["an empty list", "saved", "Saved", 1],
  ["a conversation that is gone", "nowhere", "This conversation is not here", 1],
] as const)("%s fits a desktop and a phone in both modes", async ([, at, name, level]) => {
  open(at);
  await expect.element(heading(name, level)).toBeVisible();
  await expect.poll(() => document.querySelector('[aria-busy="true"]')).toBeNull();
  expect(await screenProblems()).toEqual([]);
});

test("a channel shows what is new, and is read once it was open", async () => {
  open();
  await expect.element(launch.getByText("New", { exact: true })).toBeVisible();
  await expect.element(link("launch")).toHaveAccessibleName("launch");
  await link(/^support/).click();
  await expect.element(heading("# support")).toBeVisible();
  await expect
    .element(messages("Messages in support").getByText("New", { exact: true }))
    .toBeVisible();
});

test("a message that did not go out can be sent again", async () => {
  let isOffline = true;
  const service = createSampleService({ pace: 0.02 });
  open("design", {
    ...service,
    send: (at, entry) => (isOffline ? refuse() : service.send(at, entry)),
  });
  await write("Message design", "The second one, please");
  const design = messages("Messages in design");
  await expect.element(design.getByText("The second one, please")).toBeVisible();
  isOffline = false;
  await design.getByRole("button", { name: "Try again" }).click();
  await expect.element(design.getByRole("button", { name: /Seen/ })).toBeVisible();
  await expect.element(design.getByRole("button", { name: "Try again" })).not.toBeInTheDocument();
});

test("an agent that is mentioned answers in a thread and asks before it writes to people", async () => {
  open();
  await field("Message launch").click();
  await userEvent.keyboard("@Rel");
  await page.getByRole("option", { name: "Release agent" }).click();
  await userEvent.keyboard("tell the customers{Enter}");
  await launch.getByRole("button", { name: "1 reply" }).click();
  await expect
    .element(page.getByRole("region", { name: "Send this email to 11 people?" }))
    .toBeVisible();
  await thread.getByRole("button", { name: "Deny" }).click();
  await expect.element(thread.getByText(/Mona Reyes denied this/)).toBeVisible();
  await expect.element(thread.getByText(/Then I leave it/)).toBeVisible();
});

test("an answer that does not arrive can be given again", async () => {
  let isOffline = true;
  const service = createSampleService({ pace: 0.02 });
  open("", {
    ...service,
    answer: (...given) => (isOffline ? refuse() : service.answer(...given)),
  });
  await launch.getByRole("button", { name: "Allow" }).click();
  const again = launch.getByRole("button", { name: "Send again" });
  await expect.element(again).toBeVisible();
  isOffline = false;
  await again.click();
  const answer = launch.getByText("Mona Reyes allowed this: Publish the launch page?");
  await expect.element(answer).toBeVisible();
  await expect.element(answer).toHaveFocus();
});

test("search finds an old message and shows it where it was written", async () => {
  open("activity");
  await expect.element(heading("Activity")).toBeVisible();
  await userEvent.keyboard("{Control>}k{/Control}");
  await userEvent.keyboard("nightly build");
  await page
    .getByRole("option", { name: /nightly build/ })
    .last()
    .click();
  await expect.element(heading("# launch")).toHaveFocus();
  const id = new URLSearchParams(location.search).get("at")!.split(".")[2];
  await expect.poll(() => document.querySelector(`[data-key="${id}"][data-target]`)).not.toBeNull();
});

test("a draft waits in its channel", async () => {
  open();
  await field("Message launch").click();
  await userEvent.keyboard("Not ready yet");
  await link("design").click();
  await expect.element(field("Message design")).toHaveTextContent("");
  await link("launch").click();
  await expect.element(field("Message launch")).toHaveTextContent("Not ready yet");
});

test("a saved message opens in its conversation, and an own message can be edited", async () => {
  open("support");
  const support = messages("Messages in support");
  await support.getByRole("article").first().hover();
  await support.getByRole("button", { name: "Edit" }).click();
  await expect.element(field("Edit your message")).toHaveFocus();
  await userEvent.keyboard(" Thanks!{Enter}");
  await expect.element(support.getByText("Edited")).toBeVisible();
  await expect.poll(() => document.activeElement?.getAttribute("data-key")).toBe("steps");
  await support.getByRole("article").first().hover();
  await support.getByRole("button", { name: "Save", exact: true }).first().click();
  await link("Saved").click();
  await page.getByRole("list", { name: "Saved" }).getByRole("link").click();
  await expect.element(heading("# support")).toBeVisible();
});

test("a mention that arrives shows in the sidebar and the activity", async () => {
  open("design");
  await link(/^Activity.*2/).click();
  await page.getByRole("link", { name: /Omar Haddad mentioned you in #support/ }).click();
  await expect.element(heading("# support")).toHaveFocus();
  await expect.element(link(/^Activity.*1/)).toBeVisible();
});

test("Team chat says when it did not load, and tries again", async () => {
  let isOffline = true;
  const service = createSampleService({ pace: 0.02 });
  open("", {
    ...service,
    start: () => (isOffline ? refuse() : service.start()),
  });
  await expect.element(heading("Team chat did not load")).toBeVisible();
  isOffline = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.element(heading("# launch")).toBeVisible();
});

test("what is sent or arrives while a conversation loads stays in it", async () => {
  const service = createSampleService({ pace: 0.02 });
  const { connect, tell } = listen(service);
  const held = Promise.withResolvers<void>();
  open("design", {
    ...service,
    connect,
    load: async (...given) => {
      const loaded = await service.load(...given);
      await held.promise;
      return loaded;
    },
  });
  await write("Message design", "Sent early");
  const entry = { id: "early", author: "ada", time: Date.now(), text: "Arrived early" };
  tell({ type: "message", at: { place: "design" }, entry });
  tell({ type: "message", at: { place: "design" }, entry });
  await wait(50);
  held.resolve();
  const design = messages("Messages in design");
  await expect.element(design.getByText(/New drawings/)).toBeVisible();
  await expect.element(design.getByText("Sent early")).toBeVisible();
  await expect.element(design.getByText("Arrived early")).toBeVisible();
});

test("a reply that did not go out stays when its message changes", async () => {
  const service = createSampleService({ pace: 0.02 });
  const { connect, tell } = listen(service);
  open("design.empty", { ...service, connect, send: refuse });
  await write("Reply in the thread", "Keep me");
  await expect.element(thread.getByRole("button", { name: "Try again" })).toBeVisible();
  const { entries } = await service.load("design");
  tell({ type: "changed", at: { place: "design" }, entry: { ...entries[0]!, edited: true } });
  await expect.element(thread.getByText("Edited")).toBeVisible();
  await expect.element(thread.getByText("Keep me")).toBeVisible();
});

test("a conversation that does not load stays unread, and a thread in it offers to try again", async () => {
  const service = createSampleService({ pace: 0.02 });
  let isOffline = true;
  const load: ChatService["load"] = (...given) => (isOffline ? refuse() : service.load(...given));
  open("support", { ...service, load });
  await expect.element(heading("The messages did not load", 2)).toBeVisible();
  await expect.element(link(/^support.*2/)).toBeVisible();
  close();
  open("launch.staging", { ...service, load });
  await expect.element(heading("The thread did not load", 3)).toBeVisible();
  isOffline = false;
  await page
    .getByLabelText("Thread", { exact: true })
    .getByRole("button", { name: "Try again" })
    .click();
  await expect.element(thread.getByText(/All 40 files arrived/)).toBeVisible();
});

test("search shows another reply in the thread that is open", async () => {
  open("launch.staging.staging-1");
  await expect.element(thread.getByText(/On it/)).toBeVisible();
  await userEvent.keyboard("{Control>}k{/Control}");
  await userEvent.keyboard("40 files arrived");
  await page.getByRole("option", { name: /All 40 files/ }).click();
  await expect
    .poll(() => document.querySelector('.thread [data-key="staging-2"][data-target]'))
    .not.toBeNull();
  await expect.element(heading("Thread", 2)).toHaveFocus();
});

test("an answer of somebody else takes no focus", async () => {
  const service = createSampleService({ pace: 0.02 });
  const { connect, tell } = listen(service);
  open("", { ...service, connect });
  await expect.element(launch.getByRole("button", { name: "Allow" })).toBeVisible();
  const { entries } = await service.load("launch");
  const entry = entries.find(({ id }) => id === "publish")!;
  const answer = { allowed: false, by: "ada" };
  tell({
    type: "changed",
    at: { place: "launch" },
    entry: { ...entry, request: { ...entry.request!, answer } },
  });
  await expect.element(launch.getByText(/Ada Lindqvist denied this/)).toBeVisible();
  expect(document.activeElement).toBe(document.body);
});

test("a thread on a phone takes the focus and gives it back", async () => {
  await page.viewport(390, 760);
  open();
  await expect.element(launch.getByRole("button", { name: "Allow" })).toBeVisible();
  await launch.getByRole("button", { name: "2 replies" }).click();
  await expect.element(heading("Thread", 2)).toHaveFocus();
  await page.getByRole("button", { name: "Close the thread" }).click();
  await expect.poll(() => document.activeElement?.getAttribute("data-key")).toBe("staging");
});

test("attached files wait with the draft", async () => {
  open("design");
  await expect.element(field("Message design")).toBeVisible();
  const files = [new File(["a"], "plan.txt"), new File(["a"], "plan.txt")];
  await userEvent.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, files);
  await expect.poll(() => page.getByRole("button", { name: /Remove plan.txt/ }).length).toBe(2);
  await link("Saved").click();
  await link("design").click();
  await page
    .getByRole("button", { name: /Remove plan.txt/ })
    .first()
    .click();
  await expect.poll(() => page.getByRole("button", { name: /Remove plan.txt/ }).length).toBe(1);
});

test("only the changes that fail go back", async () => {
  const service = createSampleService({ pace: 0.02 });
  const saves: string[] = [];
  open("support", {
    ...service,
    save: (_at, id) => {
      saves.push(id);
      return id === "invoice" ? wait(100).then(refuse) : Promise.resolve();
    },
  });
  const support = messages("Messages in support");
  const save = async (text: RegExp) => {
    const row = support.getByRole("article").filter({ hasText: text });
    await row.hover();
    await row.getByRole("button", { name: "Save", exact: true }).click();
  };
  await save(/Two people ask/);
  await save(/Find and read an invoice/);
  await expect.element(page.getByText(/That change was not saved/)).toBeVisible();
  expect(saves).toEqual(["invoice", "invoice-page"]);
  await link("Saved").click();
  const saved = page.getByRole("list", { name: "Saved" }).getByRole("link");
  await expect.element(saved.getByText(/Find and read an invoice/)).toBeVisible();
  expect(saved.length).toBe(1);
});

test("a message that is gone says so", async () => {
  open("design..nowhere");
  await expect.element(page.getByText("That message is not here any more.")).toBeVisible();
});

test("files that were sent do not come back", async () => {
  open("design");
  await expect.element(field("Message design")).toBeVisible();
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  await userEvent.upload(input, new File(["a"], "plan.txt"));
  const remove = page.getByRole("button", { name: /Remove plan.txt/ });
  await expect.element(remove).toBeVisible();
  await write("Message design", "Here is the plan");
  await expect.element(remove).not.toBeInTheDocument();
  await link("Saved").click();
  await expect.element(heading("Saved")).toBeVisible();
  await link("design").click();
  await expect.element(field("Message design")).toBeVisible();
  await expect.element(messages("Messages in design").getByText("plan.txt")).toBeVisible();
  await expect.element(remove).not.toBeInTheDocument();
});

test("a message counts as unread once, and one that is seen is marked as read", async () => {
  const service = createSampleService({ pace: 0.02 });
  const { connect, tell } = listen(service);
  const read: string[] = [];
  open("design", {
    ...service,
    connect,
    markRead: (place) => {
      read.push(place);
      return service.markRead(place);
    },
  });
  await expect.element(messages("Messages in design").getByText(/New drawings/)).toBeVisible();
  const { me } = await service.start();
  const arrive = (place: string, id: string, author: string) =>
    tell({ type: "message", at: { place }, entry: { id, author, time: Date.now(), text: id } });
  arrive("support", "twice", "ada");
  arrive("support", "twice", "ada");
  arrive("support", "from my phone", me);
  await expect.element(link(/^support.*3/)).toBeVisible();
  expect(read).toEqual([]);
  arrive("design", "seen", "ada");
  await expect.element(messages("Messages in design").getByText("seen")).toBeVisible();
  expect(read).toEqual(["design"]);
});

test("a conversation that never loaded still offers to try again after a message is sent", async () => {
  let isOffline = true;
  const service = createSampleService({ pace: 0.02 });
  open("support", {
    ...service,
    load: (place, before) => (isOffline ? refuse() : service.load(place, before)),
  });
  await expect.element(page.getByText("The messages did not load")).toBeVisible();
  await write("Message support", "Hello there");
  const retry = page.getByRole("button", { name: "Try again" });
  await expect.element(retry).toBeVisible();
  isOffline = false;
  await retry.click();
  await expect.element(retry).not.toBeInTheDocument();
  expect(messages("Messages in support").element().contains(document.activeElement)).toBe(true);
});
