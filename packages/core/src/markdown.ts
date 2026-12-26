import {
  Hooks,
  Lexer,
  Marked,
  Tokenizer,
  type Links,
  type Token,
  type TokenizerExtension,
  type Tokens,
  type TokensList,
} from "marked";
import { keepEqual } from "./keep-equal.ts";
import {
  findInlineMath,
  mathEnd,
  maskMath,
  readBlockMath,
  scanMath,
  type BlockMath,
  type FoundMath,
  type MarkdownMath,
} from "./markdown-math.ts";

export type { MarkdownMath } from "./markdown-math.ts";

export interface MarkdownMention {
  type: "mention";
  id: string;
  label: string;
}

export interface MarkdownCode {
  code: string;
  language: string | undefined;
}

export interface MarkdownCitation {
  type: "citation";
  id: string;
  label: string;
}

export type MarkdownInline =
  | MarkdownMention
  | MarkdownCitation
  | MarkdownMath
  | { type: "text"; text: string }
  | { type: "strong" | "emphasis" | "delete"; children: MarkdownInline[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string | null; children: MarkdownInline[] }
  | { type: "break" };

export type MarkdownAlign = "start" | "center" | "end" | null;

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; id?: string; children: MarkdownInline[] }
  | { type: "paragraph" | "text"; children: MarkdownInline[] }
  | { type: "code"; language: string | null; text: string }
  | { type: "diagram"; text: string; open?: true }
  | MarkdownMath
  | { type: "quote"; children: MarkdownBlock[] }
  | {
      type: "list";
      ordered: boolean;
      start: number;
      items: { checked: boolean | null; children: MarkdownBlock[] }[];
    }
  | {
      type: "table";
      align: MarkdownAlign[];
      head: MarkdownInline[][];
      rows: MarkdownInline[][][];
    }
  | { type: "rule" };

export interface MarkdownOptions {
  math?: boolean;
  diagrams?: boolean;
  headingIds?: string;
}

const safeHref = (href: string): string | null => {
  try {
    const { protocol } = new URL(href);
    return protocol === "https:" || protocol === "http:" ? href : null;
  } catch {
    return null;
  }
};

const aligns = { left: "start", center: "center", right: "end" } as const;

const drawn = (token: Tokens.Generic) => {
  const { type, text, source, display } = token;
  const open = token["open"] ? ({ open: true } as const) : {};
  return type === "diagram"
    ? ({ type, text, ...open } as const)
    : ({ type: "math", text, source, display, ...open } as const);
};

const inline = (tokens: readonly Token[] = []): MarkdownInline[] =>
  tokens.flatMap((token): MarkdownInline[] => {
    switch (token.type) {
      case "strong":
        return [{ type: "strong", children: inline((token as Tokens.Strong).tokens) }];
      case "em":
        return [{ type: "emphasis", children: inline((token as Tokens.Em).tokens) }];
      case "del":
        return [{ type: "delete", children: inline((token as Tokens.Del).tokens) }];
      case "codespan":
        return [{ type: "code", text: (token as Tokens.Codespan).text }];
      case "br":
        return [{ type: "break" }];
      case "math":
        return [drawn(token) as MarkdownMath];
      case "mention":
      case "citation": {
        const { type, id, label } = token as Tokens.Generic;
        return [{ type: type as "mention" | "citation", id, label }];
      }
      case "link": {
        const link = token as Tokens.Link;
        return [{ type: "link", href: safeHref(link.href), children: inline(link.tokens) }];
      }
      case "image": {
        const image = token as Tokens.Image;
        return [
          {
            type: "link",
            href: safeHref(image.href),
            children: [{ type: "text", text: image.text || image.href }],
          },
        ];
      }
      case "text": {
        const text = token as Tokens.Text;
        return text.tokens ? inline(text.tokens) : [{ type: "text", text: text.text }];
      }
      case "checkbox":
        return [];
      default:
        return [{ type: "text", text: "text" in token ? String(token["text"]) : token.raw }];
    }
  });

const fenceLanguage = (info: string | undefined) => info?.trim().split(/\s/)[0] || null;

const block = (token: Token): MarkdownBlock[] => {
  switch (token.type) {
    case "heading": {
      const heading = token as Tokens.Heading;
      return [
        {
          type: "heading",
          level: Math.min(Math.max(heading.depth, 1), 6) as 1 | 2 | 3 | 4 | 5 | 6,
          children: inline(heading.tokens),
        },
      ];
    }
    case "paragraph":
      return [{ type: "paragraph", children: inline((token as Tokens.Paragraph).tokens) }];
    case "text": {
      const text = token as Tokens.Text;
      return [
        {
          type: "text",
          children: text.tokens ? inline(text.tokens) : [{ type: "text", text: text.text }],
        },
      ];
    }
    case "code": {
      const code = token as Tokens.Code & { drawn?: Tokens.Generic };
      if (code.drawn) return [drawn(code.drawn)];
      return [{ type: "code", language: fenceLanguage(code.lang), text: code.text }];
    }
    case "math":
      return [drawn(token)];
    case "blockquote":
      return [{ type: "quote", children: blocks((token as Tokens.Blockquote).tokens) }];
    case "list": {
      const list = token as Tokens.List;
      return [
        {
          type: "list",
          ordered: list.ordered,
          start: list.start === "" ? 1 : list.start,
          items: list.items.map((item) => ({
            checked: item.task ? (item.checked ?? false) : null,
            children: blocks(item.tokens),
          })),
        },
      ];
    }
    case "table": {
      const table = token as Tokens.Table;
      return [
        {
          type: "table",
          align: table.align.map((align) => (align ? aligns[align] : null)),
          head: table.header.map((cell) => inline(cell.tokens)),
          rows: table.rows.map((row) => row.map((cell) => inline(cell.tokens))),
        },
      ];
    }
    case "hr":
      return [{ type: "rule" }];
    case "space":
    case "def":
    case "checkbox":
      return [];
    default:
      return [{ type: "paragraph", children: [{ type: "text", text: token.raw.trim() }] }];
  }
};

const blocks = (tokens: readonly Token[]): MarkdownBlock[] => tokens.flatMap(block);

const nestingLimit = 50;

const plain = (raw: string): Token => ({ type: "plain", raw });

const nestsDeeper = (value: unknown, left: number): boolean =>
  typeof value === "object" &&
  value !== null &&
  (Array.isArray(value)
    ? value.some((item) => nestsDeeper(item, left))
    : left === 0 || Object.values(value).some((item) => nestsDeeper(item, left - 1)));

const markLimit = 500;

const hasManyMarks = (source: string, math = false) =>
  (source.match(math ? /\*+|_+|\$+|\\[([]/g : /\*+|_+/g)?.length ?? 0) > markLimit;

const referencePattern = /^\[((?:\\[\s\S]|[^\\[\]])*)\]\((mention|cite):((?:\\[\s\S]|[^\\()])*)\)/;

const unescape = (text: string) => text.replace(/\\([\s\S])/g, "$1");

const reference: TokenizerExtension = {
  name: "reference",
  level: "inline",
  tokenizer(source) {
    const match = referencePattern.exec(source);
    if (!match) return undefined;
    const [raw, label = "", scheme, id = ""] = match;
    const type = scheme === "cite" ? "citation" : "mention";
    return { type, raw, id: unescape(id), label: unescape(label) };
  },
};

const mathToken = ({ length, ...math }: FoundMath, source: string) => ({
  ...math,
  raw: source.slice(0, length),
});

const inlineMath: TokenizerExtension = {
  name: "inlineMath",
  level: "inline",
  start: (source) => source.indexOf("$"),
  tokenizer(source) {
    const { inlineSource } = this.lexer as BoundedLexer;
    const math = findInlineMath(source, inlineSource.at(-source.length - 1));
    return math && mathToken(math, source);
  },
};

const blockMathIn = (lexer: Lexer, rest: string) => {
  const { blockSource, blockMath } = lexer as BoundedLexer;
  return { at: blockSource.length - rest.length, ...blockMath };
};

const blockMath: TokenizerExtension = {
  name: "blockMath",
  level: "block",
  start(source) {
    const { at, nextStart } = blockMathIn(this.lexer, source);
    const start = nextStart(at);
    return start === undefined ? undefined : start - at;
  },
  tokenizer(source) {
    const { at, find } = blockMathIn(this.lexer, source);
    const math = find(at);
    return math && mathToken(math, source);
  },
};

const { defaults } = new Marked({ extensions: [reference] });

const { defaults: mathDefaults } = new Marked({
  extensions: [reference, inlineMath, blockMath],
  tokenizer: {
    lheading(source) {
      const { at, nextStart } = blockMathIn(this.lexer, source);
      return Tokenizer.prototype.lheading.call(
        this,
        source.slice(0, (nextStart(at) ?? Infinity) - at),
      );
    },
  },
});

const fenceMarker = /^ {0,3}(`{3,}|~{3,})/;

const closesFence = (raw: string) => {
  const marker = fenceMarker.exec(raw)?.[1];
  const last = raw.trimEnd().split("\n").slice(1).at(-1)?.trim();
  return marker === undefined || (last?.startsWith(marker) ?? false);
};

const drawnFence = (language: string | null, text: string, options: MarkdownOptions) => {
  const name = language?.toLowerCase();
  if (options.diagrams && name === "mermaid") return { type: "diagram", text } as const;
  if (options.math && name === "math")
    return { type: "math", text, source: text, display: true } as const;
  return undefined;
};

class BoundedLexer extends Lexer {
  inlineSource = "";
  blockSource = "";
  blockMath: BlockMath = readBlockMath("", false);
  readonly drawing: MarkdownOptions;
  readonly isOpen: boolean;

  constructor(drawing: MarkdownOptions, isOpen: boolean) {
    super({ ...(drawing.math ? mathDefaults : defaults) });
    this.drawing = drawing;
    this.isOpen = isOpen;
    if (!drawing.math) return;
    this.options.hooks = Object.assign(new Hooks(), {
      emStrongMask: (masked: string) => maskMath(this.inlineSource, masked),
    });
  }

  override inlineTokens(source: string, tokens: Token[] = []): Token[] {
    if (!hasManyMarks(source, this.drawing.math)) {
      const outer = this.inlineSource;
      this.inlineSource = source;
      super.inlineTokens(source, tokens);
      this.inlineSource = outer;
      return tokens;
    }
    tokens.push({ type: "text", raw: source, text: source });
    return tokens;
  }

  override blockTokens(source: string, tokens?: Token[], clipped?: boolean): Token[];
  override blockTokens(source: string, tokens?: TokensList, clipped?: boolean): TokensList;
  override blockTokens(source: string, tokens: Token[] = [], clipped?: boolean): Token[] {
    const { blockSource, blockMath: outer } = this;
    this.blockSource = source;
    this.blockMath = readBlockMath(source, this.isOpen);
    super.blockTokens(source, tokens, clipped);
    this.blockSource = blockSource;
    this.blockMath = outer;
    for (const token of tokens) {
      if (token.type !== "code") continue;
      const fence = drawnFence(fenceLanguage(token["lang"]), token["text"], this.drawing);
      const open = this.isOpen && !closesFence(token.raw);
      if (fence) Object.assign(token, { drawn: { ...fence, open } });
    }
    return tokens;
  }
}

export type MarkdownLinks = Links;

export const lexMarkdown = (
  source: string,
  links: Links = {},
  options: MarkdownOptions = {},
  isStreaming = false,
): Token[] => {
  const lexer = new BoundedLexer(options, isStreaming);
  Object.assign(lexer.tokens.links, links);
  try {
    return lexer
      .lex(source)
      .map((token) => (nestsDeeper(token, nestingLimit) ? plain(token.raw) : token));
  } catch {
    return [plain(source)];
  }
};

const wordsOf = (nodes: readonly MarkdownInline[]): string =>
  nodes
    .map((node) => {
      if (node.type === "citation") return "";
      if (node.type === "break") return " ";
      if (node.type === "mention") return node.label;
      return "children" in node ? wordsOf(node.children) : node.text;
    })
    .join("");

const slugOf = (words: string) =>
  words
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "") || "section";

const giveHeadingIds = (nodes: readonly MarkdownBlock[], prefix: string) => {
  const taken = new Set<string>();
  const counts = new Map<string, number>();
  const visit = (inside: readonly MarkdownBlock[]) => {
    for (const node of inside) {
      if (node.type === "quote") visit(node.children);
      if (node.type === "list") for (const { children } of node.items) visit(children);
      if (node.type !== "heading") continue;
      const slug = slugOf(wordsOf(node.children));
      let count = counts.get(slug) ?? 1;
      let id = count === 1 ? slug : `${slug}-${count}`;
      while (taken.has(id)) id = `${slug}-${(count += 1)}`;
      counts.set(slug, count);
      taken.add(id);
      node.id = `${prefix}-${id}`;
    }
  };
  visit(nodes);
};

export const parseMarkdown = (source: string, options?: MarkdownOptions): MarkdownBlock[] => {
  const nodes = blocks(lexMarkdown(source, {}, options));
  if (options?.headingIds !== undefined) giveHeadingIds(nodes, options.headingIds);
  return nodes;
};

const openFence = /^ {0,3}(`{3,}|~{3,})([^\n]*)\n?([\s\S]*)$/;

const endOfTarget = (source: string, from: number) => {
  let at = from;
  while (at < source.length && !"()\n".includes(source[at]!)) at += source[at] === "\\" ? 2 : 1;
  return at;
};

const findOpenReference = (
  source: string,
): { start: number; label: string; target?: string } | undefined => {
  let start = -1;
  let at = 0;
  while (at < source.length) {
    const character = source[at];
    if (character === "\\" && at + 1 < source.length && source[at + 1] !== "\n") {
      at += 2;
      continue;
    }
    if (character === "[") start = at;
    else if (character === "\n") start = -1;
    else if (character === "]" && start >= 0) {
      const label = source.slice(start + 1, at);
      if (at + 1 === source.length) return { start, label };
      if (source[at + 1] === "(") {
        const end = endOfTarget(source, at + 2);
        if (end >= source.length) {
          const target = source.slice(at + 2);
          return /^(?:mention:|cite:|[a-z]*$)/.test(target) ? { start, label, target } : undefined;
        }
        at = end;
      }
      start = -1;
      if (source[at] === "\n") continue;
    }
    at += 1;
  }
  return start < 0 ? undefined : { start, label: source.slice(start + 1).replace(/\\$/, "") };
};

const showOpenReference = (source: string, masked: string) => {
  const open = findOpenReference(masked);
  if (!open) return source;
  const { start, label, target } = open;
  const isCitation =
    target?.startsWith("cite:") || (/^\d+$/.test(label) && "cite:".startsWith(target ?? ""));
  const isMention = /^[@#]/.test(label) || start === source.length - 1;
  if (!isCitation && !isMention) return source;
  const isInCode = (source.slice(0, start).match(/`/g)?.length ?? 0) % 2 === 1;
  return isInCode ? source : source.slice(0, start) + (isCitation ? "" : unescape(label));
};

export const repairMarkdown = (source: string, { math = false }: MarkdownOptions = {}): string => {
  const scan =
    math && !hasManyMarks(source, true) ? scanMath(source) : { masked: source, open: undefined };
  const isMathOpen = scan.open !== undefined;
  let repaired = isMathOpen ? source + mathEnd : showOpenReference(source, scan.masked);
  let read = isMathOpen
    ? scan.masked.slice(0, scan.open)
    : showOpenReference(scan.masked, scan.masked);
  read = read.replace(/`{3,}/g, "");
  if ((read.match(/`/g)?.length ?? 0) % 2 === 1) {
    repaired += "`";
    read += "`";
  }
  const outsideCode = read.replace(/`[^`]*`/g, "");
  for (const marker of ["**", "~~", "__"])
    if (outsideCode.split(marker).length % 2 === 0) repaired += marker;
  return repaired;
};

const unclosedFence = (source: string, options: MarkdownOptions): MarkdownBlock | null => {
  const fence = openFence.exec(source);
  if (!fence) return null;
  const [, marker = "", info = "", body = ""] = fence;
  if (body.split("\n").some((line) => line.trim().startsWith(marker))) return null;
  const language = fenceLanguage(info);
  const fenced = drawnFence(language, body, options);
  return fenced ? { ...fenced, open: true } : { type: "code", language, text: body };
};

const endsWithMath = (token: Token | undefined) =>
  token?.type === "math" && (Boolean(token["open"]) || !token.raw.endsWith("\n"));

export interface MarkdownSnapshot {
  settled: readonly MarkdownBlock[];
  pending: readonly MarkdownBlock[];
}

export const createMarkdownStream = (options: MarkdownOptions = {}) => {
  let source = "";
  let offset = 0;
  let settled: MarkdownBlock[] = [];
  let links: Links = {};
  let shown: readonly MarkdownBlock[] = [];
  let finished = false;
  const update = (next: string, done: boolean, restart = false): MarkdownSnapshot => {
    if (restart || !next.startsWith(source)) {
      offset = 0;
      settled = [];
      links = {};
    }
    source = next;
    const tail = source.slice(offset);
    const fence = done ? null : unclosedFence(tail, options);
    if (fence) return { settled, pending: [fence] };
    const tokens = lexMarkdown(tail, links, options, !done);
    const end = tokens.findLastIndex((token) => token.type !== "space");
    const isMathLast = !done && endsWithMath(tokens[end]);
    const isJoined = isMathLast && tokens[end - 1]?.type === "paragraph";
    const last = done ? tokens.length : end - Number(isJoined);
    if (last > 0) {
      const settling = tokens.slice(0, last);
      const found = settling.filter(
        (token): token is Tokens.Def => token.type === "def" && !(token.tag in links),
      );
      if (found.length > 0) {
        for (const { tag, href, title } of found) links = { ...links, [tag]: { href, title } };
        if (offset > 0) {
          offset = 0;
          settled = [];
          return update(next, done);
        }
      }
      const isFinal = done || !(options.math || options.diagrams);
      const final = isFinal ? settling : lexMarkdown(tail, links, options).slice(0, last);
      settled = [...settled, ...blocks(final)];
      offset += settling.reduce((length, token) => length + token.raw.length, 0);
    }
    if (done) return { settled, pending: [] };
    if (isMathLast) return { settled, pending: blocks(tokens.slice(Math.max(last, 0))) };
    const rest = source.slice(offset);
    const open = unclosedFence(rest, options);
    if (open) return { settled, pending: [open] };
    const repaired = repairMarkdown(rest, options);
    return {
      settled,
      pending: blocks(
        repaired === rest && last <= 0 ? tokens : lexMarkdown(repaired, links, options, true),
      ),
    };
  };
  return (next: string, done = false): MarkdownSnapshot => {
    const { settled: fixed, pending } = update(next, done, finished && next !== source);
    finished = done;
    const nodes = [...fixed, ...pending];
    if (options.headingIds !== undefined) giveHeadingIds(nodes, options.headingIds);
    shown = keepEqual(shown, nodes);
    settled = shown.slice(0, fixed.length);
    return { settled, pending: shown.slice(fixed.length) };
  };
};
