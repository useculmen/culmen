import { checkData, type DataSpec } from "../contract.ts";
import { iconChoice } from "../icon-data.ts";
import type { ComponentSpec, StateSpec } from "../spec.ts";
import { a2uiFunctionSpecs, checkable, isGenerative } from "./a2ui-catalog.ts";
import type { A2uiComponent } from "./a2ui-messages.ts";
import { a2uiSlots } from "./a2ui-props.ts";
import type { A2uiCatalogLogic } from "./a2ui.ts";
import { isRecord, own, toA2uiBoolean, toA2uiNumber } from "./a2ui-values.ts";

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

type Fault =
  | "bare"
  | "broken"
  | "deep"
  | "misplaced"
  | "repeated"
  | "unclosed"
  | "unfinished"
  | "unknown";

interface Watcher {
  readonly fault: (fault: Fault, name: string, at: number, from?: number) => void;
  readonly placed: (id: string, at: number, given: Readonly<Record<string, unknown>>) => void;
}

interface Frame {
  readonly name: string;
  readonly begin: number;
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
      if (item === null) return item;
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

const read = (
  source: string,
  { names, slots = {}, streaming = false }: GenerativeMarkdownOptions,
  watcher?: Watcher,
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
  const leaveOpen = (depth: number) => {
    for (const { name, begin } of frames.slice(depth)) watcher?.fault("unclosed", name, begin);
  };
  const close = (depth: number) => {
    flush();
    leaveOpen(depth + 1);
    frames.length = depth;
  };

  const start = (name: string, begin: number, end: number) => {
    const reader = createReader(source, end);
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
      if (held === undefined) {
        if (Object.hasOwn(owner!.props, key)) watcher?.fault("repeated", name, begin);
        if (Object.keys(given).length > 0) watcher?.fault("bare", name, begin);
        owner!.props[key] = target;
      } else {
        if (Object.hasOwn(given, held)) watcher?.fault("misplaced", name, begin);
        const items = owner!.props[listName!];
        owner!.props[listName!] = [
          ...(Array.isArray(items) ? items : []),
          { ...given, [held]: target },
        ];
      }
      if (!closed) frames.push({ name, begin, id: owner!.id, props: {}, target, slots: [] });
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
    watcher?.placed(id, begin, given);
    place(id);
    if (closed) return;
    if (patterns.length > 0) {
      frames.push({ name, begin, id, props: record, target, slots: patterns });
      return;
    }
    const closing = source.indexOf(`</${name}>`, at);
    if (closing === -1) watcher?.fault("unclosed", name, begin);
    const written = source.slice(at, closing === -1 ? undefined : closing);
    at = closing === -1 ? source.length : closing + name.length + 3;
    const content = (closing === -1 && streaming ? dropUnfinished(written) : written).trim();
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
    if (fence === undefined) {
      openTag.lastIndex = at;
      const [tag, name] = openTag.exec(source) ?? [];
      if (name !== undefined && !known(name)) watcher?.fault("unknown", name, at);
      else if (name !== undefined && frames.length >= nestingLimit)
        watcher?.fault("deep", name, at);
      else if (tag !== undefined && name !== undefined) {
        const begin = at;
        try {
          start(name, begin, begin + tag.length);
          continue;
        } catch (error) {
          if (!(error instanceof Malformed)) throw error;
          const isCutOff = error.at >= source.length;
          if (isCutOff && (streaming || !blankLine.test(source.slice(at)))) {
            watcher?.fault("unfinished", name, begin);
            flush();
            if (streaming) place(idIn(holder()?.id ?? ""));
            return finish();
          }
          watcher?.fault(isCutOff ? "unfinished" : "broken", name, begin, error.at);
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
    leaveOpen(0);
    components["root"] = {
      id: "root",
      component: generativeRoot,
      children: top,
    } as unknown as A2uiComponent;
    return { components };
  }
};

export const parseGenerativeMarkdown = (
  source: string,
  options: GenerativeMarkdownOptions,
): GenerativeMarkdown => read(source, options);

export interface GenerativeMarkdownProblem {
  readonly component: string;
  readonly line: number;
  readonly message: string;
}

const faults: Readonly<Record<Fault, (name: string, rest: string) => string>> = {
  bare: () => "This part takes no attributes.",
  broken: (_, rest) =>
    `The tag cannot be read from ${JSON.stringify(rest)} on. Write text in quotes and any other value as JSON in braces.`,
  deep: () => `The tag is inside ${nestingLimit} others, so it shows as text.`,
  misplaced: (name) =>
    `What it shows goes between its tags, not in an attribute: <${name}>…</${name}>.`,
  repeated: () => "This part is here twice, so only the last one shows.",
  unclosed: (name) => `The tag is never closed. End it with </${name}>.`,
  unfinished: () => "The tag does not end.",
  unknown: (name) =>
    name.includes(".")
      ? "There is no such part here. Write a part directly inside its component."
      : "There is no such component. Use only the components of the guide.",
};

const isPath = (value: Readonly<Record<string, unknown>>) => typeof value["@path"] === "string";
const isCall = (value: Readonly<Record<string, unknown>>) => typeof value["@call"] === "string";

const sample = (spec: DataSpec): unknown => {
  if (spec.type === "option") return spec.options[0];
  if (spec.type === "number") return 0;
  if (spec.type === "boolean") return false;
  return spec.type === "list" ? [] : "";
};

const toBoolean = (value: unknown) =>
  typeof value === "number" || (typeof value === "string" && /^(?:true|false)$/i.test(value))
    ? toA2uiBoolean(value)
    : value;

const mapped = <T, U>(given: Readonly<Record<string, T>>, change: (item: T, name: string) => U) =>
  Object.fromEntries(Object.entries(given).map(([name, item]) => [name, change(item, name)]));

const asDrawn = (spec: DataSpec, value: unknown): unknown => {
  if (value === null) return undefined;
  if (isRecord(value) && (isPath(value) || isCall(value))) return sample(spec);
  if (spec.type === "number") return toA2uiNumber(value) ?? value;
  if (spec.type === "string") return typeof value === "object" ? value : String(value);
  if (spec.type === "boolean") return toBoolean(value);
  if (spec.type !== "list") return value;
  const { of } = spec;
  const item = (given: unknown) => {
    if (of === "string" || of === "number") return asDrawn({ type: of, holds: "" }, given);
    if (!isRecord(given)) return given;
    return mapped(given, (field, name) => {
      if (of === "row") return isRecord(field) && (isPath(field) || isCall(field)) ? null : field;
      const known = own(of, name);
      return known ? asDrawn(known, field) : field;
    });
  };
  return Array.isArray(value) ? value.map(item) : spec.single ? item(value) : value;
};

const unchecked = { type: "content", holds: "" } as const;

const stateSpec = ({ type, holds }: StateSpec): DataSpec => {
  if (type.startsWith("boolean")) return { type: "boolean", holds };
  if (type.includes("[")) {
    const isSingle = !type.includes(", ") && { single: true as const };
    return { type: "list", of: type.includes("number") ? "number" : "string", ...isSingle, holds };
  }
  if (type.startsWith("number")) return { type: "number", holds };
  return type.startsWith("string") ? { type: "string", holds } : unchecked;
};

const attributeSpecs = (spec: ComponentSpec): Record<string, DataSpec> => {
  const press = spec.actions?.["press"];
  const { children: _, error: __, ...data } = spec.data ?? {};
  const { invalid: ___, ...props } = spec.props;
  return {
    ...mapped(props, ({ type }): DataSpec =>
      type === "boolean" ? { type, holds: "" } : { type: "option", options: type, holds: "" },
    ),
    ...mapped(spec.state ?? {}, stateSpec),
    "aria-label": unchecked,
    ...(checkable(spec) && { checks: unchecked }),
    ...(press && { action: { type: "string", required: true, holds: press.summary } }),
    ...data,
  };
};

const tagInText = /(`+|~{3,})[\s\S]*?\1|(?<!\w)<([A-Z][\w.]*)(?=[\s/>])/g;

const tagsIn = (text: string) => [...text.matchAll(tagInText)].flatMap(([, , name]) => name ?? []);

const contentProblems = (spec: ComponentSpec, body: unknown) => {
  const children = spec.data?.["children"];
  const isEmpty = body === undefined || (Array.isArray(body) && body.length === 0);
  if (isEmpty) {
    if (!children?.required) return [];
    const wanted = children.type === "content" ? "text" : "Markdown or components";
    return [`It needs ${wanted} between its tags.`];
  }
  if (!children) return ["It takes nothing between its tags."];
  if (typeof body !== "string") return [];
  const [tag] = tagsIn(body);
  return tag === undefined
    ? []
    : [`It takes only text between its tags, so <${tag}> shows as text.`];
};

const partName = (spec: ComponentSpec, name: string) =>
  `${spec.name}.${name[0]!.toUpperCase()}${name.slice(1)}`;

type Part =
  | { readonly name: string; readonly list?: undefined; readonly held?: undefined }
  | { readonly name: string; readonly list: string; readonly held: string };

const partOf = (spec: ComponentSpec, slot: string): Part | undefined => {
  const [name = "", star, held, ...deeper] = slot.split("/");
  if (star === undefined) return { name: partName(spec, name) };
  return held !== undefined && deeper.length === 0 && name.endsWith("s")
    ? { name: partName(spec, name.slice(0, -1)), list: name, held }
    : undefined;
};

const valuesAt = (
  value: unknown,
  [key, ...rest]: readonly string[],
  at = "",
): (readonly [at: string, value: unknown])[] => {
  if (key === undefined) return value === undefined || value === null ? [] : [[at, value]];
  if (key === "*")
    return Array.isArray(value)
      ? value.flatMap((item, index) => valuesAt(item, rest, `${at}[${index}]`))
      : [];
  return isRecord(value) ? valuesAt(own(value, key), rest, at === "" ? key : `${at}.${key}`) : [];
};

const slotProblems = (
  spec: ComponentSpec,
  given: Readonly<Record<string, unknown>>,
  isComponent: (name: string) => boolean,
) =>
  a2uiSlots(spec).flatMap((slot) => {
    const [name = "", ...rest] = slot.split("/");
    const value = own(given, name);
    if (name === "children" || value === undefined || value === null) return [];
    const part = partOf(spec, slot);
    if (rest.length > 0 && !Array.isArray(value))
      return [`${name} takes a list that is written out, not a path or another value.`];
    const instead =
      part &&
      (part.list === undefined
        ? ` Write anything else inside <${part.name}>.`
        : ` Write anything else inside <${part.name}>, one for each item in place of ${part.list}.`);
    return valuesAt(given, slot.split("/")).flatMap(([at, held]) => {
      const texts: unknown[] = Array.isArray(held) ? held : [held];
      if (!texts.every((text) => typeof text === "string"))
        return [`${at} takes text here.${instead ?? ""}`];
      const tag = texts.flatMap(tagsIn).find((found) => isComponent(found.split(".")[0]!));
      return tag === undefined
        ? []
        : [`${at} takes text here, so <${tag}> shows as text.${instead ?? ""}`];
    });
  });

const isAction = (value: unknown) => {
  if (typeof value === "string") return true;
  if (!isRecord(value)) return false;
  const { event, functionCall } = value;
  return isRecord(functionCall) || (isRecord(event) && typeof event["name"] === "string");
};

const isCheck = (value: unknown) => isRecord(value) && Object.hasOwn(value, "condition");

const callsIn = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(callsIn);
  if (!isRecord(value)) return [];
  const name = value["@call"];
  return [
    ...(typeof name === "string" && !name.startsWith("@") ? [name] : []),
    ...Object.values(value).flatMap(callsIn),
  ];
};

const attributeProblems = (
  spec: ComponentSpec,
  given: Readonly<Record<string, unknown>>,
  written: A2uiComponent,
  functions: Readonly<Record<string, unknown>>,
  isComponent: (name: string) => boolean,
): string[] => {
  const specs = attributeSpecs(spec);
  const { action, checks, "aria-label": label } = given;
  const { id: _, component: __, children: ___, ...props } = written;
  const values = {
    ...(label !== undefined && Object.hasOwn(specs, "label") && { label }),
    ...Object.fromEntries(Object.entries(props).filter(([name]) => !name.startsWith("@"))),
    ...given,
  };
  const drawn = mapped(values, (value, name) => {
    if (name === "action" && value !== null) return "";
    const item = own(specs, name);
    const isExtended = Array.isArray(props[name]);
    return item ? asDrawn(item, isExtended ? props[name] : value) : value;
  });
  const missing = [...new Set(callsIn(given))].filter((name) => !Object.hasOwn(functions, name));
  return [
    ...checkData(specs, drawn).map(({ message }) => message),
    ...slotProblems(spec, given, isComponent),
    ...(specs["action"] && action !== undefined && action !== null && !isAction(action)
      ? ['action takes a name, such as action="buy".']
      : []),
    ...(specs["checks"] &&
    checks !== undefined &&
    checks !== null &&
    !(Array.isArray(checks) && checks.every(isCheck))
      ? ["checks takes a list of objects, each with a condition and a message."]
      : []),
    ...missing.map(
      (name) =>
        `There is no ${JSON.stringify(name)} function. Known: ${Object.keys(functions).join(", ")}.`,
    ),
  ];
};

const problemLimit = 50;
const messageLimit = 400;

const shorten = (message: string) =>
  message.length > messageLimit ? `${message.slice(0, messageLimit)}…` : message;

export interface GenerativeMarkdownCheckOptions {
  readonly functions?: Readonly<Record<string, unknown>> | undefined;
}

export const checkGenerativeMarkdown = (
  source: string,
  specs: readonly ComponentSpec[],
  { functions = a2uiFunctionSpecs }: GenerativeMarkdownCheckOptions = {},
): GenerativeMarkdownProblem[] => {
  const usable = new Map(specs.filter(isGenerative).map((spec) => [spec.name, spec]));
  const found: { component: string; at: number; message: string }[] = [];
  const placed: { id: string; at: number; given: Readonly<Record<string, unknown>> }[] = [];
  const { components } = read(
    source,
    {
      names: new Set(usable.keys()),
      slots: Object.fromEntries([...usable].map(([name, spec]) => [name, a2uiSlots(spec)])),
    },
    {
      fault: (fault, component, at, from = at) => {
        const rest = source.slice(from, from + 20).split("\n", 1)[0]!;
        found.push({ component, at, message: faults[fault](component, rest) });
      },
      placed: (id, at, given) => placed.push({ id, at, given }),
    },
  );
  for (const { id, at, given } of placed) {
    const written = components[id]!;
    const spec = usable.get(written.component)!;
    for (const message of [
      ...attributeProblems(spec, given, written, functions, (name) => usable.has(name)),
      ...contentProblems(spec, written["children"]),
    ])
      found.push({ component: spec.name, at, message });
  }
  let line = 1;
  let counted = 0;
  return found
    .toSorted((a, b) => a.at - b.at)
    .slice(0, problemLimit)
    .map(({ component, at, message }) => {
      for (; counted < at; counted += 1) if (source[counted] === "\n") line += 1;
      return { component, line, message: `<${component}> on line ${line}: ${shorten(message)}` };
    });
};

const viewState = new Set(["open", "month"]);

const iconName = "ICON";

const choices = (options: readonly (string | number)[]) =>
  options.map((option) => (typeof option === "number" ? `{${option}}` : `"${option}"`)).join("|");

const isBindable = ({ type }: StateSpec) =>
  /^(?:readonly )?(?:string|number|boolean|\[)/.test(type);

type Fields = Readonly<Record<string, DataSpec>>;

const fieldsBeside = (of: Fields, name: string) =>
  JSON.stringify(Object.entries(of).filter(([field]) => field !== name));

const sameLevels = (of: Fields, name: string): number => {
  const inner = of[name];
  return inner?.type === "list" &&
    typeof inner.of === "object" &&
    fieldsBeside(inner.of, name) === fieldsBeside(of, name)
    ? 1 + sameLevels(inner.of, name)
    : 0;
};

const fieldType = (spec: DataSpec): string => {
  switch (spec.type) {
    case "option":
      return spec.options === iconChoice.options
        ? iconName
        : spec.options.map((option) => JSON.stringify(option)).join("|");
    case "list": {
      const most = spec.most === undefined ? "" : ` up to ${spec.most}`;
      return typeof spec.of === "string"
        ? `${spec.of}[]${most}`
        : `[{${fieldTypes(spec.of)}}]${most}`;
    }
    case "content":
    case "component":
    case "components":
      return "string";
    default:
      return spec.type;
  }
};

const fieldTypes = (of: Fields) =>
  Object.entries(of)
    .map(([name, field]) => {
      const levels = sameLevels(of, name);
      const type =
        levels === 0
          ? fieldType(field)
          : `[same fields, ${levels} ${levels === 1 ? "level" : "levels"} deep]`;
      return `${name}${field.required ? "" : "?"}: ${type}`;
    })
    .join(", ");

const shape = (spec: DataSpec): string => {
  switch (spec.type) {
    case "number":
      return "{number}";
    case "boolean":
      return "{boolean}";
    case "url":
      return '"address"';
    case "option":
      return spec.options === iconChoice.options ? iconName : choices(spec.options);
    case "list":
      return `{${fieldType(spec)}}`;
    default:
      return '"text"';
  }
};

const optional = (name: string, form: string, required = false) =>
  required ? `${name}=${form}` : `[${name}=${form}]`;

const isHeld = ({ type }: DataSpec) => type === "component" || type === "components";

const attributesOf = (of: Fields) =>
  Object.entries(of)
    .filter(([, field]) => !isHeld(field))
    .map(([name, field]) => [name, optional(name, shape(field), field.required)] as const);

const bodyOf = ({ type }: DataSpec) => (type === "content" ? "text" : "Markdown and components");

const partSignature = (spec: ComponentSpec, { name, list, held }: Part) => {
  if (list === undefined) return `<${name}>…</${name}>`;
  const { of } = spec.data![list] as Extract<DataSpec, { type: "list" }>;
  const { [held]: body, ...rest } = of as Fields;
  const start = [`<${name}`, ...attributesOf(rest).map(([, form]) => form)].join(" ");
  return `${start}>${bodyOf(body!)}</${name}> …`;
};

const signature = (spec: ComponentSpec) => {
  const { children: body, error: _, ...data } = spec.data ?? {};
  const parts = a2uiSlots({ data }).flatMap((slot) => partOf(spec, slot) ?? []);
  const lists = new Set(parts.map(({ list }) => list));
  const attributes = [
    ...attributesOf(data).filter(([name]) => !lists.has(name)),
    ...Object.entries(spec.props)
      .filter(([name]) => name !== "invalid")
      .map(
        ([name, { type }]) =>
          [name, optional(name, type === "boolean" ? "{boolean}" : choices(type))] as const,
      ),
    ...Object.entries(spec.state ?? {})
      .filter(([name, state]) => !viewState.has(name) && isBindable(state))
      .map(([name]) => [name, `[${name}={{"@path": "/…"}}]`] as const),
    ...(spec.actions?.["press"] ? [["action", 'action="name"'] as const] : []),
  ].filter(([name], index, all) => all.findIndex(([other]) => other === name) === index);
  const inside = [
    ...parts.map((part) => partSignature(spec, part)),
    ...(body ? [bodyOf(body)] : []),
  ].join(" ");
  const start = [`<${spec.name}`, ...attributes.map(([, form]) => form)].join(" ");
  return `${start}${inside === "" ? " />" : `>${inside}</${spec.name}>`} ${/^.*?\.(?=\s|$)/.exec(spec.summary)?.[0]}`;
};

const checksIn = () => {
  const functions = Object.entries(a2uiFunctionSpecs)
    .filter(([, { returnType }]) => returnType === "validationResult")
    .map(([name, { args }]) => `${name}(${Object.keys(args).join(", ")})`);
  return `An input or a button also takes checks={[{"condition": {"@call": "required", "args": {"value": {"@path": "/email"}}}, "message": "Enter your email."}]}. A check that fails marks an input as wrong, and most inputs show its message. A button works only once its own checks pass. The checks are ${functions.join(", ")}.`;
};

export interface GenerativeMarkdownGuideOptions {
  readonly data?: Readonly<Record<string, string>> | undefined;
}

export const generativeMarkdownGuide = (
  specs: readonly ComponentSpec[],
  { data = {} }: GenerativeMarkdownGuideOptions = {},
): string => {
  const usable = specs.filter((spec) => isGenerative(spec) && spec.name !== plainMarkdown);
  const signatures = usable.map((spec) => `- ${signature(spec)}`);
  const paths = Object.entries(data).map(([path, holds]) => `- ${path}: ${holds}`);
  return [
    "Answer in Markdown. Where a component says it better than text, write its tag on a line of its own, outside lists, tables and code. Use only the components below, with only these attributes.",
    'Write text as name="text" and any other value as JSON in braces, such as max={10} or items={[{"value": "a", "label": "A"}]}. There is no JavaScript: no expressions, no variables, no functions.',
    'Text in quotes shows as it stands. When it holds quotes, write it as JSON too, such as title={"Say \\"hi\\""}.',
    "In the list below, [brackets] around an attribute and ? after a field mean that you may leave it out, | stands between the values to choose from, and … is for what you fill in, or for more of the same tag. A tag with a dot is a part: write it directly inside its component, at the start of a line or right after another tag.",
    'A row is an object with a text, number, boolean or null for each field, such as {"month": "May", "sales": 12}.',
    'Bind what the person can change to the data, such as value={{"@path": "/email"}}. An input without a path loses what the person enters. A path without data starts empty, so to show a value that the person does not change, write the value itself, such as value={4.5}.',
    ...(usable.some(checkable) ? [checksIn()] : []),
    "Plain text is the right answer to most questions. Do not wrap a whole answer in a component.",
    ...(paths.length > 0
      ? [
          'The app already has the data below. Show it by its path, such as rows={{"@path": "/orders"}}, and do not copy it into the answer.',
          ...paths,
        ]
      : []),
    ...(signatures.some((line) => line.includes(iconName))
      ? [`${iconName} is one of ${choices(iconChoice.options)}.`]
      : []),
    ...signatures,
  ].join("\n");
};
