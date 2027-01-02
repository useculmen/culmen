import { defineSpec } from "../spec.ts";
import { permissionDecisions } from "../permission-rules.ts";

const icon = (name: string, className = "") =>
  `<svg class="culmen-icon${className}" data-size="sm" aria-hidden="true"><use href="#${name}"></use></svg>`;

const choices =
  '<option value="allow">Allow</option><option value="ask">Ask first</option><option value="deny">Never</option>';

export default defineSpec({
  name: "PermissionRules",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Lists what an agent may do by itself, what it has to ask for and what it may never do, and lets the person change each rule.",
  behavior: [
    "The list follows `items` only. `onDecisionChange` and `onRemove` tell the app, which changes the items. A change can be refused with `details.cancel()`.",
    "A rule with `setBy` comes from someone else, such as a company. It says so, and can be neither changed nor removed.",
    "The app decides which rule counts when several fit an action. Show the rules in that order.",
    "The remove button shows on hover and on keyboard focus, and always where nothing hovers. After a removal, focus moves to the next rule that the person can change, or to the title when there is none.",
  ],
  parts: {
    root: { element: "section" },
    title: { element: "p" },
    empty: { element: "p" },
    list: { element: "ul" },
    item: { element: "li" },
    icon: { element: "svg" },
    rule: { element: "span" },
    description: { element: "span" },
    decision: { element: "div" },
    fixed: { element: "span" },
    remove: { element: "button" },
  },
  props: {},
  needsApp: true,
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "What tells the rule apart" },
        title: { type: "string", required: true, holds: "What the rule is about" },
        description: { type: "string", holds: "Where it counts or what it covers" },
        decision: {
          type: "option",
          options: permissionDecisions,
          required: true,
          holds: "Whether the agent may do it, has to ask or may not",
        },
        setBy: { type: "string", holds: "Who set a rule that the person cannot change" },
      },
      holds: "The rules, in the order in which they count",
    },
    title: { type: "string", holds: "The heading, in place of the usual one" },
  },
  other: {
    onDecisionChange:
      "Lets the person change a rule that has no setBy, and runs with its id and the decision picked; the app updates items",
    onRemove:
      "Adds a remove button to each rule that has no setBy and runs when it is pressed, with its id; the app updates items",
  },
  markup: {
    html: `<section class="culmen-permission-rules" aria-labelledby="title"><p class="culmen-permission-rules__title" id="title" tabindex="-1">What the agent may do</p><ul class="culmen-permission-rules__list" role="list"><li class="culmen-permission-rules__item" data-decision="ask">${icon("pending", " culmen-permission-rules__icon")}<span class="culmen-permission-rules__rule">Send email</span><span class="culmen-permission-rules__description" id="mail-description">To people outside the company</span><div class="culmen-native-select culmen-permission-rules__decision" data-size="sm" data-choices="Allow&#10;Ask first&#10;Never"><select class="culmen-native-select__input" aria-label="Send email" aria-describedby="mail-description">${choices}</select></div><button aria-label="Remove the rule: Send email" aria-describedby="mail-description" type="button" class="culmen-button culmen-icon-button culmen-permission-rules__remove" data-variant="ghost" data-size="sm"><span class="culmen-button__label">${icon("close")}</span></button></li><li class="culmen-permission-rules__item" data-decision="deny">${icon("rejection", " culmen-permission-rules__icon")}<span class="culmen-permission-rules__rule">Delete invoices</span><span class="culmen-permission-rules__description" id="delete-description">Set by Finance</span><span class="culmen-permission-rules__fixed">Never</span></li></ul></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-decision"],
  cssVars: ["--culmen-permission-rules-gap"],
  keyboard: { Tab: "reach the choice and the remove button of each rule" },
  a11y: {
    role: "region",
    wcag: ["1.3.1", "1.4.1", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["allowlist", "agent permissions"],
  useWhen: [
    "A person decides once what an agent may do, so that it asks less often",
    "Showing and undoing the lasting answers a person gave in ApprovalRequest",
  ],
  doNotUseWhen: [
    "Asking about one action now: use ApprovalRequest",
    "Rights of people, such as roles in a team: use AccessList",
  ],
});
