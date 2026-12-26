export type A2uiValue =
  | string
  | number
  | boolean
  | null
  | readonly A2uiValue[]
  | { readonly [key: string]: A2uiValue };

export class A2uiProblem extends Error {}

export type A2uiFields = Readonly<Record<string, unknown>>;

export const isRecord = (value: unknown): value is A2uiFields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const own = <T>(record: Readonly<Record<string, T>>, key: string): T | undefined =>
  Object.hasOwn(record, key) ? record[key] : undefined;

export const isA2uiValidation = (
  value: unknown,
): value is { readonly valid: boolean; readonly message?: unknown } =>
  isRecord(value) && typeof value["valid"] === "boolean";

export const toA2uiBoolean = (value: unknown): boolean => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") return value.toLowerCase() === "true";
  return isA2uiValidation(value) && value.valid;
};

export const toA2uiText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
};

const partOf = (value: unknown, pattern: RegExp) =>
  typeof value === "string" ? pattern.exec(value)?.[1] : undefined;

export const toA2uiDay = (value: unknown) => partOf(value, /^(\d{4}-\d{2}-\d{2})$/);

export const toA2uiTime = (value: unknown) => partOf(value, /^(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/);

const keys = (pointer: string) =>
  pointer
    .split("/")
    .filter((key) => key !== "")
    .map((key) => key.replaceAll("~1", "/").replaceAll("~0", "~"));

export const resolveA2uiPath = (path: string, scope = ""): string =>
  (path.startsWith("/") ? path : `${scope}/${path === "." ? "" : path}`)
    .replaceAll(/\/+/g, "/")
    .replace(/\/$/, "");

export const readA2uiData = (data: A2uiValue, pointer: string): A2uiValue | undefined =>
  keys(pointer).reduce<A2uiValue | undefined>(
    (value, key) =>
      typeof value === "object" && value !== null
        ? own(value as Readonly<Record<string, A2uiValue>>, key)
        : undefined,
    data,
  );

const writeList = (
  target: readonly A2uiValue[],
  key: string,
  rest: readonly string[],
  value: A2uiValue | undefined,
): A2uiValue => {
  const index = Number(key);
  if (!/^\d+$/.test(key) || index > target.length) return target;
  const next = write(target[index], rest, value);
  return next === undefined ? target.toSpliced(index, 1) : target.toSpliced(index, 1, next);
};

const write = (
  target: A2uiValue | undefined,
  [key, ...rest]: readonly string[],
  value: A2uiValue | undefined,
): A2uiValue | undefined => {
  if (key === undefined) return value;
  if (Array.isArray(target)) return writeList(target as readonly A2uiValue[], key, rest, value);
  const record = isRecord(target) ? (target as Readonly<Record<string, A2uiValue>>) : {};
  const next = write(own(record, key), rest, value);
  return next === undefined
    ? Object.fromEntries(Object.entries(record).filter(([name]) => name !== key))
    : { ...record, [key]: next };
};

const pathLimit = 200;

export const isA2uiPath = (pointer: string): boolean => keys(pointer).length <= pathLimit;

export const writeA2uiData = (data: A2uiValue, pointer: string, value: A2uiValue): A2uiValue =>
  isA2uiPath(pointer) ? (write(data, keys(pointer), value ?? undefined) ?? {}) : data;

export const toA2uiNumber = (value: unknown) => {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? number : undefined;
};
