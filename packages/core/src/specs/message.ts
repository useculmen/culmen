import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Message",
  category: "conversation",
  status: "beta",
  summary: "One message in a conversation, from the person who reads it, an agent or someone else.",
  behavior: [
    "The author is always named for assistive technology. It shows on the page when the message is from `person`, which stands for anyone in a chat between several people, agents included.",
    "Every message can carry a time, an edited mark, and the number of replies, which is a button that opens their thread when the app gives `onOpenReplies`. A time that is not a date is left out.",
    "A message on its way sets `status` to `sending`, and one that did not arrive sets it to `failed`. Both are said in words under the message, with the reason in `error` when the app knows one. A failed message has a button to try again when the app gives `onRetry`. Leave `status` out once the message has arrived.",
    "A message that goes on from the one before it, by the same author and shortly after, sets `continued`. Its picture, name and time are then hidden from view, and assistive technology still gets them.",
    "MessageActions in a message from `person` float over its top corner, so they take no room. On a phone or a tablet they sit under the text.",
  ],
  parts: {
    root: { element: "article" },
    author: { element: "span" },
    avatar: { element: "span" },
    time: { element: "time" },
    edited: { element: "span" },
    content: { element: "div" },
    replies: { element: "button" },
    status: { element: "div" },
    retry: { element: "button" },
  },
  props: {
    from: { type: ["assistant", "user", "person"], default: "assistant" },
    streaming: { type: "boolean", default: false },
    continued: { type: "boolean", default: false },
  },
  data: {
    author: { type: "string", required: true, holds: "Who wrote it" },
    avatar: { type: "component", holds: "The picture of the author" },
    time: { type: "string", holds: "When it was written, as an ISO date and time" },
    edited: { type: "boolean", holds: "Whether it was changed later" },
    children: { type: "components", holds: "What it says" },
  },
  other: {
    replies: "Number of replies in its thread, not shown when 0 or left out",
    onOpenReplies: "Makes the reply count a button and runs when it is pressed",
    status: "sending or failed, said under the message; left out once it has arrived",
    error: "Why it failed, shown in place of Not sent while status is failed",
    onRetry: "Adds Try again to a failed message and runs when it is pressed",
  },
  markup: {
    html: '<article class="culmen-message"><span class="culmen-message__author"></span><div class="culmen-message__content"></div></article>',
    slots: { author: ".culmen-message__author", children: ".culmen-message__content" },
    attributes: {
      from: "data-from",
      continued: "data-continued",
      streaming: ["data-streaming", "aria-busy"],
    },
  },
  dataAttributes: ["data-from", "data-streaming", "data-continued"],
  cssVars: [
    "--culmen-message-bg",
    "--culmen-message-fg",
    "--culmen-message-border",
    "--culmen-message-gutter",
  ],
  keyboard: {},
  a11y: { role: "article", wcag: ["1.3.1", "1.4.3", "1.4.10", "4.1.3"] },
  searchWords: ["chat bubble", "chat message"],
  useWhen: ["Showing one message of a chat, inside a Conversation or MessageFeed"],
  doNotUseWhen: [
    "Showing a system notice that nobody authored: use Alert",
    "Showing a tool run or an approval inside a message: put ToolCall or ApprovalRequest in the message content",
  ],
});
