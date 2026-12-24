import { isRecord } from "../adapters/a2ui-values.ts";

const width = 88;

const identifier = /^[A-Za-z_$][\w$]*$/;

export const isIdentifier = (name: string) => identifier.test(name);

export const indent = (code: string) => code.replaceAll(/^(?=.)/gm, "  ");

const fits = (code: string) => code.length <= width && !code.includes("\n");

const unsafe = /(?!\u200D)[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

const escapeUnsafe = (code: string) =>
  code.replaceAll(unsafe, (found) =>
    found
      .split("")
      .map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`)
      .join(""),
  );

export const quote = (value: unknown) => escapeUnsafe(JSON.stringify(value) ?? "undefined");

export const objectKey = (name: string) =>
  name === "__proto__" ? '["__proto__"]' : isIdentifier(name) ? name : quote(name);

const enclose = (open: string, items: readonly string[], close: string, end = ",") => {
  if (items.length === 0) return open + close;
  const space = open.endsWith("{") ? " " : "";
  const line = `${open}${space}${items.join(`${end} `)}${space}${close}`;
  return fits(line)
    ? line
    : `${open}\n${indent(items.map((item) => item + end).join("\n"))}\n${close}`;
};

export const printList = (items: readonly string[]) => enclose("[", items, "]");

export const printObject = (fields: readonly string[]) => enclose("{", fields, "}");

const wordValue = /^(?:true|false|null)$/;

export const printFields = (fields: readonly (readonly [string, string])[]) =>
  printObject(
    fields.map(([name, code]) =>
      code === name && !wordValue.test(code) ? name : `${objectKey(name)}: ${code}`,
    ),
  );

export const printType = (fields: readonly string[]) => enclose("{", fields, "}", ";");

export const printCall = (name: string, args: readonly string[]) => {
  const [first = ""] = args;
  return args.length === 1 && /^[[{(]/.test(first)
    ? `${name}(${first})`
    : enclose(`${name}(`, args, ")");
};

export const print = (value: unknown): string => {
  if (Array.isArray(value)) return printList(value.map((item) => print(item)));
  if (isRecord(value))
    return printFields(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([name, item]) => [name, print(item)]),
    );
  return quote(value);
};

export const printTemplate = (parts: readonly ({ text: string } | { code: string })[]) =>
  `\`${parts
    .map((part) =>
      "code" in part
        ? `\${${part.code}}`
        : escapeUnsafe(part.text.replaceAll(/[\\`]|\$(?=\{)/g, "\\$&").replaceAll("\n", "\\n")),
    )
    .join("")}\``;

export type Attribute = { readonly name: string } & (
  | { readonly text: string }
  | { readonly code: string }
);

export type Markup =
  | { readonly text: string }
  | { readonly code: string }
  | {
      readonly tag: string;
      readonly attributes: readonly (Attribute | undefined)[];
      readonly children: readonly Markup[];
    };

const plainText = /^[^{}<>&\p{Cc}\p{Cf}\p{Zl}\p{Zp}]*$/u;

const plainAttribute = /^[^"&<>\\\p{Cc}\p{Cf}\p{Zl}\p{Zp}]*$/u;

const printAttribute = (attribute: Attribute) => {
  const { name } = attribute;
  if (name === "...") return "code" in attribute ? `{...${attribute.code}}` : "";
  if ("text" in attribute)
    return plainAttribute.test(attribute.text)
      ? `${name}="${attribute.text}"`
      : `${name}={${quote(attribute.text)}}`;
  return attribute.code === "true" ? name : `${name}={${attribute.code}}`;
};

const printText = (text: string, alone: boolean) =>
  plainText.test(text) && text.trim() !== "" && (!alone || text === text.trim())
    ? text
    : `{${quote(text)}}`;

export const printMarkup = (markup: Markup): string => {
  if ("text" in markup) return printText(markup.text, true);
  if ("code" in markup) return `{${markup.code}}`;
  const { tag, children } = markup;
  const attributes = markup.attributes.filter((item) => item !== undefined).map(printAttribute);
  const inline = `<${[tag, ...attributes].join(" ")}`;
  const open =
    fits(inline) || (attributes.length === 1 && inline.includes("\n"))
      ? inline
      : `<${tag}\n${indent(attributes.join("\n"))}\n`;
  if (children.length === 0) return open.endsWith("\n") ? `${open}/>` : `${open} />`;
  const sentence = children.some((child) => "text" in child);
  const inner = children.map((child) =>
    sentence && "text" in child ? printText(child.text, false) : printMarkup(child),
  );
  const line = `${open}>${inner.join("")}</${tag}>`;
  if (sentence && children.length > 1) return line;
  return children.length === 1 && fits(line)
    ? line
    : `${open}>\n${indent(inner.join("\n"))}\n</${tag}>`;
};

export const printFragment = (markup: readonly Markup[]) => {
  const [only] = markup;
  if (!only) return "<></>";
  if (markup.length === 1 && "tag" in only) return printMarkup(only);
  return printMarkup({ tag: "", attributes: [], children: markup });
};

export const printBlock = (code: string) => (code.includes("\n") ? `(\n${indent(code)}\n)` : code);

const words = (name: string) => name.match(/[A-Z]?[a-z]+|[A-Z]+(?![a-z])|\d+/g) ?? [];

export const pascalCase = (name: string) =>
  words(name)
    .map((word) => word[0]!.toUpperCase() + word.slice(1).toLowerCase())
    .join("");

export const camelCase = (name: string) => {
  const joined = pascalCase(name);
  return joined.slice(0, 1).toLowerCase() + joined.slice(1);
};

export const kebabCase = (name: string) => words(name).join("-").toLowerCase();

const reserved = new Set(
  "arguments await break case catch class const continue debugger default delete do else enum eval export extends false finally for function if implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof undefined var void while with yield".split(
    " ",
  ),
);

export const createNames = (used: readonly string[]) => {
  const names = new Set(used);
  return (wanted: string, fallback: string) => {
    const base = isIdentifier(wanted) && !reserved.has(wanted) ? wanted : fallback;
    let name = base;
    for (let count = 2; names.has(name); count += 1) name = `${base}${count}`;
    names.add(name);
    return name;
  };
};
