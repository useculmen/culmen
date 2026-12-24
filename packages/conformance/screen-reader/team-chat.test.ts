import { test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { enterFocusMode, open, press } = useScreenReader();

test("MessageFeed reads who wrote each message and moves between messages", async () => {
  await open(
    "blocks-team-channel--team-channel",
    '[role="log"] [role="group"][tabindex="0"]',
    "Omar Haddad",
    "Support has eleven open tickets",
  );
  await enterFocusMode();
  await press("ArrowUp", "Ada Lindqvist", "It waits longer after each attempt");
  await press("ArrowUp", "The upload retry is on staging");
  await press("ArrowDown", "It waits longer after each attempt");
});

test("MessageFeed reads a message that arrives while a person writes", async () => {
  await open(
    "blocks-team-channel--team-channel",
    '[role="textbox"], textarea',
    "Message launch",
    "edit",
  );
  await press("h");
  await press("i");
  await press("Enter", "You: hi");
});

test("Reactions says who reacted and whether you did", async () => {
  await open(
    "components-conversation-reactions--playground",
    "button",
    "Ada Reyes",
    "Ben Ito",
    "pressed",
  );
  await press("Enter", "not pressed");
  await press("Tab", "Docs assistant");
});

test("EmojiPicker reads the emoji a search finds", async () => {
  await open("components-forms-emojipicker--playground", "button", "button");
  await press("Enter", "edit");
  for (const letter of "rock") await press(letter);
  await press("e", "rocket");
  await press("Enter", "Add an emoji, button");
});
