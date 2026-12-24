import { Schema, type DOMOutputSpec, type MarkSpec, type NodeSpec } from "prosemirror-model";
import { tableNodes } from "prosemirror-tables";

const addressPattern = /^(?:https?|mailto):/i;

export const safeAddress = (href: string): string | null =>
  addressPattern.test(href.trim()) ? href.trim() : null;

const chip = (kind: string, text: string, label?: string): DOMOutputSpec => [
  "span",
  { class: `culmen-document-editor__${kind}`, ...(label && { title: label }) },
  text,
];

const alignOf = (cell: HTMLElement) => cell.dataset["align"] ?? null;

const tables = tableNodes({
  tableGroup: "block",
  cellContent: "inline*",
  cellAttributes: {
    align: {
      default: null,
      getFromDOM: alignOf,
      setDOMAttr: (value, attributes) => {
        if (value) attributes["data-align"] = value;
      },
    },
  },
});

const isChecked = (item: HTMLElement): boolean | null => {
  const box = item.querySelector<HTMLInputElement>(
    ":scope > input[type=checkbox], :scope > p > input[type=checkbox]",
  );
  if (item.dataset["checked"] !== undefined) return item.dataset["checked"] === "true";
  return box ? box.checked || box.hasAttribute("checked") : null;
};

const nodes = {
  doc: { content: "block+" },
  paragraph: {
    content: "inline*",
    group: "block",
    parseDOM: [{ tag: "p" }],
    toDOM: () => ["p", 0],
  },
  heading: {
    attrs: { level: { default: 1 } },
    content: "inline*",
    group: "block",
    defining: true,
    parseDOM: [1, 2, 3, 4, 5, 6].map((level) => ({ tag: `h${level}`, attrs: { level } })),
    toDOM: (node) => [`h${node.attrs["level"]}`, 0],
  },
  quote: {
    content: "block+",
    group: "block",
    defining: true,
    parseDOM: [{ tag: "blockquote" }],
    toDOM: () => ["blockquote", 0],
  },
  code: {
    attrs: { language: { default: null } },
    content: "text*",
    marks: "",
    group: "block",
    code: true,
    defining: true,
    parseDOM: [
      {
        tag: "pre",
        preserveWhitespace: "full",
        getAttrs: (pre) => ({
          language: pre.querySelector("code")?.dataset["language"] ?? null,
        }),
      },
    ],
    toDOM: (node) => ["pre", ["code", { "data-language": node.attrs["language"] ?? undefined }, 0]],
  },
  raw: {
    content: "text*",
    marks: "",
    group: "block",
    code: true,
    defining: true,
    parseDOM: [{ tag: "pre[data-raw]", preserveWhitespace: "full", priority: 60 }],
    toDOM: () => ["pre", { "data-raw": "", class: "culmen-document-editor__raw" }, ["code", 0]],
  },
  rule: {
    group: "block",
    parseDOM: [{ tag: "hr" }],
    toDOM: () => ["hr"],
  },
  bulletList: {
    content: "listItem+",
    group: "block list",
    parseDOM: [{ tag: "ul" }],
    toDOM: () => ["ul", 0],
  },
  orderedList: {
    attrs: { start: { default: 1 } },
    content: "listItem+",
    group: "block list",
    parseDOM: [
      { tag: "ol", getAttrs: (list) => ({ start: Number(list.getAttribute("start") ?? 1) || 0 }) },
    ],
    toDOM: (node) => [
      "ol",
      node.attrs["start"] === 1 ? {} : { start: String(node.attrs["start"]) },
      0,
    ],
  },
  listItem: {
    attrs: { checked: { default: null } },
    content: "block+",
    defining: true,
    parseDOM: [{ tag: "li", getAttrs: (item) => ({ checked: isChecked(item) }) }],
    toDOM: (node) => [
      "li",
      node.attrs["checked"] === null ? {} : { "data-checked": String(node.attrs["checked"]) },
      0,
    ],
  },
  ...tables,
  text: { group: "inline" },
  break: {
    attrs: { source: { default: null } },
    inline: true,
    group: "inline",
    selectable: false,
    linebreakReplacement: true,
    parseDOM: [{ tag: "br" }],
    toDOM: () => ["br"],
  },
  image: {
    attrs: { src: {}, alt: { default: "" }, title: { default: null } },
    inline: true,
    group: "inline",
    draggable: true,
    parseDOM: [
      {
        tag: "img[src]",
        getAttrs: (image) => ({
          src: image.getAttribute("src"),
          alt: image.getAttribute("alt") ?? "",
          title: image.getAttribute("title"),
        }),
      },
      {
        tag: "span[data-image]",
        getAttrs: (image) => ({
          src: image.dataset["image"],
          alt: image.textContent,
          title: image.dataset["title"] ?? null,
        }),
      },
    ],
    toDOM: ({ attrs: { src, alt, title } }) => [
      "span",
      {
        class: "culmen-document-editor__image",
        "data-image": src,
        "data-title": title ?? undefined,
        title: src,
      },
      alt || src,
    ],
  },
  reference: {
    attrs: { kind: { default: "mention" }, id: {}, label: {} },
    inline: true,
    group: "inline",
    parseDOM: [
      {
        tag: "span[data-reference]",
        getAttrs: (reference) => ({
          kind: reference.dataset["kind"],
          id: reference.dataset["reference"],
          label: reference.textContent,
        }),
      },
    ],
    toDOM: ({ attrs: { kind, id, label } }) => [
      "span",
      { class: "culmen-markdown__mention", "data-kind": kind, "data-reference": id },
      label,
    ],
  },
  html: {
    attrs: { source: {} },
    inline: true,
    group: "inline",
    parseDOM: [
      {
        tag: "span[data-html]",
        getAttrs: (html) => ({ source: html.dataset["html"] }),
      },
    ],
    toDOM: ({ attrs: { source } }) => {
      const [tag, attributes, text] = chip("html", source) as [string, object, string];
      return [tag, { ...attributes, "data-html": source }, text];
    },
  },
} satisfies Record<string, NodeSpec>;

const marks = {
  link: {
    attrs: { href: {}, title: { default: null } },
    inclusive: false,
    parseDOM: [
      {
        tag: "a[href]",
        getAttrs: (link) => ({
          href: link.getAttribute("href"),
          title: link.getAttribute("title"),
        }),
      },
      {
        tag: "a[data-href]",
        getAttrs: (link) => ({ href: link.dataset["href"], title: link.getAttribute("title") }),
      },
    ],
    toDOM: ({ attrs: { href, title } }) => [
      "a",
      safeAddress(href) === null
        ? { "data-href": href, title }
        : { href: safeAddress(href), title, rel: "noopener noreferrer" },
      0,
    ],
  },
  strong: {
    parseDOM: [
      { tag: "strong" },
      { tag: "b", getAttrs: (bold) => bold.style.fontWeight !== "normal" && null },
      { style: "font-weight=bold" },
      { style: "font-weight", getAttrs: (weight) => /^[6-9]00$/.test(weight) && null },
    ],
    toDOM: () => ["strong", 0],
  },
  emphasis: {
    parseDOM: [{ tag: "em" }, { tag: "i" }, { style: "font-style=italic" }],
    toDOM: () => ["em", 0],
  },
  delete: {
    parseDOM: [
      { tag: "del:not([data-change])" },
      { tag: "s" },
      { tag: "strike" },
      { style: "text-decoration=line-through" },
    ],
    toDOM: () => ["del", 0],
  },
  codeSpan: {
    code: true,
    parseDOM: [{ tag: "code" }],
    toDOM: () => ["code", 0],
  },
  softBreak: {
    inclusive: false,
    parseDOM: [{ tag: "span[data-soft-break]" }],
    toDOM: () => ["span", { "data-soft-break": "" }, 0],
  },
} satisfies Record<string, MarkSpec>;

export const documentSchema = new Schema({ nodes, marks });
