import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press, change, hear } = useScreenReader();

const launcher = ".culmen-chat-widget__launcher";

test("ChatWidget says how many messages are unread, and when another one arrives", async () => {
  await open(
    "components-conversation-chatwidget--closed",
    launcher,
    "Ask Northwind, 2 unread messages",
    "button",
  );
  await change("another message", { unread: 3 }, "Ask Northwind, 3 unread messages");
});

test("ChatWidget reads its name and the field when it opens, and gives the focus back", async () => {
  await open("components-conversation-chatwidget--closed", launcher, "Ask Northwind");
  await press("Enter", "Ask Northwind", "dialog", "Your question", "edit");
  await press("Escape");
  await press("Escape", "Ask Northwind", "button");
});

test("ChatWidget reads its greeting as a button", async () => {
  await open(
    "components-conversation-chatwidget--greeting",
    ".culmen-chat-widget__greeting-text",
    "Need help choosing a plan? Ask me anything.",
    "button",
  );
  await press("Tab", "Dismiss", "button");
  await press("Enter", "Help", "button");
});

test("Support chat reads an answer once, when it is complete", async () => {
  await open("blocks-support-chat--support-chat-home", ".culmen-suggestions button", "address");
  const heard = await hear("Enter", 8);
  expect(heard.split("The delivery day stays the same").length - 1).toBe(1);
});
