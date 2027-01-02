import { splitHidden } from "./hidden-text.ts";
import type { jsonViewMessages } from "./messages/json-view.ts";
import type { TranslateGroup } from "./translate.ts";

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

export interface JsonNode {
  value: string;
  key: string;
  kind: "object" | "array" | "string" | "number" | "boolean" | "null" | "rest";
  text: string;
  size?: number;
  children?: JsonNode[];
}

export interface JsonTreeOptions {
  expanded?: readonly string[];
  most?: number;
}

const longestText = 500;
const longestKey = 100;

const escapeHidden = (text: string) =>
  splitHidden(text, "prose")
    .map((part) =>
      part.code === null
        ? part.text
        : part.text.replace(
            /[^]/g,
            (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`,
          ),
    )
    .join("");

const quote = (text: string) => escapeHidden(JSON.stringify(text));

const cut = (text: string, most: number) => {
  if (text.length <= most) return text;
  return text.slice(0, /[\uD800-\uDBFF]/.test(text[most - 1]!) ? most - 1 : most);
};

const readable = (given: unknown): unknown => {
  if (typeof given !== "object" || given === null) return given;
  if (given instanceof Date && Number.isNaN(given.getTime())) return given;
  return typeof (given as { toJSON?: unknown }).toJSON === "function"
    ? (given as { toJSON: () => unknown }).toJSON()
    : given;
};

const read = (get: () => unknown): { given: unknown; found: unknown } => {
  try {
    const given = get();
    return { given, found: readable(given) };
  } catch (thrown) {
    const failure = thrown instanceof Error ? thrown : new Error(String(thrown));
    return { given: failure, found: failure };
  }
};

const isBranch = (value: unknown): value is object => typeof value === "object" && value !== null;

const namesOf = (value: object) => (Array.isArray(value) ? undefined : Object.keys(value));

const entryOf = (value: object, name: string | number): unknown =>
  (value as Record<string | number, unknown>)[name];

const circular = "[Circular]";

const opaqueText = (value: object) => {
  if (value instanceof Map) return `Map(${value.size})`;
  if (value instanceof Set) return `Set(${value.size})`;
  return value instanceof Error || value instanceof Date ? String(value) : undefined;
};

const escapeControls = (text: string) =>
  escapeHidden(text.replace(/\p{Cc}/gu, (control) => JSON.stringify(control).slice(1, -1)));

const plainText = (value: unknown) => {
  if (Object.is(value, -0)) return "-0";
  return typeof value === "function" ? "function" : String(value);
};

const leafKind = (value: unknown): JsonNode["kind"] => {
  if (typeof value === "number" || typeof value === "bigint") return "number";
  return typeof value === "boolean" ? "boolean" : "null";
};

const pointerTo = (parent: string, name: string) =>
  `${parent}/${name.replaceAll("~", "~0").replaceAll("/", "~1")}`;

export const jsonTree = (
  root: JsonValue,
  { expanded = [], most = 200 }: JsonTreeOptions = {},
): JsonNode[] => {
  const open = new Set(expanded);
  const nodeOf = (
    { given, found }: ReturnType<typeof read>,
    value: string,
    key: string,
    around: readonly unknown[],
  ): JsonNode => {
    if (typeof found === "string") {
      const shown = cut(found, longestText);
      const size = found.length - shown.length;
      return { value, key, kind: "string", text: quote(shown), ...(size > 0 && { size }) };
    }
    if (!isBranch(found)) return { value, key, kind: leafKind(found), text: plainText(found) };
    if (around.includes(found) || around.includes(given))
      return { value, key, kind: "null", text: circular };
    const opaque = opaqueText(found);
    if (opaque !== undefined) {
      const shown = cut(opaque, longestText);
      const size = opaque.length - shown.length;
      const text = escapeControls(shown);
      return { value, key, kind: "null", text, ...(size > 0 && { size }) };
    }
    const names = namesOf(found);
    const size = (names ?? (found as readonly unknown[])).length;
    const kind = names ? "object" : "array";
    if (size === 0) return { value, key, kind, text: names ? "{}" : "[]" };
    const children = open.has(value) ? childrenOf(found, value, [...around, given, found]) : [];
    return { value, key, kind, text: "", size, children };
  };
  const childrenOf = (parent: object, at: string, around: readonly unknown[]): JsonNode[] => {
    const names = namesOf(parent);
    const size = (names ?? (parent as readonly unknown[])).length;
    const nodes = Array.from({ length: Math.min(size, most) }, (_, index) => {
      const name = names?.[index] ?? String(index);
      const entry = read(() => entryOf(parent, name));
      return nodeOf(entry, pointerTo(at, name), name, around);
    });
    if (size > most)
      nodes.push({ value: `${at}/~`, key: "", kind: "rest", text: "", size: size - most });
    return nodes;
  };
  const whole = read(() => root);
  const top = nodeOf(whole, "", "", []);
  return top.children ? childrenOf(whole.found as object, "", [whole.given, whole.found]) : [top];
};

const newLine = (depth: number) => `\n${"  ".repeat(Math.min(depth, 50))}`;

export const writeJson = (root: JsonValue): string => {
  const parts: string[] = [];
  const around = new Set<unknown>();
  const frames: {
    given: unknown;
    value: object;
    names: string[] | undefined;
    size: number;
    next: number;
  }[] = [];
  const write = ({ given, found: value }: ReturnType<typeof read>) => {
    if (typeof value === "string") return parts.push(JSON.stringify(value));
    if (!isBranch(value)) return parts.push(plainText(value));
    if (around.has(value) || around.has(given)) return parts.push(JSON.stringify(circular));
    const opaque = opaqueText(value);
    if (opaque !== undefined) return parts.push(opaque);
    const names = namesOf(value);
    const size = (names ?? (value as readonly unknown[])).length;
    if (size === 0) return parts.push(names ? "{}" : "[]");
    around.add(given).add(value);
    frames.push({ given, value, names, size, next: 0 });
    return parts.push(names ? "{" : "[");
  };
  write(read(() => root));
  for (let frame = frames.at(-1); frame; frame = frames.at(-1)) {
    const { given, value, names, size, next } = frame;
    if (next === size) {
      frames.pop();
      around.delete(given);
      around.delete(value);
      parts.push(newLine(frames.length), names ? "}" : "]");
      continue;
    }
    parts.push(next > 0 ? "," : "", newLine(frames.length));
    if (names) parts.push(JSON.stringify(names[next]), ": ");
    frame.next += 1;
    write(read(() => entryOf(value, names?.[next] ?? next)));
  }
  return parts.join("");
};

export interface JsonRow {
  value: string;
  label: string;
  kind: JsonNode["kind"];
  name?: string;
  text: string;
  note?: string;
  children?: JsonRow[];
}

export const isJsonText = ({ kind, children }: JsonRow): boolean =>
  kind === "rest" || children !== undefined;

type Translate = TranslateGroup<typeof jsonViewMessages>;

const nameOf = (key: string) => {
  const shown = cut(key, longestKey);
  const quoted = quote(shown);
  const name = quoted.slice(1, -1) === shown && shown.trim() === shown && shown ? shown : quoted;
  return shown === key ? name : `${name}…`;
};

const sizeText = (kind: JsonNode["kind"], count: number, t: Translate) =>
  t(kind === "array" ? "jsonView.items" : "jsonView.keys", { count });

export const jsonRows = (nodes: readonly JsonNode[], t: Translate): JsonRow[] =>
  nodes.map(({ value, key, kind, text, size, children }) => {
    const row: Omit<JsonRow, "value" | "label"> = { kind, text };
    if (kind === "rest") row.text = t("jsonView.rest", { count: size! });
    else if (value) row.name = nameOf(key);
    if (children) {
      row.text = sizeText(kind, size!, t);
      row.children = jsonRows(children, t);
    } else if (kind !== "rest" && size) row.note = t("jsonView.cut", { count: size });
    const words = [row.text, row.note].filter(Boolean).join(" ");
    return { value, label: row.name === undefined ? words : `${row.name}: ${words}`, ...row };
  });

export const jsonSummary = (root: JsonValue, t: Translate): string => {
  const { found: value } = read(() => root);
  if (!isBranch(value) || opaqueText(value) !== undefined) return "";
  const names = namesOf(value);
  return sizeText(names ? "object" : "array", (names ?? (value as unknown[])).length, t);
};
