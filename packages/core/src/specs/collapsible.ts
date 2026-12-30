import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Collapsible",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary: "One section whose trigger shows and hides its panel, closed until opened.",
  parts: {
    root: { element: "div" },
    trigger: { element: "button" },
    panel: { element: "div" },
  },
  props: {
    disabled: { type: "boolean", default: false },
  },
  state: {
    open: { type: "boolean", holds: "Whether the panel is open" },
  },
  markup: {
    html: '<div class="culmen-collapsible" data-open><button class="culmen-collapsible__trigger" type="button" id="trigger" aria-expanded="true" aria-controls="panel" data-open>Shipping details</button><div class="culmen-collapsible__panel" id="panel" data-open>Orders ship within two business days.</div></div>',
    slots: {},
    attributes: {
      disabled: [
        "data-disabled",
        { on: ".culmen-collapsible__trigger", name: "aria-disabled" },
        { on: ".culmen-collapsible__trigger", name: "data-disabled" },
        { on: ".culmen-collapsible__panel", name: "data-disabled" },
      ],
    },
  },
  dataAttributes: ["data-open", "data-closed", "data-disabled"],
  cssVars: ["--culmen-collapsible-gap", "--culmen-collapsible-trigger-height"],
  keyboard: { Enter: "toggle the panel", Space: "toggle the panel" },
  a11y: { role: "button", wcag: ["1.3.1", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["disclosure", "expander", "show more", "details", "expandable section"],
  useWhen: [
    "Hiding one optional section until the user asks for it, such as advanced settings",
    "Collapsing a group in a sidebar or a long form",
  ],
  doNotUseWhen: [
    "Several related sections where opening one may close the others: use Accordion",
    "Content that floats over the page: use Popover",
    "Switching between peer views: use Tabs",
  ],
});
