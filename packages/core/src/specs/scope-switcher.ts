import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ScopeSwitcher",
  category: "navigation",
  status: "beta",
  since: "0.5",
  summary:
    "A button that shows the organization, team, project or workspace a person is in, and opens a list to switch to another. Use one for each level.",
  behavior: [
    "The list starts with a search field when there are more than seven scopes. It matches the name, the description and the group. A name with letters left out is found from three letters, and an exact match or one at the start comes first.",
    "Give scopes a `group` to list two levels at once, such as teams under their organization.",
    "When one level depends on another, pass the lower switcher the scopes of the level above and set its value again. A value that is not among the scopes shows as no choice.",
    "At size `lg` the button fills its container and shows the description. In a sidebar collapsed to icons, only the logo shows.",
    "With `compact` only the arrows show. Pass it to the `switcher` of a Breadcrumb item, so that the name stays a link to the level.",
    "With `onCreate` the list ends with a choice that creates a scope. A search hides it, so that Enter after a mistyped name never creates one.",
    "The list loads when the pointer or focus first reaches the button.",
  ],
  parts: {
    root: { element: "button" },
    label: { element: "span" },
    logo: { element: "span" },
    text: { element: "span" },
    name: { element: "span" },
    description: { element: "span" },
    content: { element: "div" },
    item: { element: "div" },
    separator: { element: "div" },
    create: { element: "div" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    compact: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  data: {
    label: {
      type: "string",
      required: true,
      holds: "The level it switches, such as Organization or Project",
    },
    scopes: {
      type: "list",
      required: true,
      of: {
        value: { type: "string", required: true, holds: "The value the scope stands for" },
        label: { type: "string", required: true, holds: "The name of the scope" },
        description: { type: "string", holds: "A plan, a role or a number of members" },
        image: {
          type: "url",
          loads: "image",
          holds: "The address of a logo. Without one, the initials of the name show",
        },
        group: { type: "string", holds: "The heading the scope sits under" },
        disabled: { type: "boolean", holds: "Whether the scope cannot be chosen" },
      },
      holds: "The scopes of this level, in order",
    },
    createLabel: { type: "string", holds: "What the choice that creates a scope says" },
  },
  state: {
    value: { type: "string | null", holds: "The value of the current scope" },
  },
  needsApp: true,
  other: {
    onCreate: "Runs when the create row at the end of the list is chosen; adds that row",
  },
  markup: {
    html: '<button class="culmen-scope-switcher" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="culmen-scope-switcher__label">Organization:</span><span class="culmen-avatar culmen-scope-switcher__logo" data-size="sm" aria-hidden="true"><span class="culmen-avatar__fallback">AI</span></span><span class="culmen-scope-switcher__text"><span class="culmen-scope-switcher__name">Acme Inc</span><span class="culmen-scope-switcher__description">Enterprise</span></span></button>',
    slots: {},
    attributes: { size: "data-size", compact: "data-compact", disabled: "disabled" },
  },
  dataAttributes: [
    "data-size",
    "data-compact",
    "data-highlighted",
    "data-selected",
    "data-disabled",
  ],
  cssVars: ["--culmen-scope-switcher-height"],
  keyboard: {
    "Enter / Space": "open the list, or choose the highlighted scope",
    "ArrowDown / ArrowUp": "open the list, or highlight the next or previous scope",
    "Home / End": "highlight the first or last scope",
    Escape: "close the list and return to the button",
    "Printable characters": "search, or highlight the next scope that starts with the typed text",
  },
  a11y: {
    role: "button",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.3", "2.4.7", "2.5.3", "2.5.8", "4.1.2"],
  },
  searchWords: [
    "org switcher",
    "workspace switcher",
    "team switcher",
    "account switcher",
    "project switcher",
  ],
  useWhen: [
    "People belong to several organizations, teams, projects or workspaces, and everything on the screen depends on which one is current",
    "A path such as organization, team and project in the header, where each level can be switched: put one in each Breadcrumb item",
  ],
  doNotUseWhen: [
    "There is only one scope and no way to create another: show its name as text",
    "Choosing a value in a form: use Select",
    "Switching between views of the same data: use Tabs or SegmentedControl",
    "Jumping to any place in the app by name: use CommandPalette",
  ],
});
