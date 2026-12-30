import { pressAction } from "../action-data.ts";
import { iconChoice } from "../icon-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Button",
  category: "actions",
  status: "beta",
  since: "0.1",
  summary: "Triggers an action on the current page. Use Link for navigation.",
  parts: { root: { element: "button" }, label: { element: "span" }, icon: { element: "svg" } },
  props: {
    variant: { type: ["solid", "outline", "ghost"], default: "solid" },
    size: { type: ["sm", "md", "lg"], default: "md" },
    type: { type: ["button", "submit", "reset"], default: "button" },
    loading: { type: "boolean", default: false },
    danger: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  data: {
    children: { type: "content", required: true, holds: "The label, naming the action" },
    startIcon: { ...iconChoice, holds: "An icon before the label" },
    endIcon: { ...iconChoice, holds: "An icon after the label, for a menu or a next step" },
  },
  actions: pressAction,
  other: {
    onClick: "Runs on each press, with the click event; a loading button ignores presses",
  },
  markup: {
    html: '<button class="culmen-button"><span class="culmen-button__label"></span></button>',
    slots: { children: ".culmen-button__label" },
    attributes: {
      variant: "data-variant",
      size: "data-size",
      type: "type",
      loading: ["data-loading", "aria-disabled"],
      danger: "data-danger",
      disabled: "disabled",
    },
  },
  dataAttributes: ["data-variant", "data-size", "data-loading", "data-danger"],
  cssVars: [
    "--culmen-button-bg",
    "--culmen-button-bg-hover",
    "--culmen-button-fg",
    "--culmen-button-border",
    "--culmen-button-height",
  ],
  keyboard: { Enter: "activate", Space: "activate" },
  a11y: { role: "button", wcag: ["1.4.3", "2.1.1", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["cta", "submit", "submit button"],
  useWhen: [
    "The user triggers an action on the current page, such as saving or submitting a form",
    "The action deletes or cannot be undone: set danger and name the action, such as Delete project",
    "An icon helps the label be recognized: pass startIcon, or endIcon for a menu or a next step",
  ],
  doNotUseWhen: [
    "Navigating to another URL: use Link, or ButtonLink when it has to look like a button",
    "Showing only an icon: use IconButton, which requires a label",
  ],
});
