import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "MessageFeed",
  category: "conversation",
  status: "beta",
  summary:
    "The messages of a long chat, between a person and an agent or in a channel of many people. It keeps only the messages near the view in the page and follows the newest one.",
  behavior: [
    "When older messages load above, new ones arrive below or a message changes its height, the message at the top of the view stays where it is.",
    "It opens at the newest message and follows new ones until the person scrolls away. The button that goes back shows an arrow, and beside it the number of messages that have arrived since. Its accessible name and tooltip say the same in words.",
    "The messages use the full width. Set `--culmen-conversation-max`, for example to 48rem, to keep them in a centered column.",
    "`time` gives each message a time, and a line with the day shows where a new day starts. `unreadFrom` marks the first message the person has not read.",
    "`onStartReached` runs when the person comes near the oldest message, so the app can load more. It runs once, and again after the oldest message has changed or `loading` has ended. An app leaves it out when there is nothing older. `loading` shows that more is on its way.",
    "`loadFailed` says that older messages did not load, in a line above the messages with a button to try again, which runs `onStartReached`. Until the app sets it back, scrolling asks for nothing, so a service that is down is not asked over and over. The line stays while the messages load again, so the button keeps the focus. Once they arrive, the focus moves to the messages.",
    "`jumpTo` brings a message to the view and marks it for a moment. A message that is not loaded yet is not asked for: the app loads it, and the jump happens when it arrives. `onJump` runs once the message is in view. An app that clears `jumpTo` there can jump to the same message again.",
    "`describe` says in words what a message is, and turns on two things. The arrow keys move from message to message, with Escape to go back from a control to its message. New messages are announced, and older ones or those scrolled to are not.",
    "Each message is announced once. While a response streams, `describe` returns undefined, and the message is announced whole when it has a description. `announce` set to false turns the announcements off, so give people that choice.",
    "A message that holds the focus stays in the page when it scrolls out of view.",
    "Messages out of view are not in the page, so the browser's find in page does not see them. Offer a search.",
    "Give `connection` the state of a connected run log: `live`, `catching-up` or `offline`. A line says so once it has lasted a second, so a short break shows nothing. It moves no focus and no message, and only going offline and coming back are announced.",
  ],
  parts: {
    root: { element: "div" },
    viewport: { element: "div" },
    content: { element: "div" },
    item: { element: "div" },
    divider: { element: "p" },
    day: { element: "span" },
    unread: { element: "span" },
    loading: { element: "div" },
    problem: { element: "div" },
    reason: { element: "p" },
    retry: { element: "button" },
    jump: { element: "button" },
  },
  props: {},
  data: {
    "aria-label": { type: "string", required: true, holds: "What the messages are about" },
    unreadFrom: { type: "string", holds: "The key of the first message the person has not read" },
    jumpTo: { type: "string", holds: "The key of the message to bring into view" },
    loading: { type: "boolean", holds: "Whether older messages are loading" },
    loadFailed: { type: "boolean", holds: "Whether older messages did not load" },
  },
  needsApp: true,
  spoken: {
    "Older messages did not load": {
      says: "messageFeed.loadFailed",
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-conversation culmen-message-feed"><div class="culmen-conversation__viewport" role="log" tabindex="0"><div class="culmen-conversation__content"></div></div><button class="culmen-button culmen-icon-button culmen-conversation__jump" type="button" hidden aria-label="Jump to latest" data-variant="outline" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#arrow-down"></use></svg></span></button></div>',
    slots: {},
    attributes: {},
    forward: ".culmen-conversation__viewport",
  },
  dataAttributes: [
    "data-scrolled-away",
    "data-key",
    "data-target",
    "data-kept",
    "data-count",
    "data-unread",
  ],
  cssVars: ["--culmen-message-feed-before", "--culmen-message-feed-after"],
  keyboard: {
    Tab: "focus the log, or with `describe` the message people were last at",
    "ArrowDown / ArrowUp":
      "scroll the log, or with `describe` move to the next or previous message",
    "Home / End": "go to the oldest or newest message",
    "PageDown / PageUp": "scroll by a page",
    Escape: "go from a control back to its message",
  },
  a11y: { role: "log", wcag: ["1.3.1", "2.1.1", "2.2.2", "2.4.3", "4.1.3"] },
  useWhen: [
    "People write to each other in a channel",
    "A chat runs to thousands of messages and Conversation with virtual is still too slow",
  ],
  doNotUseWhen: [
    "Most chats with an agent: use Conversation, which keeps every message in the page for find-in-page and screen readers",
  ],
});
