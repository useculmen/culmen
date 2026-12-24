import { filterText, isFilledFilter, isFilterGroup, type FilterRule } from "../../filter.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { filterMessages } from "../../messages/filter.ts";
import { sameValue } from "../../same-value.ts";
import { translateGroup, type TranslateGroup } from "../../translate.ts";
import { columnTitle, columnType, sortText } from "./columns.ts";
import type { GridColumn, GridView } from "./view.ts";

export type GridArrangement = Pick<GridView, "filters" | "sorts" | "groupBy">;

export interface GridViewTextOptions {
  views?: readonly (GridArrangement & { label: string })[];
  t?: TranslateGroup<typeof dataGridMessages & typeof filterMessages>;
  locale?: string;
}

export const arrangementOf = ({ filters, sorts, groupBy }: GridArrangement): GridArrangement => ({
  filters,
  sorts,
  groupBy,
});

export const gridViewText = <T extends object>(
  columns: readonly GridColumn<T>[],
  {
    views = [],
    locale,
    t = translateGroup({ ...dataGridMessages, ...filterMessages }, locale),
  }: GridViewTextOptions = {},
) => {
  const fieldOf = (key: string) => {
    const column = columns.find((entry) => entry.key === key);
    return column
      ? { ...column, label: columnTitle(column), type: columnType(column) }
      : { key, label: key };
  };
  const ruleText = (rule: FilterRule, isInGroup = false): string => {
    if (!isFilterGroup(rule))
      return isFilledFilter(rule) ? filterText(rule, fieldOf(rule.key), t, locale) : "";
    const type = rule.match === "all" ? "conjunction" : "disjunction";
    const texts = rule.rules.map((entry) => ruleText(entry, true)).filter((text) => text !== "");
    const rules = new Intl.ListFormat(locale, { type }).format(texts);
    return isInGroup && texts.length > 1 ? t("dataGrid.ruleGroup", { rules }) : rules;
  };
  return (view: GridArrangement): string => {
    const shown = arrangementOf(view);
    const saved = views.find((entry) => sameValue(arrangementOf(entry), shown));
    if (saved) return saved.label;
    const { filters, sorts, groupBy } = shown;
    const parts = [
      ...filters.map((rule) => ruleText(rule)),
      ...sorts.map(({ key, direction }) => sortText(fieldOf(key).label, direction, t)),
      ...(groupBy === null ? [] : [t("dataGrid.groupedBy", { column: fieldOf(groupBy).label })]),
    ].filter((part) => part !== "");
    return parts.length === 0
      ? t("dataGrid.allRows")
      : parts.reduce((first, second) => t("dataGrid.viewParts", { first, second }));
  };
};
