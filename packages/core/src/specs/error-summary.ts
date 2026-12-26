import { errorIcon } from "@culmen/icons";
import { defineSpec } from "../spec.ts";

const item = (field: string, message: string) =>
  `<li class="culmen-error-summary__item"><a class="culmen-error-summary__link" href="#${field}">${message}</a></li>`;

export default defineSpec({
  name: "ErrorSummary",
  category: "forms",
  status: "beta",
  since: "0.3",
  summary:
    "Lists every error in a form at the top of it after a failed submit. Each error links to its field, and the summary takes focus when it appears so the errors are read out.",
  behavior: [
    "The summary takes focus once, when it appears. When a later submit fails while it is still on the page, move the focus to it again through its ref, so the new list is read out.",
  ],
  parts: {
    root: { element: "div" },
    icon: { element: "svg" },
    title: { element: "h2" },
    list: { element: "ul" },
    item: { element: "li" },
    link: { element: "a" },
  },
  props: {},
  other: {
    title: 'The heading of the summary; default "There is a problem"',
    errors:
      "The problems, each with a message and, to make it a link that focuses the field, the field's id",
    autoFocus: "Whether the summary takes focus when it first shows; default true",
  },
  markup: {
    html: `<div class="culmen-error-summary" role="alert" tabindex="-1" aria-labelledby="error-summary-title"><svg class="culmen-icon culmen-error-summary__icon" data-size="md" aria-hidden="true"><use href="#${errorIcon.name}"></use></svg><h2 class="culmen-error-summary__title" id="error-summary-title"></h2><ul class="culmen-error-summary__list">${item("email", "Enter an email address, like name@example.com")}${item("start", "Enter a start time")}<li class="culmen-error-summary__item">Your session ran out, so sign in again</li></ul></div>`,
    slots: { title: ".culmen-error-summary__title" },
    attributes: {},
  },
  dataAttributes: [],
  cssVars: [
    "--culmen-error-summary-bg",
    "--culmen-error-summary-border",
    "--culmen-error-summary-icon",
  ],
  keyboard: {
    Tab: "move through the links",
    Enter: "move focus to the field with the error",
  },
  a11y: {
    role: "alert",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "2.1.1",
      "2.4.3",
      "2.4.4",
      "2.4.7",
      "3.3.1",
      "3.3.3",
      "4.1.3",
    ],
  },
  searchWords: ["form errors", "validation summary", "form validation errors"],
  useWhen: [
    "A submitted form has errors: show the summary above the form and keep each error beside its field as well",
  ],
  doNotUseWhen: [
    "One field is checked as the user types: show the error in its Field",
    "A message that is not about form errors: use Alert",
  ],
});
