import { pressAction } from "../action-data.ts";
import { iconChoice } from "../icon-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "IconButton",
  category: "actions",
  status: "beta",
  since: "0.2",
  summary: "A square button that shows only an icon and always carries an accessible name.",
  parts: {
    root: { element: "button" },
    label: { element: "span" },
    icon: { element: "svg" },
  },
  props: {
    variant: { type: ["solid", "outline", "ghost"], default: "ghost" },
    size: { type: ["sm", "md", "lg"], default: "md" },
    loading: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  data: {
    icon: { ...iconChoice, required: true, holds: "The icon, with one well-known meaning" },
    "aria-label": { type: "string", required: true, holds: "The name of the action" },
    tooltip: { type: "string", holds: "Shown on hover and focus instead of the name" },
  },
  actions: pressAction,
  markup: {
    html: '<button class="culmen-button culmen-icon-button" type="button"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use></use></svg></span></button>',
    slots: {},
    attributes: {
      variant: "data-variant",
      size: "data-size",
      loading: ["data-loading", "aria-disabled"],
      disabled: "disabled",
    },
  },
  dataAttributes: ["data-variant", "data-size", "data-loading"],
  cssVars: ["--culmen-button-height"],
  keyboard: { Enter: "activate", Space: "activate" },
  a11y: { role: "button", wcag: ["1.1.1", "2.1.1", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["round button", "toolbar button"],
  useWhen: ["A well-known action in a tight space, such as Close, Search or Copy"],
  doNotUseWhen: [
    "The icon's meaning is not obvious on its own: use Button with text",
    "Navigating to another URL: use Link",
  ],
});
