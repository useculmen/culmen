import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Conversation",
  category: "conversation",
  status: "beta",
  since: "0.1",
  summary:
    "A scrolling log of messages that follows new output while the reader is at the end, and offers a jump back once they scroll away.",
  behavior: [
    "The messages sit in a centered column of at most `--culmen-conversation-max`, 48rem by default, so lines stay short enough to read. The log itself fills the space it gets, so it scrolls from anywhere in it. Set the variable to 100% to use the full width. It can sit on the conversation or on anything around it, so a prompt box can share it.",
    "The button that goes back to the newest message shows only an arrow. `jumpLabel` is its accessible name and its tooltip.",
    "Give `connection` the state of a connected run log: `live`, `catching-up` or `offline`. A line says so once it has lasted a second, so a short break shows nothing. It moves no focus and no message, and only going offline and coming back are announced.",
  ],
  parts: {
    root: { element: "div" },
    viewport: { element: "div" },
    content: { element: "div" },
    jump: { element: "button" },
  },
  props: {
    virtual: { type: "boolean", default: false },
  },
  data: {
    "aria-label": { type: "string", required: true, holds: "What the conversation is about" },
    children: { type: "components", holds: "The messages, oldest first" },
  },
  other: {
    jumpLabel:
      "Accessible name of the button that jumps to the newest message, Jump to latest by default",
    connection:
      "How the run log is connected, live by default; catching-up or offline shows a line once it has lasted a second",
  },
  spoken: {
    "A message is added or finishes streaming, unless it is from `user`": {
      says: {
        holds:
          "The author and the first sentences, then how many words are left. Buttons, tool calls and code are left out. At the level `full`, all of it",
      },
      priority: "next",
      level: "brief",
    },
  },
  markup: {
    html: '<div class="culmen-conversation"><div class="culmen-conversation__viewport" role="log" tabindex="0"><div class="culmen-conversation__content"></div></div><button class="culmen-button culmen-icon-button culmen-conversation__jump" type="button" hidden aria-label="Jump to latest" data-variant="outline" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#arrow-down"></use></svg></span></button></div>',
    slots: {},
    attributes: { virtual: "data-virtual" },
    forward: ".culmen-conversation__viewport",
  },
  dataAttributes: ["data-scrolled-away", "data-virtual"],
  cssVars: [
    "--culmen-conversation-gap",
    "--culmen-conversation-max",
    "--culmen-conversation-padding",
    "--culmen-conversation-turn-size",
  ],
  keyboard: {
    ArrowDown: "scroll the log when it has focus",
    ArrowUp: "scroll the log when it has focus",
    PageDown: "scroll the log by a page",
    End: "scroll to the newest message",
  },
  a11y: { role: "log", wcag: ["1.3.1", "2.1.1", "2.2.2", "2.4.3", "4.1.3"] },
  searchWords: ["chat", "chat window", "chat log", "chat transcript"],
  useWhen: [
    "Showing the messages of a chat between a person and an agent, newest at the end",
    "Set virtual for long chats: the browser skips layout and paint of messages out of view, which stay in the page for search and screen readers",
  ],
  doNotUseWhen: [
    "Showing an audit trail of agent actions: use ActivityLog",
    "Showing a single response without a conversation: use Message or Markdown on their own",
  ],
});
