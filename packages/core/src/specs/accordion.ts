import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Accordion",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary:
    "A stack of sections, each a heading whose button shows and hides its panel, with one or several open at once.",
  behavior: [
    "Accordion draws its sections from items. Compose the parts for any other layout, such as another heading level.",
    "A closed section stays in the page, so the browser's find in page and a link on the page to an id inside it open it, and a server sends its text. On a page that a server sent, this works once the script has started.",
    "The fields in a closed section are checked and sent with their form, and a section opens when one of its fields holds the form back. A call to checkValidity on the form opens it too, so read each field's validity instead to check without opening. Set hiddenUntilFound to false to draw a section only once it opens, such as when its content is heavy or loads data. A disabled section is never drawn until it is open.",
  ],
  parts: {
    root: { element: "div" },
    item: { element: "div" },
    header: { element: "h3" },
    trigger: { element: "button" },
    panel: { element: "div" },
  },
  props: {},
  state: {
    value: { type: "string[]", holds: "The values of the open items" },
  },
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        value: { type: "string", required: true, holds: "What the section is called in value" },
        label: { type: "content", required: true, holds: "What its button says" },
        content: { type: "components", required: true, holds: "What its panel shows" },
        disabled: { type: "boolean", holds: "Whether the section cannot be opened" },
      },
      holds: "The sections",
    },
    multiple: { type: "boolean", holds: "Whether several sections can be open at once" },
  },
  markup: {
    html: '<div class="culmen-accordion"><div class="culmen-accordion__item" data-open><h3 class="culmen-accordion__header" data-open><button class="culmen-accordion__trigger" id="shipping-trigger" type="button" aria-expanded="true" data-open>When will my order ship?</button></h3><div class="culmen-accordion__panel" role="region" id="shipping-panel" aria-labelledby="shipping-trigger" data-open>Orders ship within two business days.</div></div><div class="culmen-accordion__item" data-closed><h3 class="culmen-accordion__header" data-closed><button class="culmen-accordion__trigger" id="returns-trigger" type="button" aria-expanded="false" data-closed>Can I return an item?</button></h3><div class="culmen-accordion__panel" id="returns-panel" hidden="until-found" data-closed>Yes, within 30 days.</div></div><div class="culmen-accordion__item" data-closed data-disabled><h3 class="culmen-accordion__header" data-closed data-disabled><button class="culmen-accordion__trigger" id="gifts-trigger" type="button" aria-expanded="false" aria-disabled="true" data-closed data-disabled>Do you wrap gifts?</button></h3></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-open", "data-closed", "data-disabled"],
  cssVars: ["--culmen-accordion-rule", "--culmen-accordion-trigger-padding"],
  keyboard: {
    Enter: "toggle the focused section",
    Space: "toggle the focused section",
    Tab: "next trigger or panel content",
  },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.11", "2.1.1", "2.4.6", "2.4.7", "4.1.2"] },
  searchWords: ["faq", "expandable sections"],
  useWhen: [
    "Questions and answers or settings groups that the user reads one at a time",
    "Long content on a small screen, split into labelled sections",
  ],
  doNotUseWhen: [
    "One section on its own: use Collapsible",
    "Peer views where exactly one shows: use Tabs",
    "Content the user needs to compare side by side: show it all",
  ],
});
