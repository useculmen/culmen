import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Tabs",
  category: "navigation",
  status: "beta",
  since: "0.1",
  summary: "Peer views that share one space, with one tab selected and only its panel shown.",
  behavior: [
    "Set hiddenUntilFound to let the browser's find in page search the tabs that are not selected and select the one with a match. Every panel is then drawn from the start.",
    "Tabs draws whole tabs from its label and items. Compose the parts for any other layout.",
    "Tabs that do not fit scroll sideways, and the edge fades where more are waiting. A tab that is selected scrolls into view.",
    "A closable tab shows a close mark on hover, focus and touch screens. The app removes the tab when it hears onCloseItem, and the tab beside it is selected in its place. A screen reader on a touch screen cannot reach the mark, so offer another way to close, such as a menu.",
  ],
  parts: {
    root: { element: "div" },
    list: { element: "div" },
    tab: { element: "button" },
    close: { element: "span" },
    panel: { element: "div" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
    activation: { type: ["automatic", "manual"], default: "automatic" },
  },
  data: {
    label: {
      type: "string",
      required: true,
      holds: "What the tabs choose between, for screen readers",
    },
    items: {
      type: "list",
      required: true,
      of: {
        value: { type: "string", required: true, holds: "What the tab is called in value" },
        label: { type: "content", required: true, holds: "What the tab says" },
        content: { type: "components", required: true, holds: "What its panel shows" },
        disabled: { type: "boolean", holds: "Whether the tab cannot be selected" },
      },
      holds: "The tabs",
    },
  },
  state: {
    value: { type: "string | null", holds: "The value of the selected tab" },
  },
  other: {
    onCloseItem:
      "Runs with the value of a closable tab when it is closed; the app removes its item",
    onClose: "Runs when the tab is closed; makes the tab closable, and the app removes it",
  },
  markup: {
    html: '<div class="culmen-tabs"><div class="culmen-tabs__list" role="tablist" aria-label="Settings"><button class="culmen-tabs__tab" role="tab" type="button" id="account-tab" aria-controls="account-panel" aria-selected="true" tabindex="0" data-selected>Account</button><button class="culmen-tabs__tab" role="tab" type="button" id="password-tab" aria-selected="false" tabindex="-1">Password</button><button class="culmen-tabs__tab" role="tab" type="button" id="billing-tab" aria-selected="false" aria-disabled="true" tabindex="-1" data-disabled>Billing</button></div><div class="culmen-tabs__panel" role="tabpanel" id="account-panel" aria-labelledby="account-tab" tabindex="0" data-selected>Manage your profile.</div></div>',
    slots: {},
    attributes: { orientation: "data-orientation" },
  },
  dataAttributes: ["data-orientation", "data-selected", "data-disabled"],
  cssVars: ["--culmen-tabs-indicator", "--culmen-tabs-rule", "--culmen-tabs-height"],
  keyboard: {
    ArrowRight: "next tab in a horizontal list",
    ArrowLeft: "previous tab in a horizontal list",
    ArrowDown: "next tab in a vertical list",
    ArrowUp: "previous tab in a vertical list",
    Home: "first tab",
    End: "last tab",
    Enter: "select the focused tab when activation is manual",
    Delete: "close the focused tab when it is closable",
    Space: "select the focused tab when activation is manual",
  },
  a11y: { role: "tablist", wcag: ["1.3.1", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["tab bar", "tab panel"],
  useWhen: [
    "Switching between peer views of the same subject in one place, such as a preview and its source",
  ],
  doNotUseWhen: [
    "Moving between pages or URLs: use links in navigation",
    "Steps that must happen in order: use Stepper",
    "Showing several sections at once: use Accordion",
  ],
});
