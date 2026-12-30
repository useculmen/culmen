export const textOrder = new Intl.Collator(undefined, { numeric: true });

export const isMissing = (value: unknown) => value === undefined || value === null || value === "";

export const compareValues = (a: unknown, b: unknown) =>
  (typeof a === "number" && typeof b === "number") || (a instanceof Date && b instanceof Date)
    ? Number(a) - Number(b) || 0
    : textOrder.compare(String(a), String(b));
