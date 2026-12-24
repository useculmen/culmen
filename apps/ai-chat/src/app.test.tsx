import "@culmen/tokens/theme.css";
import "./app.css";
import { render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";
import type { AskModel } from "./models/models.ts";
import { askSampleModel } from "./models/sample-models.ts";

let dispose: (() => void) | undefined;

const address = location.href;

const close = () => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
};

const askUntilStopped: AskModel = async function* (request) {
  if (!JSON.stringify(request.messages.at(-1)).includes("retry")) {
    yield* askSampleModel(request);
    return;
  }
  yield [{ type: "text", id: "text", text: "The first half", streaming: true }];
  await new Promise((_, reject) => {
    request.signal.addEventListener("abort", () => reject(request.signal.reason));
  });
};

const open = (search = "", ask?: AskModel) => {
  close();
  history.replaceState(null, "", search || location.pathname);
  dispose = render(
    () => <App {...(ask && { ask })} />,
    document.body.appendChild(document.createElement("div")),
  );
};

const prompt = page.getByRole("textbox", { name: "Message the chosen models" });

const send = async (text: string) => {
  await prompt.fill(text);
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
  ["a new chat", "", "New chat"],
  ["one response", "?chat=balcony", "Plants for a dark balcony"],
  ["two responses", "?chat=export-name", "A name for the export feature"],
] as const)("%s fits a desktop and a phone in both modes", async ([, search, heading]) => {
  open(search);
  await expect.element(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  expect(await screenProblems()).toEqual([]);
});

test("two models answer one prompt, and the chat is there after a reload", async () => {
  open();
  await page.getByRole("button", { name: /^Models/ }).click();
  await page.getByRole("option", { name: /Small/ }).click();
  await userEvent.keyboard("{Escape}");
  await send("Name the export feature");
  await expect.element(page.getByText(/People already look for that word/)).toBeVisible();
  await expect.element(page.getByRole("group", { name: "Small", exact: true })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Stop" })).not.toBeInTheDocument();
  open(location.search);
  await expect.element(page.getByText(/People already look for that word/)).toBeVisible();
});

test("an edited prompt keeps the earlier version", async () => {
  open("?chat=balcony");
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("textbox", { name: "Edit your prompt" }).fill("Plan my balcony");
  await page.getByRole("button", { name: "Send again" }).click();
  await expect.element(page.getByText("Version 2 of 2")).toBeInTheDocument();
  await page.getByRole("button", { name: "Previous version" }).click();
  await expect.element(page.getByText(/^Ferns, hostas and ivy/)).toBeVisible();
});

test("a stopped response keeps its text and says that it was stopped", async () => {
  open("", askUntilStopped);
  await send("Write a retry function");
  await expect.element(page.getByText("The first half")).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect.element(page.getByText("This response was stopped.")).toBeVisible();
  await expect.element(page.getByText("The first half")).toBeVisible();
});

test("a deleted chat comes back with Undo", async () => {
  open("?chat=balcony");
  await page.getByRole("button", { name: "Actions for Plants for a dark balcony" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "New chat" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.element(page.getByText(/^Ferns, hostas and ivy/)).toBeVisible();
});

test("choosing a chat in the palette moves the focus to the prompt", async () => {
  open("?chat=balcony");
  await userEvent.keyboard("{Control>}k{/Control}");
  await page.getByRole("option", { name: "New chat" }).click();
  await expect
    .poll(() => document.activeElement?.closest(".composer")?.contains(document.activeElement))
    .toBe(true);
});

test("a prompt queued with a file sends both once the response is done", async () => {
  open("?chat=balcony");
  await send("Plan a day");
  await page
    .elementLocator(document.querySelector<HTMLInputElement>('input[type="file"]')!)
    .upload(new File(["Water twice a week"], "notes.txt", { type: "text/plain" }));
  await send("Read this");
  await expect.element(page.getByText(/^I got notes\.txt\./)).toBeVisible();
  await expect.element(page.getByRole("list", { name: "Files in your prompt" })).toBeVisible();
});

test("stopping a response holds the queue until the person sends it", async () => {
  open("?chat=balcony", askUntilStopped);
  await send("Write a retry function");
  await send("Plan a day");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect.element(page.getByText("This response was stopped.")).toBeVisible();
  await page.getByRole("button", { name: /^Send now: Plan a day/ }).click();
  await expect.element(page.getByText("Morning: decide the one thing to finish.")).toBeVisible();
});

test("a chat from another tab shows here and is not lost", async () => {
  open("?chat=balcony");
  await page.getByRole("button", { name: "Helpful", exact: true }).click();
  const saved = JSON.parse(localStorage.getItem("ai-chat")!);
  const added = { ...saved[1], id: "other", title: "From another tab" };
  localStorage.setItem("ai-chat", JSON.stringify([added, ...saved]));
  await page.getByRole("button", { name: "Not helpful" }).click();
  expect(localStorage.getItem("ai-chat")).toContain("From another tab");
  dispatchEvent(new StorageEvent("storage", { key: "ai-chat" }));
  await expect.element(page.getByRole("link", { name: "From another tab" })).toBeVisible();
});

test("going back while renaming leaves the other chat's title alone", async () => {
  open("?chat=balcony");
  await page.getByRole("link", { name: "Retry a failed upload" }).click();
  await page.getByRole("button", { name: "Actions for Retry a failed upload" }).click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await page.getByRole("textbox", { name: "chat title" }).fill("Uploads");
  history.back();
  await expect
    .element(page.getByRole("heading", { level: 1, name: "Plants for a dark balcony" }))
    .toBeVisible();
  await expect.element(page.getByRole("textbox", { name: "chat title" })).not.toBeInTheDocument();
});

test("a chat can be renamed and deleted on a phone", async () => {
  await page.viewport(360, 640);
  open("?chat=balcony");
  const sidebar = page.getByRole("button", { name: /sidebar/i }).first();
  await sidebar.click();
  await page.getByRole("button", { name: "Actions for Plants for a dark balcony" }).click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await expect.element(page.getByRole("textbox", { name: "chat title" })).toHaveFocus();
  await userEvent.keyboard("{Control>}a{/Control}Ferns{Enter}");
  await expect.element(page.getByRole("heading", { level: 1, name: "Ferns" })).toBeVisible();
  await sidebar.click();
  await page.getByRole("button", { name: "Actions for Ferns" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect.element(prompt).toHaveFocus();
  await expect.element(page.getByRole("button", { name: "Undo" })).toBeVisible();
  await sidebar.click();
  await expect.element(page.getByRole("link", { name: "New chat" })).toBeVisible();
});

test("a prompt that starts like a file address is saved whole", async () => {
  open();
  await send("blob: what does it mean?");
  await expect.element(page.getByText(/^This is a sample response/)).toBeVisible();
  open(location.search);
  await expect
    .element(page.getByRole("heading", { level: 1, name: "blob: what does it mean?" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("article").getByText("blob: what does it mean?"))
    .toBeVisible();
});
