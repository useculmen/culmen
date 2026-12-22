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

export const isFilterOperator = (name: string): name is FilterOperator =>
  Object.hasOwn(filterOperators, name);

export const isCompleteFilter = ({ key, operator, values }: GridFilter): boolean => {
  const { min, max } = filterOperators[operator];
  return key !== "" && values.length >= min && values.length <= max;
};

const calendarDate = /^\d{4}-\d{2}-\d{2}$/;

const timestamp =
  /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})?)?$/;

const isEmpty = (value: unknown) =>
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

export const matchesFilters = (
  valueOf: (key: string) => unknown,
  filters: readonly GridFilter[],
): boolean => filters.every((filter) => matchesFilter(valueOf(filter.key), filter));
