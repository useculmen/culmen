import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Conversation",
  tier: "ai",
  status: "beta",
  summary:
    "A scrolling log of messages that follows new output while the reader is at the end, and offers a jump back once they scroll away.",
  parts: {
    root: { element: "div" },
    viewport: { element: "div" },
    content: { element: "div" },
    jump: { element: "button" },
  },
  props: {},
  markup: {
    html: '<div class="culmen-conversation"><div class="culmen-conversation__viewport" role="log" tabindex="0"><div class="culmen-conversation__content"></div></div><button class="culmen-conversation__jump" type="button" hidden></button></div>',
    slots: { jumpLabel: ".culmen-conversation__jump" },
    attributes: {},
    forward: ".culmen-conversation__viewport",
  },
  dataAttributes: ["data-scrolled-away"],
  cssVars: ["--culmen-conversation-gap", "--culmen-conversation-padding"],
  keyboard: {
    ArrowDown: "scroll the log when it has focus",
    ArrowUp: "scroll the log when it has focus",
    PageDown: "scroll the log by a page",
    End: "scroll to the newest message",
  },
  a11y: { role: "log", wcag: ["1.3.1", "2.1.1", "2.2.2", "2.4.3", "4.1.3"] },
  useWhen: ["Showing the turns of a chat between a person and an assistant, newest at the end"],
  doNotUseWhen: [
    "Showing an audit trail of agent actions: use ActivityLog",
    "Showing a single answer without a thread: use Message or Markdown on their own",
  ],
});
