import type { DataSpec } from "../contract.ts";
import type { ComponentSpec } from "../spec.ts";
import { isGenerative } from "./a2ui-catalog.ts";
import type { A2uiComponent } from "./a2ui-messages.ts";
import type { A2uiCatalogLogic } from "./a2ui.ts";
import { isRecord } from "./a2ui-values.ts";

export const generativeText = "#text";
export const generativeRoot = "#root";

export interface GenerativeMarkdown {
  readonly components: Readonly<Record<string, A2uiComponent>>;
}

const plainMarkdown = "Markdown";

export interface GenerativeMarkdownOptions {
  readonly names: ReadonlySet<string>;
  readonly slots?: A2uiCatalogLogic["slots"] | undefined;
  readonly streaming?: boolean;
}

class Malformed extends Error {
  readonly at: number;
  constructor(at: number) {
    super("The tag is not valid.");
    this.at = at;
  }
}

const literals = new Map<string, unknown>([
  ["true", true],
  ["false", false],
  ["null", null],
  ["undefined", undefined],
]);

const literalDepth = 30;
const nestingLimit = 40;

const createReader = (source: string, start: number) => {
  let at = start;
  const match = (pattern: RegExp) => {
    const sticky = new RegExp(pattern, "y");
    sticky.lastIndex = at;
    const found = sticky.exec(source)?.[0];
    at += found?.length ?? 0;
    return found;
  };
  const fail = (): never => {
    throw new Malformed(at);
  };
  const space = () => match(/\s+/);
  const eat = (text: string) => {
    space();
    if (!source.startsWith(text, at)) return false;
    at += text.length;
    return true;
  };
  const expect = (text: string) => {
    if (!eat(text)) fail();
  };
  const string = (): string => {
    const quote = source[at];
    let text = "";
    for (at += 1; at < source.length; at += 1) {
      const char = source[at]!;
      if (char === quote) {
        at += 1;
        return text;
      }
      if (char !== "\\") {
        text += char;
        continue;
      }
      const escape = match(/\\(?:u[\da-fA-F]{4}|[^u])/) ?? fail();
      at -= 1;
      const plain = { n: "\n", t: "\t", r: "\r" }[escape[1]!];
      text +=
        plain ??
        (escape.length > 2
          ? String.fromCharCode(Number.parseInt(escape.slice(2), 16))
          : escape[1]!);
    }
    return fail();
  };
  const list = <T>(end: string, item: () => T): T[] => {
    const items: T[] = [];
    while (!eat(end)) {
      items.push(item());
      if (!eat(",")) {
        expect(end);
        break;
      }
    }
    return items;
  };
  const isQuote = () => /["']/.test(source[at] ?? "");
  const value = (depth = 0): unknown => {
    if (depth > literalDepth) return fail();
    if (eat("[")) return list("]", () => value(depth + 1));
    if (eat("{"))
      return Object.fromEntries(
        list("}", () => {
          space();
          const key = isQuote() ? string() : (match(/[\w$@-]+/) ?? fail());
          expect(":");
          return [key, value(depth + 1)];
        }),
      );
    space();
    if (isQuote()) return string();
    const number = match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (number !== undefined) return Number(number);
    const word = match(/[a-z]+/) ?? fail();
    return literals.has(word) ? literals.get(word) : fail();
  };
  const attributes = () => {
    const given: Record<string, unknown> = {};
    for (;;) {
      const spaced = space();
      if (eat("/>")) return { given, closed: true };
      if (eat(">")) return { given, closed: false };
      const name = (spaced === undefined ? undefined : match(/[A-Za-z][\w-]*/)) ?? fail();
      if (match(/\s*=\s*/) === undefined) given[name] = true;
      else if (eat("{")) {
        given[name] = value();
        expect("}");
      } else given[name] = isQuote() ? source.slice(at + 1, (string(), at - 1)) : fail();
    }
  };
  return { attributes, position: () => at };
};

const reservedNames = new Set(["id", "component", "child", "children"]);

const propsOf = (given: Readonly<Record<string, unknown>>) => {
  const { action, checks, "aria-label": label, ...rest } = given;
  return {
    ...Object.fromEntries(Object.entries(rest).filter(([name]) => !reservedNames.has(name))),
    ...(action !== undefined && {
      action: typeof action === "string" ? { event: { name: action } } : action,
    }),
    ...(checks !== undefined && { "@checks": checks }),
    ...(label !== undefined && { "@accessibility": { label } }),
  };
};

interface Frame {
  readonly name: string;
  readonly id: string;
  readonly props: Record<string, unknown>;
  readonly target: string[] | undefined;
  readonly slots: readonly string[];
}

const openTag = /[ \t]*<([A-Z]\w*(?:\.[A-Z]\w*)?)(?=[\s/>]|$)/y;
const closeTag = /(`+)[^`]*\1|<\/([A-Z][\w.]*)\s*>/g;
const fenceLine = /^\s*(`{3,}|~{3,})/;
const blankLine = /\n\s*\n/;
const unfinishedTag = /^<\/?(?:[A-Z][\w.]*)?$/;

const dropUnfinished = (text: string) => {
  const last = text.lastIndexOf("<");
  return last >= 0 && unfinishedTag.test(text.slice(last)) ? text.slice(0, last) : text;
};

const dedent = (text: string) => {
  const indent = /^(?:[ \t]*\n)*([ \t]*)/.exec(text)![1]!.length;
  return indent === 0 ? text : text.replace(new RegExp(`^[ \\t]{1,${indent}}`, "gm"), "");
};

const fillSlots = (value: unknown, path: readonly string[], put: (text: string) => string) => {
  const fill = (item: unknown, [key, ...rest]: readonly string[]): unknown => {
    if (key === undefined) {
      const texts = (Array.isArray(item) ? item : [item]).filter(
        (text) => typeof text === "string",
      );
      return texts.map(put);
    }
    if (key === "*") return Array.isArray(item) ? item.map((entry) => fill(entry, rest)) : [];
    if (!isRecord(item) || !Object.hasOwn(item, key)) return item;
    return { ...item, [key]: fill(item[key], rest) };
  };
  return fill(value, path) as Record<string, unknown>;
};

export const parseGenerativeMarkdown = (
  source: string,
  { names, slots = {}, streaming = false }: GenerativeMarkdownOptions,
): GenerativeMarkdown => {
  const components: Record<string, A2uiComponent> = {};
  const top: string[] = [];
  const counts = new Map<string, number>();
  const frames: Frame[] = [];
  let text = "";
  let fence: string | undefined;
  let at = 0;

  const idIn = (parent: string) => {
    const count = counts.get(parent) ?? 0;
    counts.set(parent, count + 1);
    return parent === "" ? String(count) : `${parent}/${count}`;
  };
  const holder = () => frames.findLast((frame) => frame.target);
  const add = (component: string, props: Record<string, unknown>, parent = holder()?.id ?? "") => {
    const id = idIn(parent);
    components[id] = { ...props, id, component };
    return id;
  };
  const place = (id: string) => (holder()?.target ?? top).push(id);
  const flush = (growing = false) => {
    const written = frames.length > 0 ? dedent(text) : text;
    text = "";
    if (written.trim() === "") return;
    place(add(generativeText, { text: written, ...(growing && { streaming: true }) }));
  };
  const close = (depth: number) => {
    flush();
    frames.length = depth;
  };

  const start = (name: string, begin: number) => {
    const reader = createReader(source, begin);
    const { given, closed } = reader.attributes();
    const props = propsOf(given);
    flush();
    at = reader.position();
    const owner = frames.at(-1);
    const part = name.split(".")[1];
    if (part !== undefined) {
      const key = part[0]!.toLowerCase() + part.slice(1);
      const pattern = owner!.slots.find((slot) => slot === key || slot.startsWith(`${key}s/*/`));
      const [listName, , held] = pattern!.split("/");
      const target: string[] = [];
      if (held === undefined) owner!.props[key] = target;
      else {
        const items = owner!.props[listName!];
        owner!.props[listName!] = [
          ...(Array.isArray(items) ? items : []),
          { ...given, [held]: target },
        ];
      }
      if (!closed) frames.push({ name, id: owner!.id, props: {}, target, slots: [] });
      return;
    }
    const patterns = Object.hasOwn(slots, name) ? slots[name]! : [];
    const id = add(name, {});
    const filled = patterns.reduce<Record<string, unknown>>(
      (current, pattern) =>
        fillSlots(current, pattern.split("/"), (written) =>
          add(generativeText, { text: written }, id),
        ),
      props,
    );
    const target: string[] | undefined = patterns.includes("children") ? [] : undefined;
    const record: Record<string, unknown> = { ...filled, id, component: name };
    if (target) record["children"] = target;
    components[id] = record as unknown as A2uiComponent;
    place(id);
    if (closed) return;
    if (patterns.length > 0) {
      frames.push({ name, id, props: record, target, slots: patterns });
      return;
    }
    const end = source.indexOf(`</${name}>`, at);
    const written = source.slice(at, end === -1 ? undefined : end);
    at = end === -1 ? source.length : end + name.length + 3;
    const content = (end === -1 && streaming ? dropUnfinished(written) : written).trim();
    if (content !== "") record["children"] = content.replace(/\s+/g, " ");
  };

  const closingIn = (line: string) => {
    for (const found of line.matchAll(closeTag)) {
      const depth = frames.findLastIndex(({ name }) => name === found[2]);
      if (depth >= 0) return { found, depth };
    }
    return undefined;
  };

  const known = (name: string) => {
    const [parent = "", part] = name.split(".");
    if (part === undefined) return parent !== plainMarkdown && names.has(parent);
    const owner = frames.at(-1);
    const key = part[0]!.toLowerCase() + part.slice(1);
    return (
      owner?.name === parent &&
      owner.slots.some((slot) => slot === key || slot.startsWith(`${key}s/*/`))
    );
  };

  while (at < source.length) {
    if (fence === undefined && frames.length < nestingLimit) {
      openTag.lastIndex = at;
      const [tag, name] = openTag.exec(source) ?? [];
      if (tag !== undefined && name !== undefined && known(name)) {
        try {
          start(name, at + tag.length);
          continue;
        } catch (error) {
          if (!(error instanceof Malformed)) throw error;
          const isCutOff = error.at >= source.length;
          if (isCutOff && (streaming || !blankLine.test(source.slice(at)))) {
            flush();
            if (streaming) place(idIn(holder()?.id ?? ""));
            return finish();
          }
          text += source.slice(at, error.at);
          at = error.at;
        }
      }
    }
    const newline = source.indexOf("\n", at);
    let line = source.slice(at, newline === -1 ? undefined : newline + 1);
    const marker = fenceLine.exec(line)?.[1];
    if (fence !== undefined) {
      if (marker?.startsWith(fence)) fence = undefined;
    } else if (marker !== undefined) fence = marker;
    else if (frames.length > 0) {
      const closing = closingIn(line);
      if (closing) {
        line = line.slice(0, closing.found.index);
        text += line;
        at += line.length + closing.found[0].length;
        close(closing.depth);
        continue;
      }
    }
    text += line;
    at += line.length;
  }
  if (streaming && fence === undefined) text = dropUnfinished(text);
  flush(streaming);
  return finish();

  function finish(): GenerativeMarkdown {
    components["root"] = {
      id: "root",
      component: generativeRoot,
      children: top,
    } as unknown as A2uiComponent;
    return { components };
  }
};

const viewState = new Set(["open", "month"]);

const choices = (options: readonly (string | number)[]) =>
  options.map((option) => (typeof option === "number" ? `{${option}}` : `"${option}"`)).join("|");

const fieldType = (spec: DataSpec) => {
  if (spec.type === "content") return "string";
  if (spec.type === "list" && typeof spec.of === "string") return `${spec.of}[]`;
  return spec.type === "option"
    ? spec.options.map((option) => JSON.stringify(option)).join("|")
    : spec.type;
};

const shape = (spec: DataSpec): string => {
  switch (spec.type) {
    case "number":
      return "{number}";
    case "boolean":
      return "{boolean}";
    case "url":
      return '"address"';
    case "option":
      return choices(spec.options);
    case "list": {
      const most = spec.most === undefined ? "" : ` up to ${spec.most}`;
      if (typeof spec.of === "string") return `{${spec.of}[]${most}}`;
      const fields = Object.entries(spec.of).map(
        ([name, field]) => `${name}${field.required ? "" : "?"}: ${fieldType(field)}`,
      );
      return `{[{${fields.join(", ")}}]${most}}`;
    }
    default:
      return '"text"';
  }
};

const optional = (name: string, form: string, required = false) =>
  required ? `${name}=${form}` : `[${name}=${form}]`;

const signature = (spec: ComponentSpec) => {
  const data = Object.entries(spec.data ?? {});
  const hidden = new Set(["children", "error"]);
  const attributes = [
    ...data
      .filter(
        ([name, { type }]) => !hidden.has(name) && type !== "component" && type !== "components",
      )
      .map(([name, item]) => optional(name, shape(item), item.required === true)),
    ...Object.entries(spec.props)
      .filter(([name]) => name !== "invalid")
      .map(([name, { type }]) => optional(name, type === "boolean" ? "{boolean}" : choices(type))),
    ...Object.keys(spec.state ?? {})
      .filter((name) => !viewState.has(name))
      .map((name) => `[${name}={"@path": "/…"}]`),
    ...(spec.actions?.["press"] ? ['action="name"'] : []),
  ];
  const body = spec.data?.["children"];
  const parts = data
    .filter(
      ([name, { type }]) => name !== "children" && (type === "component" || type === "components"),
    )
    .map(
      ([name]) =>
        `<${spec.name}.${name[0]!.toUpperCase()}${name.slice(1)}>…</${spec.name}.${name[0]!.toUpperCase()}${name.slice(1)}>`,
    );
  const inside = [
    ...(body ? [body.type === "content" ? "text" : "Markdown and components"] : []),
    ...parts,
  ].join(" ");
  const start = [`<${spec.name}`, ...attributes].join(" ");
  return `${start}${inside === "" ? " />" : `>${inside}</${spec.name}>`} ${/^.*?\.(?=\s|$)/.exec(spec.summary)?.[0]}`;
};

export const generativeMarkdownGuide = (specs: readonly ComponentSpec[]): string =>
  [
    "Answer in Markdown. Where a component says it better than text, write its tag on a line of its own, outside lists, tables and code. Use only the components below, with only these attributes.",
    'Write text as name="text" and any other value as JSON in braces, such as max={10} or items={[{"value": "a", "label": "A"}]}. There is no JavaScript: no expressions, no variables, no functions.',
    'A row is an object with a text, number, boolean or null for each field, such as {"month": "May", "sales": 12}.',
    'Bind what the person can change to the data, such as value={{"@path": "/email"}}. An input without a path loses what the person enters.',
    "Plain text is the right answer to most questions. Do not wrap a whole answer in a component.",
    ...specs
      .filter((spec) => isGenerative(spec) && spec.name !== plainMarkdown)
      .map((spec) => `- ${signature(spec)}`),
  ].join("\n");
