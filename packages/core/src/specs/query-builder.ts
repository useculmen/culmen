import { gridActions } from "../engines/grid/actions.ts";
import { filterFieldsData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const match = {
  type: "option",
  options: ["all", "any"],
  required: true,
  holds: "Whether all of its rules must match, or any one of them",
} as const;

const conditions = { ...gridActions.filter.inputs.filters, holds: "The conditions" } as const;

export default defineSpec({
  name: "QueryBuilder",
  category: "data-display",
  status: "beta",
  since: "0.5",
  summary:
    "An editor for conditions that match all together or any one, with groups inside groups. Its value filters a DataGrid, DataTable or PivotTable.",
  behavior: [
    "It fills the width of its container and lays out its rows by that width. Put it in a container that has a width of its own, not one that shrinks to fit its content.",
    "Pass the value on as `filters={[value]}`. A server can read the same value from the query of its source.",
    "A condition without its value, and a group without a finished condition, are ignored, so results do not vanish while someone types.",
    "Changing the field of a condition starts it over. Changing the comparison keeps the values it can use.",
    "Removing the last condition of a group removes the group.",
    "`maxLevels` limits how deep groups go, counting the outer one. It is 3 unless set.",
    "A condition on a field that is not in `fields` stays, and shows its key.",
  ],
  parts: {
    root: { element: "div" },
    match: { element: "div" },
    list: { element: "ul" },
    item: { element: "li" },
    rule: { element: "div" },
    group: { element: "div" },
    field: { element: "select" },
    operator: { element: "select" },
    values: { element: "div" },
    remove: { element: "button" },
    actions: { element: "div" },
    add: { element: "button" },
    empty: { element: "p" },
    status: { element: "div" },
  },
  props: {},
  data: {
    fields: filterFieldsData,
    maxLevels: { type: "number", holds: "How many levels of groups are allowed. 3 unless set" },
  },
  state: {
    value: {
      type: "FilterGroup",
      holds: "How the rules combine, and the rules, each a condition or another group",
    },
  },
  actions: {
    filter: {
      summary: "Replace every condition and group",
      inputs: {
        match,
        conditions,
        groups: {
          type: "list",
          of: { match, conditions },
          holds: "Groups of conditions that count as one rule each",
        },
      },
      effect: "change",
    },
  },
  spoken: {
    "A condition or a group is added or removed": {
      says: { holds: "What was added or removed" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div role="group" aria-label="Conditions" class="culmen-query-builder"><div class="culmen-query-builder__match"><div class="culmen-field"><label class="culmen-field__label" id="cl-0-label" for="cl-0-control">Match</label><div class="culmen-native-select" data-size="sm" data-choices="all conditions&#10;any condition"><select id="cl-0-control" aria-labelledby="cl-0-label" class="culmen-native-select__input"><option value="all">all conditions</option><option value="any">any condition</option></select></div></div></div><ul class="culmen-query-builder__list" role="list"><li class="culmen-query-builder__item"><div role="group" class="culmen-query-builder__rule" aria-label="Condition 1" data-path="0"><div class="culmen-field culmen-query-builder__field"><label class="culmen-field__label" id="cl-1-label" for="cl-1-control">Field</label><div class="culmen-native-select" data-size="sm" data-choices="Status&#10;Customer&#10;Total&#10;Due"><select id="cl-1-control" aria-labelledby="cl-1-label" class="culmen-native-select__input"><option value="status">Status</option><option value="customer">Customer</option><option value="total">Total</option><option value="due">Due</option></select></div></div><div class="culmen-field culmen-query-builder__operator"><label class="culmen-field__label" id="cl-2-label" for="cl-2-control">Comparison</label><div class="culmen-native-select" data-size="sm" data-choices="is any of&#10;is none of&#10;is empty&#10;is not empty"><select id="cl-2-control" aria-labelledby="cl-2-label" class="culmen-native-select__input"><option value="is">is any of</option><option value="is-not">is none of</option><option value="empty">is empty</option><option value="not-empty">is not empty</option></select></div></div><div class="culmen-query-builder__values"><div class="culmen-field"><label class="culmen-field__label" id="cl-3-label" for="cl-3-control">Value</label><button aria-labelledby="cl-3-label" class="culmen-select" data-size="sm" role="combobox" id="cl-3-control" type="button" aria-haspopup="listbox" aria-expanded="false" data-closed><span class="culmen-select__value" id="value">Sent and Late</span></button><textarea id="form-input" aria-hidden="true" tabindex="-1"></textarea><input type="hidden" value="Sent"><input type="hidden" value="Late"></div></div><button aria-label="Remove condition 1" type="button" class="culmen-button culmen-icon-button culmen-query-builder__remove" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button></div></li><li class="culmen-query-builder__item"><div role="group" class="culmen-query-builder__group" aria-label="Group 2" data-path="1"><div class="culmen-query-builder__match"><div class="culmen-field"><label class="culmen-field__label" id="cl-5-label" for="cl-5-control">Match</label><div class="culmen-native-select" data-size="sm" data-choices="all conditions&#10;any condition"><select id="cl-5-control" aria-labelledby="cl-5-label" class="culmen-native-select__input"><option value="all">all conditions</option><option value="any">any condition</option></select></div></div></div><button aria-label="Remove group 2" type="button" class="culmen-button culmen-icon-button culmen-query-builder__remove" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button><ul class="culmen-query-builder__list" role="list"><li class="culmen-query-builder__item"><div role="group" class="culmen-query-builder__rule" aria-label="Condition 1" data-path="1.0"><div class="culmen-field culmen-query-builder__field"><label class="culmen-field__label" id="cl-6-label" for="cl-6-control">Field</label><div class="culmen-native-select" data-size="sm" data-choices="Status&#10;Customer&#10;Total&#10;Due"><select id="cl-6-control" aria-labelledby="cl-6-label" class="culmen-native-select__input"><option value="status">Status</option><option value="customer">Customer</option><option value="total">Total</option><option value="due">Due</option></select></div></div><div class="culmen-field culmen-query-builder__operator"><label class="culmen-field__label" id="cl-7-label" for="cl-7-control">Comparison</label><div class="culmen-native-select" data-size="sm" data-choices="is at least&#10;is at most&#10;is between&#10;is&#10;is empty&#10;is not empty"><select id="cl-7-control" aria-labelledby="cl-7-label" class="culmen-native-select__input"><option value="at-least">is at least</option><option value="at-most">is at most</option><option value="between">is between</option><option value="is">is</option><option value="empty">is empty</option><option value="not-empty">is not empty</option></select></div></div><div class="culmen-query-builder__values"><div class="culmen-field"><label class="culmen-field__label" id="cl-8-label" for="cl-8-control">From</label><input type="number" step="any" id="cl-8-control" aria-labelledby="cl-8-label" class="culmen-text-field" data-size="sm"></div><div class="culmen-field"><label class="culmen-field__label" id="cl-9-label" for="cl-9-control">To</label><input type="number" step="any" id="cl-9-control" aria-labelledby="cl-9-label" class="culmen-text-field" data-size="sm"></div></div><button aria-label="Remove condition 1" type="button" class="culmen-button culmen-icon-button culmen-query-builder__remove" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button></div></li><li class="culmen-query-builder__item"><div role="group" class="culmen-query-builder__rule" aria-label="Condition 2" data-path="1.1"><div class="culmen-field culmen-query-builder__field"><label class="culmen-field__label" id="cl-10-label" for="cl-10-control">Field</label><div class="culmen-native-select" data-size="sm" data-choices="Status&#10;Customer&#10;Total&#10;Due"><select id="cl-10-control" aria-labelledby="cl-10-label" class="culmen-native-select__input"><option value="status">Status</option><option value="customer">Customer</option><option value="total">Total</option><option value="due">Due</option></select></div></div><div class="culmen-field culmen-query-builder__operator"><label class="culmen-field__label" id="cl-11-label" for="cl-11-control">Comparison</label><div class="culmen-native-select" data-size="sm" data-choices="contains&#10;does not contain&#10;is&#10;is empty&#10;is not empty"><select id="cl-11-control" aria-labelledby="cl-11-label" class="culmen-native-select__input"><option value="contains">contains</option><option value="not-contains">does not contain</option><option value="is">is</option><option value="empty">is empty</option><option value="not-empty">is not empty</option></select></div></div><div class="culmen-query-builder__values"><div class="culmen-field"><label class="culmen-field__label" id="cl-12-label" for="cl-12-control">Value</label><input type="text" id="cl-12-control" aria-labelledby="cl-12-label" class="culmen-text-field" data-size="sm"></div></div><button aria-label="Remove condition 2" type="button" class="culmen-button culmen-icon-button culmen-query-builder__remove" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button></div></li></ul><div class="culmen-query-builder__actions"><button type="button" class="culmen-button culmen-query-builder__add" data-variant="ghost" data-size="sm"><svg class="culmen-icon culmen-button__icon" data-size="md" aria-hidden="true"><use href="#add"></use></svg><span class="culmen-button__label">Add condition</span></button><button type="button" class="culmen-button" data-variant="ghost" data-size="sm"><svg class="culmen-icon culmen-button__icon" data-size="md" aria-hidden="true"><use href="#add"></use></svg><span class="culmen-button__label">Add group</span></button></div></div></li></ul><div class="culmen-query-builder__actions"><button type="button" class="culmen-button culmen-query-builder__add" data-variant="ghost" data-size="sm"><svg class="culmen-icon culmen-button__icon" data-size="md" aria-hidden="true"><use href="#add"></use></svg><span class="culmen-button__label">Add condition</span></button><button type="button" class="culmen-button" data-variant="ghost" data-size="sm"><svg class="culmen-icon culmen-button__icon" data-size="md" aria-hidden="true"><use href="#add"></use></svg><span class="culmen-button__label">Add group</span></button></div><div class="culmen-query-builder__status" aria-live="polite"></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-query-builder-gap"],
  keyboard: {
    Tab: "move through the fields and buttons in order",
    ArrowDown: "choose the next option of the focused select",
    ArrowUp: "choose the previous option of the focused select",
    Enter: "press the focused button, or open the choices of the focused condition",
    Space: "press the focused button, or open the focused select",
  },
  a11y: {
    role: "group",
    wcag: ["1.3.1", "1.4.3", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "3.3.2", "4.1.2", "4.1.3"],
  },
  searchWords: ["filter builder", "rule builder", "conditions"],
  useWhen: [
    "Filters where some conditions are alternatives, such as late, or unpaid and over 500",
    "Saving a rule that decides which records count, such as a segment or an alert",
  ],
  doNotUseWhen: [
    "Every filter must match and there is one for each field: use FilterBar",
    "Searching by free text alone: use InputGroup with a search input",
  ],
});
