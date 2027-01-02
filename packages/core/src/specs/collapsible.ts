import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Collapsible",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary: "One section whose trigger shows and hides its panel, closed until opened.",
  behavior: [
    "A closed panel stays in the page, so the browser's find in page and a link on the page to an id inside it open it, and a server sends its text. On a page that a server sent, this works once the script has started.",
    "The fields in a closed panel are checked and sent with their form, and the panel opens when one of its fields holds the form back. A call to checkValidity on the form opens it too, so read each field's validity instead to check without opening. Set hiddenUntilFound on the panel to false to draw it only once it opens, such as when its content is heavy or loads data. A disabled panel is never drawn until it is open.",
  ],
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
