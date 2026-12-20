import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Button",
  category: "actions",
  status: "beta",
  summary: "Triggers an action on the current page. Use Link for navigation.",
  parts: { root: { element: "button" }, label: { element: "span" } },
  props: {
    variant: { type: ["solid", "outline", "ghost"], default: "solid" },
    size: { type: ["sm", "md", "lg"], default: "md" },
    type: { type: ["button", "submit", "reset"], default: "button" },
    loading: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  markup: {
    html: '<button class="culmen-button"><span class="culmen-button__label"></span></button>',
    slots: { children: ".culmen-button__label" },
    attributes: {
      variant: "data-variant",
      size: "data-size",
      type: "type",
      loading: ["data-loading", "aria-disabled"],
      disabled: "disabled",
    },
  },
  dataAttributes: ["data-variant", "data-size", "data-loading"],
  cssVars: [
    "--culmen-button-bg",
    "--culmen-button-bg-hover",
    "--culmen-button-fg",
    "--culmen-button-border",
    "--culmen-button-height",
  ],
  keyboard: { Enter: "activate", Space: "activate" },
  a11y: { role: "button", wcag: ["1.4.3", "2.1.1", "2.4.7", "2.5.8", "4.1.2"] },
  useWhen: ["The user triggers an action on the current page, such as saving or submitting a form"],
  doNotUseWhen: [
    "Navigating to another URL: use Link",
    "Showing only an icon: use IconButton, which requires a label",
  ],
});
