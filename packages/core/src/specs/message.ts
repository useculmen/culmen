import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Message",
  category: "conversation",
  status: "beta",
  summary:
    "One message in a conversation, from the person or the agent, with its author named for assistive technology.",
  parts: {
    root: { element: "article" },
    author: { element: "span" },
    content: { element: "div" },
  },
  props: {
    from: { type: ["assistant", "user"], default: "assistant" },
    streaming: { type: "boolean", default: false },
  },
  markup: {
    html: '<article class="culmen-message"><span class="culmen-message__author"></span><div class="culmen-message__content"></div></article>',
    slots: { author: ".culmen-message__author", children: ".culmen-message__content" },
    attributes: {
      from: "data-from",
      streaming: ["data-streaming", "aria-busy"],
    },
  },
  dataAttributes: ["data-from", "data-streaming"],
  cssVars: ["--culmen-message-bg", "--culmen-message-fg", "--culmen-message-border"],
  keyboard: {},
  a11y: { role: "article", wcag: ["1.3.1", "1.4.3", "1.4.10", "4.1.3"] },
  useWhen: ["Showing one message of a chat between a person and an agent, inside a Conversation"],
  doNotUseWhen: [
    "Showing a system notice that nobody authored: use Alert",
    "Showing a tool run or an approval inside a message: put ToolCall or ApprovalRequest in the message content",
  ],
});
