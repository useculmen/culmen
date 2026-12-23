import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "ConversationWindow",
  category: "conversation",
  status: "beta",
  summary:
    "A Conversation for very long chats that keeps only the messages near the view in the page, sizing the rest from measurements and an estimate, while following new output like Conversation.",
  parts: {
    root: { element: "div" },
    viewport: { element: "div" },
    content: { element: "div" },
    item: { element: "div" },
    jump: { element: "button" },
  },
  props: {},
  markup: {
    html: '<div class="culmen-conversation culmen-conversation-window"><div class="culmen-conversation__viewport" role="log" tabindex="0"><div class="culmen-conversation__content"></div></div><button class="culmen-conversation__jump" type="button" hidden></button></div>',
    slots: { jumpLabel: ".culmen-conversation__jump" },
    attributes: {},
    forward: ".culmen-conversation__viewport",
  },
  dataAttributes: ["data-scrolled-away"],
  cssVars: ["--culmen-conversation-window-before", "--culmen-conversation-window-after"],
  keyboard: {
    ArrowDown: "scroll the log when it has focus",
    ArrowUp: "scroll the log when it has focus",
    PageDown: "scroll the log by a page",
    End: "scroll to the newest message",
  },
  a11y: { role: "log", wcag: ["1.3.1", "2.1.1", "2.2.2", "2.4.3", "4.1.3"] },
  useWhen: ["A chat runs to thousands of messages and Conversation with virtual is still too slow"],
  doNotUseWhen: [
    "Most chats: use Conversation, which keeps every message in the page for find-in-page and screen readers",
  ],
});
