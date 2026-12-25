import { defineSpec } from "../spec.ts";

const action = (part: string, label: string, icon: string, pressable = false) =>
  `<button class="culmen-button culmen-icon-button culmen-message-actions__${part}" type="button" aria-label="${label}" data-variant="ghost" data-size="sm"${pressable ? ' aria-pressed="false"' : ""}><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#${icon}"></use></svg></span></button>`;

export default defineSpec({
  name: "MessageActions",
  category: "conversation",
  status: "beta",
  since: "0.2",
  summary:
    "The row of small icon buttons under a message: copy it, ask for another response, rate it as helpful or not, and the app's own actions, such as edit, pin or read aloud.",
  behavior: [
    "Each action shows only when the app handles it: `copyText`, `onRetry`, `onFeedback` and its own `actions`.",
    "By default the row appears while the pointer is over the element that holds it, while focus is inside, or once the message is rated. Its place stays reserved, so nothing moves. On a phone or a tablet it is always shown. On a laptop with a touch screen a tap on the message shows it. Keep it shown under the newest response with `visibility`.",
    "Each button is named by its label, and the copy icon turns to a check while the copy is announced.",
    "A browser that refuses to copy leaves an error icon on Copy, and the component says Not copied.",
  ],
  parts: {
    root: { element: "div" },
    copy: { element: "button" },
    retry: { element: "button" },
    like: { element: "button" },
    dislike: { element: "button" },
    action: { element: "button" },
    status: { element: "span" },
  },
  props: {
    visibility: { type: ["hover", "always"], default: "hover" },
    liked: { type: "boolean", default: false },
    disliked: { type: "boolean", default: false },
  },
  data: {
    "aria-label": { type: "string", required: true, holds: "Which message the actions are for" },
    copyText: {
      type: "string",
      holds: "The text that Copy puts on the clipboard. Without it there is no Copy",
    },
  },
  other: {
    onRetry: "Adds the Retry button and runs when it is pressed, to ask for another response",
    onFeedback:
      "Adds the two rating buttons and runs with like or dislike, or null when the person takes the rating back; set liked or disliked to show it",
    actions: "The app's own buttons after the others, each with an icon, a label and onSelect",
    copyLabel: "Accessible name of the Copy button, Copy by default",
    copiedLabel: "What is said once the text has been copied, Copied by default",
    retryLabel: "Accessible name of the Retry button, Retry by default",
    likeLabel: "Accessible name of the like button, Helpful by default",
    dislikeLabel: "Accessible name of the dislike button, Not helpful by default",
  },
  needsApp: true,
  spoken: {
    "The message is copied": { says: "messageActions.copied", priority: "next", level: "quiet" },
    "The browser refuses to copy": { says: "copyButton.failed", priority: "now", level: "quiet" },
  },
  markup: {
    html: `<div class="culmen-message-actions" role="group">${action("copy", "Copy", "copy")}${action("retry", "Retry", "refresh")}${action("like", "Helpful", "like", true)}${action("dislike", "Not helpful", "dislike", true)}<span class="culmen-message-actions__status" role="status"></span></div>`,
    slots: {},
    attributes: {
      visibility: "data-visibility",
      liked: { on: ".culmen-message-actions__like", name: "aria-pressed" },
      disliked: { on: ".culmen-message-actions__dislike", name: "aria-pressed" },
    },
  },
  dataAttributes: ["data-visibility"],
  cssVars: ["--culmen-message-actions-gap"],
  keyboard: { Tab: "move to the next action", "Enter or Space": "run the focused action" },
  a11y: { role: "group", wcag: ["1.1.1", "1.3.1", "2.1.1", "2.4.6", "2.5.8", "4.1.2", "4.1.3"] },
  searchWords: ["copy response", "thumbs up", "regenerate"],
  useWhen: ["Offering copy, retry, feedback and a few more actions for one message"],
  doNotUseWhen: [
    "More than three actions of your own: put the rest in a Menu",
    "Answering a message with an emoji: use Reactions",
    "Actions that apply to the whole conversation: put them in a toolbar or menu",
    "Asking why a response was unhelpful: follow up with a form after dislike",
  ],
});
