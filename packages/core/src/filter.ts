import { pickedDateFormat } from "./date-format.ts";
import type { filterMessages } from "./messages/filter.ts";
import type { TranslateGroup } from "./translate.ts";

export const filterOperators = {
  is: { min: 1, max: Infinity },
  "is-not": { min: 1, max: Infinity },
  contains: { min: 1, max: 1 },
  "not-contains": { min: 1, max: 1 },
  "at-least": { min: 1, max: 1 },
  "at-most": { min: 1, max: 1 },
  between: { min: 2, max: 2 },
  empty: { min: 0, max: 0 },
  "not-empty": { min: 0, max: 0 },
} as const satisfies Record<string, { min: number; max: number }>;

export type FilterOperator = keyof typeof filterOperators;

export interface GridFilter {
  key: string;
  operator: FilterOperator;
  values: readonly string[];
}

export interface FilterGroup {
  match: "all" | "any";
  rules: readonly FilterRule[];
}

export type FilterRule = GridFilter | FilterGroup;

export const isFilterGroup = (rule: FilterRule): rule is FilterGroup => "rules" in rule;

export const isFilterOperator = (name: string): name is FilterOperator =>
  Object.hasOwn(filterOperators, name);

export const isCompleteFilter = ({ key, operator, values }: GridFilter): boolean => {
  const { min, max } = filterOperators[operator];
  return key !== "" && values.length >= min && values.length <= max;
};

const calendarDate = /^\d{4}-\d{2}-\d{2}$/;

const timestamp =
  /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})?)?$/;

export const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  value === "" ||
  (value instanceof Date && Number.isNaN(value.getTime())) ||
  (Array.isArray(value) && value.length === 0);

const toText = (value: unknown) => (value instanceof Date ? value.toISOString() : String(value));

const instantOf = (value: unknown): number => {
  if (value instanceof Date) return value.getTime();
  const [, day, time = "00:00", zone = "Z"] = timestamp.exec(String(value)) ?? [];
  return day === undefined ? Number.NaN : Date.parse(`${day}T${time}${zone}`);
};

const order = <T extends string | number | bigint>(value: T, bound: T): number =>
  value === bound ? 0 : value < bound ? -1 : value > bound ? 1 : Number.NaN;

const compare = (value: unknown, bound: string): number => {
  if (typeof value === "number" || typeof value === "bigint") {
    if (bound.trim() === "") return Number.NaN;
    return typeof value === "bigint" && /^-?\d+$/.test(bound)
      ? order(value, BigInt(bound))
      : order(Number(value), Number(bound));
  }
  const instant = instantOf(value);
  if (Number.isNaN(instant)) return order(toText(value), bound);
  if (calendarDate.test(bound)) return order(new Date(instant).toISOString().slice(0, 10), bound);
  const boundInstant = instantOf(bound);
  return Number.isNaN(boundInstant) && !(value instanceof Date)
    ? order(toText(value), bound)
    : order(instant, boundInstant);
};

const includes = (value: unknown, text: string) =>
  toText(value).toLocaleLowerCase().includes(text.toLocaleLowerCase());

const some = (value: unknown, test: (item: unknown) => boolean) =>
  (Array.isArray(value) ? value : [value]).some((item) => !isEmpty(item) && test(item));

const tests: Record<FilterOperator, (value: unknown, values: readonly string[]) => boolean> = {
  is: (value, values) =>
    some(value, (item) => values.some((candidate) => compare(item, candidate) === 0)),
  "is-not": (value, values) => !tests.is(value, values),
  contains: (value, [text]) => some(value, (item) => includes(item, text!)),
  "not-contains": (value, values) => !tests.contains(value, values),
  "at-least": (value, [low]) => some(value, (item) => compare(item, low!) >= 0),
  "at-most": (value, [high]) => some(value, (item) => compare(item, high!) <= 0),
  between: (value, [low, high]) =>
    some(value, (item) => compare(item, low!) >= 0 && compare(item, high!) <= 0),
  empty: isEmpty,
  "not-empty": (value) => !isEmpty(value),
};

export const matchesFilter = (value: unknown, filter: GridFilter): boolean =>
  !isCompleteFilter(filter) || tests[filter.operator](value, filter.values);

export const isFilledFilter = (filter: GridFilter): boolean =>
  isCompleteFilter(filter) && filter.values.every((value) => value.trim() !== "");

const matchesGroup = (
  valueOf: (key: string) => unknown,
  { match, rules }: FilterGroup,
): boolean | undefined => {
  let answer: boolean | undefined;
  for (const rule of rules) {
    const found = isFilterGroup(rule)
      ? matchesGroup(valueOf, rule)
      : isFilledFilter(rule)
        ? matchesFilter(valueOf(rule.key), rule)
        : undefined;
    if (found === undefined) continue;
    if (found === (match === "any")) return found;
    answer = found;
  }
  return answer;
};

export const matchesFilters = (
  valueOf: (key: string) => unknown,
  filters: readonly FilterRule[],
): boolean =>
  filters.every((filter) =>
    isFilterGroup(filter)
      ? (matchesGroup(valueOf, filter) ?? true)
      : matchesFilter(valueOf(filter.key), filter),
  );

export type RulePath = readonly number[];

export const ruleAt = (group: FilterGroup, path: RulePath): FilterRule | undefined => {
  const [at, ...rest] = path;
  if (at === undefined) return group;
  const rule = group.rules[at];
  return rule === undefined || rest.length === 0
    ? rule
    : isFilterGroup(rule)
      ? ruleAt(rule, rest)
      : undefined;
};

export const replaceRule = (group: FilterGroup, path: RulePath, next: FilterRule): FilterGroup => {
  const [at, ...rest] = path;
  if (at === undefined) return isFilterGroup(next) ? next : group;
  return {
    ...group,
    rules: group.rules.map((rule, index) =>
      index !== at
        ? rule
        : rest.length > 0 && isFilterGroup(rule)
          ? replaceRule(rule, rest, next)
          : next,
    ),
  };
};

export const removeRule = (group: FilterGroup, path: RulePath): FilterGroup => {
  const [at, ...rest] = path;
  if (at === undefined) return { ...group, rules: [] };
  return {
    ...group,
    rules: group.rules.flatMap((rule, index) => {
      if (index !== at) return [rule];
      if (rest.length === 0 || !isFilterGroup(rule)) return [];
      const inside = removeRule(rule, rest);
      return inside.rules.length === 0 ? [] : [inside];
    }),
  };
};

export type FilterFieldType = "choice" | "text" | "number" | "date";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterField {
  key: string;
  label: string;
  type?: FilterFieldType;
  options?: readonly (string | FilterOption)[];
  operators?: readonly [FilterOperator, ...FilterOperator[]];
}

const defaultOperators = {
  choice: ["is", "is-not"],
  text: ["contains", "not-contains", "is"],
  number: ["at-least", "at-most", "between", "is"],
  date: ["is", "at-least", "at-most", "between"],
} as const satisfies Record<FilterFieldType, readonly [FilterOperator, ...FilterOperator[]]>;

export const filterFieldType = (field: FilterField): FilterFieldType =>
  field.type ?? (field.options ? "choice" : "text");

export const filterFieldOperators = (
  field: FilterField,
): readonly [FilterOperator, ...FilterOperator[]] =>
  field.operators ?? defaultOperators[filterFieldType(field)];

export const filterRuleOperators = (field: FilterField): readonly FilterOperator[] =>
  field.operators ?? [...filterFieldOperators(field), "empty", "not-empty"];

export const newFilterRule = (field: FilterField): GridFilter => ({
  key: field.key,
  operator: filterRuleOperators(field)[0]!,
  values: [],
});

export const ruleFocusAfterRemove = (root: HTMLElement, removed: RulePath) => {
  const elementAt = (path: RulePath) =>
    root.querySelector<HTMLElement>(`[data-path="${path.join(".")}"]`);
  let path = removed;
  while (path.length > 0) {
    const parent = path.slice(0, -1);
    const near = elementAt(path) ?? elementAt([...parent, path.at(-1)! - 1]);
    const target = near?.querySelector<HTMLElement>(":scope > .culmen-query-builder__remove");
    if (target) return target;
    path = parent;
  }
  return root.querySelector<HTMLElement>(".culmen-query-builder__add");
};

export const filterFieldOptions = (field: FilterField): FilterOption[] =>
  (field.options ?? []).map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );

export const withOperator = (
  filter: GridFilter,
  operator: FilterOperator,
  field: FilterField,
): GridFilter => {
  const { min, max } = filterOperators[operator];
  if (max === Infinity && filterFieldType(field) === "choice") return { ...filter, operator };
  return {
    ...filter,
    operator,
    values: Array.from({ length: min }, (_, at) => filter.values[at] ?? ""),
  };
};

export const withFilter = (
  filters: readonly GridFilter[],
  key: string,
  next: GridFilter | null,
): GridFilter[] => {
  const at = filters.findIndex((filter) => filter.key === key);
  const others = filters.filter((filter) => filter.key !== key);
  if (next === null) return others;
  return at === -1 ? [...filters, next] : others.toSpliced(at, 0, next);
};

export const operatorText = (
  operator: FilterOperator,
  type: FilterFieldType,
  t: TranslateGroup<typeof filterMessages>,
): string =>
  type === "date" && (operator === "at-least" || operator === "at-most")
    ? t(`filter.date-${operator}`)
    : t(`filter.${operator}`);

export const filterText = (
  filter: GridFilter,
  field: FilterField,
  t: TranslateGroup<typeof filterMessages>,
  locale?: string,
): string => {
  const type = filterFieldType(field);
  const text = (value: string) => {
    if (type === "choice")
      return filterFieldOptions(field).find((option) => option.value === value)?.label ?? value;
    if (type === "number" && value.trim() !== "" && Number.isFinite(Number(value)))
      return new Intl.NumberFormat(locale).format(Number(value));
    const instant = type === "date" ? instantOf(value) : Number.NaN;
    return Number.isNaN(instant)
      ? value
      : pickedDateFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(instant);
  };
  const values = filter.values.map(text);
  const said =
    filter.operator === "between"
      ? t("filter.range", { low: values[0] ?? "", high: values[1] ?? "" })
      : values.length > 2
        ? t("filter.anyOf", { count: values.length })
        : new Intl.ListFormat(locale, { type: "disjunction" }).format(values);
  return t("filter.clause", {
    field: field.label,
    operator: operatorText(filter.operator, type, t),
    values: said,
  }).trim();
};
