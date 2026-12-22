import { defineSpec } from "../index.ts";

const action = (part: string, label: string, icon: string, pressable = false) =>
  `<button class="culmen-button culmen-icon-button culmen-message-actions__${part}" type="button" aria-label="${label}" data-variant="ghost" data-size="sm"${pressable ? ' aria-pressed="false"' : ""}><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#${icon}"></use></svg></span></button>`;

export default defineSpec({
  name: "MessageActions",
  category: "ai",
  status: "beta",
  summary:
    "The row of small icon buttons under an assistant message: copy it, ask for another answer, and rate it as helpful or not.",
  behavior: [
    "Each button is named by its label, and the copy icon turns to a check while the copy is announced.",
  ],
  parts: {
    root: { element: "div" },
    copy: { element: "button" },
    retry: { element: "button" },
    like: { element: "button" },
    dislike: { element: "button" },
    status: { element: "span" },
  },
  props: {
    liked: { type: "boolean", default: false },
    disliked: { type: "boolean", default: false },
  },
  markup: {
    html: `<div class="culmen-message-actions" role="group">${action("copy", "Copy", "copy")}${action("retry", "Retry", "refresh")}${action("like", "Helpful", "like", true)}${action("dislike", "Not helpful", "dislike", true)}<span class="culmen-message-actions__status" role="status"></span></div>`,
    slots: {},
    attributes: {
      liked: { on: ".culmen-message-actions__like", name: "aria-pressed" },
      disliked: { on: ".culmen-message-actions__dislike", name: "aria-pressed" },
    },
  },
  dataAttributes: [],
  cssVars: ["--culmen-message-actions-gap"],
  keyboard: { Tab: "move to the next action", "Enter or Space": "run the focused action" },
  a11y: { role: "group", wcag: ["1.1.1", "1.3.1", "2.1.1", "2.4.6", "2.5.8", "4.1.2", "4.1.3"] },
  useWhen: ["Offering copy, retry and feedback for one assistant message"],
  doNotUseWhen: [
    "Actions that apply to the whole conversation: put them in a toolbar or menu",
    "Asking why an answer was unhelpful: follow up with a form after dislike",
  ],
});
