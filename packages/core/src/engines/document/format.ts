import type { Token, Tokens } from "marked";
import { Fragment, type Node } from "prosemirror-model";
import { lexMarkdown, type MarkdownLinks } from "../../markdown.ts";
import {
  isSoftBreak,
  readInline,
  runsKey,
  runsOf,
  simplerRuns,
  writeInline,
  type InlineStyle,
  type Run,
} from "./inline.ts";
import { documentSchema as schema } from "./schema.ts";

const { nodes } = schema;

interface Style {
  gap?: string | undefined;
  before?: string | undefined;
  marker?: string | undefined;
  lead?: string | undefined;
  pad?: number | undefined;
  loose?: boolean | undefined;
  numbering?: "counted" | "repeated" | "own" | undefined;
  number?: number | undefined;
  original?: string | undefined;
  text?: string | undefined;
  prefix?: string | undefined;
  fence?: string | undefined;
  info?: string | undefined;
  indented?: boolean | undefined;
  underline?: string | undefined;
  divider?: string | undefined;
}

export interface DocumentPart {
  node: Node;
  at: number;
  from: number;
  to: number;
}

export interface DocumentText {
  source: string;
  parts: readonly DocumentPart[];
}

export interface DocumentUpdate {
  from: number;
  to: number;
  nodes: readonly Node[];
  adopt: (doc: Node) => void;
}

export interface DocumentFormat {
  read: (source: string) => Node;
  write: (doc: Node) => string;
  text: (doc: Node) => DocumentText;
  readBlocks: (source: string) => readonly Node[];
  writeBlocks: (blocks: readonly Node[]) => string;
  follow: (before: Node, after: Node) => void;
  adopt: (read: Node, shown: Node) => void;
  update: (text: DocumentText, next: string) => DocumentUpdate | null;
  withBlock: (read: Node, index: number, block: Node) => Node;
}

const aligns = { left: "start", center: "center", right: "end" } as const;
const dividers = { start: ":---", center: ":---:", end: "---:" } as const;
const frontMatter = /^---\n[\s\S]*?\n(?:---|\.\.\.)[ \t]*(?=\n|$)/;
const itemStart = /^( {0,3})([-*+]|\d{1,9}[.)])( *)/;

const withoutBlankTail = (text: string) => {
  let end = text.length;
  while (end > 0 && " \t\n".includes(text[end - 1]!)) end -= 1;
  return text.slice(0, end);
};

const isList = (node: Node) => node.type === nodes.bulletList || node.type === nodes.orderedList;

const joining = new Set([nodes.paragraph, nodes.quote, nodes["table"]]);

const indentLines = (text: string, indent: string) => text.replace(/\n(?=[^\n])/g, `\n${indent}`);

const linesOf = (runs: readonly Run[]): { runs: Run[]; hard: boolean }[] => {
  const lines: { runs: Run[]; hard: boolean }[] = [{ runs: [], hard: false }];
  for (const run of runs) {
    const isHard = run.node.type === nodes.break && run.node.attrs["source"] === null;
    if (!isHard && !isSoftBreak(run)) {
      lines.at(-1)!.runs.push(run);
      continue;
    }
    lines.at(-1)!.hard = isHard;
    lines.push({
      runs: run.text.length > 1 ? [{ ...run, text: run.text.slice(1) }] : [],
      hard: false,
    });
  }
  return lines;
};

const lineKey = ({ runs, hard }: { runs: readonly Run[]; hard: boolean }) =>
  `${hard ? "hard" : "soft"}${runsKey(runsOf(runs.map(({ node, text, marks }) => (node.isText ? schema.text(text, marks) : node))))}`;

const numberingOf = (numbers: readonly (number | undefined)[]) => {
  const [first] = numbers;
  if (first === undefined || numbers.every((number, index) => number === first + index))
    return "counted";
  return numbers.every((number) => number === first) ? "repeated" : "own";
};

const contentOf = (line: string) => line.replace(/^[\s>]+/, "").trimEnd();

const withOldEdges = (written: string, original: string | undefined) => {
  const lines = written.split("\n");
  const old = original?.split("\n") ?? [];
  return lines.length === old.length
    ? lines
        .map((line, index) => (contentOf(line) === contentOf(old[index]!) ? old[index]! : line))
        .join("\n")
    : written;
};

const keyOf = (node: Node) => JSON.stringify(node.toJSON());

const otherMarker = (marker: string) =>
  marker === "." ? ")" : marker === ")" ? "." : marker === "-" ? "*" : "-";

const plainText = (node: Node) =>
  node.textBetween(0, node.content.size, undefined, (leaf) =>
    leaf.type === nodes.break ? "\n" : "\uFFFC",
  );

const matchesSource = (plain: string, written: string) =>
  plain === written || (/\s/.test(plain) && /\s/.test(written));

const mapFrom = (text: readonly string[], source: readonly string[], count: number) => {
  let at = 0;
  for (let index = 0; index < count; index += 1) {
    if (text[index] === "\uFFFC") continue;
    while (at < source.length && !matchesSource(text[index]!, source[at]!)) at += 1;
    if (at === source.length) return null;
    at += 1;
  }
  return at;
};

const splices = (source: string, old: string, next: string): string[] => {
  if (old === next) return [];
  let head = 0;
  while (head < old.length && head < next.length && old[head] === next[head]) head += 1;
  let tail = 0;
  while (
    tail < old.length - head &&
    tail < next.length - head &&
    old.at(-1 - tail) === next.at(-1 - tail)
  )
    tail += 1;
  const added = next.slice(head, next.length - tail);
  if (/[\uFFFC\n]/.test(added)) return [];
  const text = old.split("");
  const letters = source.split("");
  const reversed = letters.toReversed();
  const hasRemoved = old.length > head + tail;
  const start = mapFrom(text, letters, hasRemoved ? head + 1 : head);
  const end = mapFrom(text.toReversed(), reversed, hasRemoved ? tail + 1 : tail);
  if (start === null || end === null) return [];
  const last = source.length - end;
  if (hasRemoved)
    return last < start - 1 ? [] : [source.slice(0, start - 1) + added + source.slice(last + 1)];
  return [...new Set([start, last])].map((at) => source.slice(0, at) + added + source.slice(at));
};

const isSameOutline = (a: Node, b: Node): boolean =>
  a === b ||
  (a.sameMarkup(b) &&
    (a.isTextblock ||
      (a.childCount === b.childCount &&
        a.children.every((child, index) => isSameOutline(child, b.child(index))))));

const hasSameReading = (a: Node, b: Node): boolean => {
  if (!a.sameMarkup(b)) return false;
  if (a.type.spec.code) return a.textContent === b.textContent;
  if (a.isTextblock) return runsKey(runsOf(a.content)) === runsKey(runsOf(b.content));
  return (
    a.childCount === b.childCount &&
    a.children.every((child, index) => hasSameReading(child, b.child(index)))
  );
};

const styles: readonly InlineStyle[] = (["none", "some", "all"] as const).flatMap((escaping) =>
  (["_", "*"] as const).map((emphasis) => ({ escaping, emphasis, inCell: false })),
);

export const createDocumentFormat = (): DocumentFormat => {
  const sources = new WeakMap<Node, string>();
  const known = new Map<string, string>();
  const shapes = new WeakMap<Node, Style>();
  let links: MarkdownLinks = {};
  let isChecking = false;
  let head = "";
  let tail = "";
  let given: readonly string[] = [];

  const remember = (node: Node, source: string, style?: Style) => {
    if (!isChecking) {
      sources.set(node, source);
      known.set(keyOf(node), source);
    }
    if (style) shapes.set(node, style);
    return node;
  };

  const sourceOf = (node: Node) => sources.get(node) ?? known.get(keyOf(node));

  const rememberLines = (content: Fragment, source: string) => {
    const lines = linesOf(runsOf(content));
    const written = source.split("\n");
    if (isChecking || lines.length !== written.length) return;
    for (const [index, line] of lines.entries()) known.set(lineKey(line), written[index]!);
  };

  const readList = (token: Tokens.List): Node => {
    const items = token.items.map((item, index) => {
      const [, lead = "", marker = "-", space = ""] = itemStart.exec(item.raw) ?? [];
      const source = withoutBlankTail(item.raw);
      const emptyBox = /^\[([ xX])\]\s*$/.exec(item.text)?.[1];
      const isTask = item.task || emptyBox !== undefined;
      const content = emptyBox === undefined ? readTokens(item.tokens) : [];
      const node = nodes.listItem.create(
        { checked: isTask ? (item.checked ?? /x/i.test(emptyBox ?? "")) : null },
        content.length > 0 ? content : nodes.paragraph.create(),
      );
      return remember(node, source, {
        lead,
        marker,
        number: token.ordered ? Number.parseInt(marker, 10) : undefined,
        pad: Math.min(Math.max(space.length, 1), 4),
        gap: index === token.items.length - 1 ? undefined : item.raw.slice(source.length),
      });
    });
    const numbers = items.map((item) => shapes.get(item)!.number);
    const list = token.ordered
      ? nodes.orderedList.create({ start: token.start === "" ? 1 : token.start }, items)
      : nodes.bulletList.create(null, items);
    shapes.set(list, {
      loose: token.loose,
      marker: shapes.get(items[0]!)!.marker!.at(-1),
      numbering: numberingOf(numbers),
    });
    return list;
  };

  const readTable = (token: Tokens.Table, source: string): Node => {
    const lines = source.split("\n");
    const rows = [token.header, ...token.rows].map((cells, index) => {
      const type = index === 0 ? nodes["table_header"]! : nodes["table_cell"]!;
      const row = nodes["table_row"]!.create(
        null,
        cells.map((cell, column) => {
          const align = token.align[column];
          return type.create({ align: align ? aligns[align] : null }, [...readInline(cell.tokens)]);
        }),
      );
      return remember(row, lines[index === 0 ? 0 : index + 1] ?? "");
    });
    const table = nodes["table"]!.create(null, rows);
    shapes.set(table, { divider: lines[1] });
    return table;
  };

  const readBlock = (token: Token, source: string): Node => {
    switch (token.type) {
      case "heading": {
        const heading = nodes.heading.create({ level: token["depth"] }, [
          ...readInline((token as Tokens.Heading).tokens),
        ]);
        shapes.set(heading, { underline: /\n( {0,3}(?:=+|-+)[ \t]*)$/.exec(source)?.[1] });
        return heading;
      }
      case "paragraph":
      case "text": {
        const inline = token.tokens ?? [{ type: "text", raw: token.raw, text: token["text"] }];
        const paragraph = nodes.paragraph.create(null, [...readInline(inline)]);
        rememberLines(paragraph.content, source);
        return paragraph;
      }
      case "code": {
        const fence = /^ {0,3}(`{3,}|~{3,})([^\n]*)/.exec(token.raw);
        const language = /^\S+/.exec(token["lang"] ?? "")?.[0] ?? null;
        const isClosed = !fence || new RegExp(`\\n {0,3}${fence[1]}[^\\n]*$`).test(source);
        const text = isClosed ? token["text"].replace(/\n$/, "") : token["text"];
        const code = nodes.code.create({ language }, text === "" ? null : schema.text(text));
        shapes.set(code, {
          fence: fence?.[1],
          info: fence?.[2],
          indented: !fence,
          lead: fence ? /^ */.exec(token.raw)![0] : undefined,
        });
        return code;
      }
      case "blockquote": {
        const content = readTokens((token as Tokens.Blockquote).tokens);
        const quote = nodes.quote.create(
          null,
          content.length > 0 ? content : nodes.paragraph.create(),
        );
        shapes.set(quote, { prefix: /^ {0,3}> ?/.exec(token.raw)?.[0] });
        return quote;
      }
      case "list":
        return readList(token as Tokens.List);
      case "table":
        return readTable(token as Tokens.Table, source);
      case "hr":
        return nodes.rule.create();
      default:
        return nodes.raw.create(null, source === "" ? null : schema.text(source));
    }
  };

  const readTokens = (tokens: readonly Token[], onStart?: (space: string) => void): Node[] => {
    const read: Node[] = [];
    let box = "";
    for (const token of tokens) {
      if (token.type === "checkbox") {
        box = token.raw;
        continue;
      }
      const last = read.at(-1);
      const addGap = (space: string) => {
        if (!last) onStart?.(space);
        else {
          const style = shapes.get(last) ?? {};
          shapes.set(last, { ...style, gap: (style.gap ?? "") + space });
        }
      };
      if (token.type === "space") {
        addGap(token.raw);
        continue;
      }
      const inner = "tokens" in token ? token.tokens?.[0] : undefined;
      const checkbox = box || (inner?.type === "checkbox" ? inner.raw : "");
      box = "";
      const raw = token.raw.startsWith(checkbox) ? token.raw.slice(checkbox.length) : token.raw;
      const source = withoutBlankTail(raw);
      const node = readBlock(token, source);
      remember(node, source);
      shapes.set(node, { ...shapes.get(node), gap: raw.slice(source.length) });
      if (last) shapes.set(last, { ...shapes.get(last), before: node.type.name });
      read.push(node);
    }
    return read;
  };

  const withEdges = (node: Node, written: string) => {
    const restored = withOldEdges(written, shapes.get(node)?.original);
    if (restored === written) return written;
    isChecking = true;
    const [first, ...rest] = readTokens(lexMarkdown(restored, links));
    isChecking = false;
    const read = node.type === nodes.listItem ? first?.firstChild : first;
    return read && rest.length === 0 && hasSameReading(read, node) ? restored : written;
  };

  const reads = (source: string, wanted: string, inCell: boolean) => {
    const text = inCell ? `| ${source} |\n| --- |` : source;
    const tokens = lexMarkdown(text, links);
    if (tokens.length !== 1) return source === "" && wanted === "[]";
    const [token] = tokens;
    const inline = inCell
      ? (token as Tokens.Table).header?.[0]?.tokens
      : token!.type === "paragraph"
        ? token!.tokens
        : undefined;
    if (!inline || (inCell && (token as Tokens.Table).header.length !== 1)) return false;
    return runsKey(runsOf(readInline(inline))) === wanted;
  };

  const writeText = (node: Node, inCell = false, oneLine = inCell): string => {
    const runs = runsOf(node.content);
    if (runs.length === 0) return "";
    const flat = oneLine
      ? runsOf(
          runs.map(({ node: own, text, marks }) =>
            own.isText
              ? schema.text(
                  text,
                  marks.filter(({ type }) => type !== schema.marks.softBreak),
                )
              : own,
          ),
        )
      : runs;
    const wanted = runsKey(flat);
    const tries = styles.map((style) => ({ ...style, inCell: oneLine }));
    if (!oneLine) {
      const lines = linesOf(flat);
      const sourceLines = lines.map((line) => known.get(lineKey(line)));
      if (lines.length > 1 && sourceLines.some((line) => line !== undefined))
        for (const style of tries) {
          const text = lines
            .map((line, index) => {
              const written = sourceLines[index] ?? writeInline(line.runs, style);
              return sourceLines[index] === undefined && line.hard ? `${written}\\` : written;
            })
            .join("\n");
          if (reads(text, wanted, false)) return text;
        }
    }
    for (const simpler of [null, ...simplerRuns]) {
      const shown = simpler ? simpler(flat) : flat;
      const key = shown === flat ? wanted : runsKey(shown);
      for (const style of tries) {
        const text = writeInline(shown, style);
        if (reads(text, key, inCell)) return text;
      }
    }
    return writeInline(flat, tries.at(-1)!);
  };

  const spliced = (node: Node, isSame: (candidate: string) => boolean) => {
    const { original, text } = shapes.get(node) ?? {};
    if (original === undefined || text === undefined) return undefined;
    return splices(original, text, plainText(node)).find(isSame);
  };

  const splicedBlock = (node: Node) => {
    const wanted = runsKey(runsOf(node.content));
    return spliced(node, (candidate) => {
      const [token, ...rest] = lexMarkdown(candidate, links);
      const isSameKind =
        node.type === nodes.heading
          ? token?.type === "heading" && token["depth"] === node.attrs["level"]
          : token?.type === "paragraph";
      return (
        isSameKind &&
        rest.length === 0 &&
        runsKey(runsOf(readInline((token as Tokens.Paragraph).tokens))) === wanted
      );
    });
  };

  const splicedRow = (row: Node) =>
    spliced(row, (candidate) => {
      const divider = `|${" --- |".repeat(row.childCount)}`;
      const [table, ...rest] = lexMarkdown(`${candidate}\n${divider}`, links);
      return (
        table?.type === "table" &&
        rest.length === 0 &&
        (table as Tokens.Table).header.every(
          (cell, index) =>
            runsKey(runsOf(readInline(cell.tokens))) === runsKey(runsOf(row.child(index).content)),
        )
      );
    });

  const writeCode = (node: Node) => {
    const { fence, info, indented, lead = "" } = shapes.get(node) ?? {};
    const text = node.textContent;
    const { language } = node.attrs;
    if (indented && !language && /^\S/.test(text) && /\S$/.test(text))
      return `    ${indentLines(text, "    ")}`;
    const mark = fence?.[0] ?? "`";
    const longest = Math.max(
      0,
      ...(text.match(mark === "~" ? /~+/g : /`+/g) ?? []).map((run) => run.length),
    );
    const bars = mark.repeat(Math.max(fence?.length ?? 3, longest + 1, 3));
    const isSameLanguage = (/^\s*(\S+)/.exec(info ?? "")?.[1] ?? null) === language;
    const opening = `${bars}${isSameLanguage ? (info ?? "") : (language ?? "")}`;
    return `${lead}${indentLines(`${opening}\n${text}${text === "" ? "" : "\n"}${bars}`, lead)}`;
  };

  const writeTable = (table: Node) => {
    const [header, ...rows] = table.children.map((row) => {
      const source =
        sourceOf(row) ??
        splicedRow(row) ??
        `| ${row.children.map((cell) => writeText(cell, true)).join(" | ")} |`;
      sources.set(row, source);
      return source;
    });
    const cells = table.firstChild!.children;
    const alignment = cells.map((cell) => (cell.attrs["align"] as keyof typeof dividers) ?? null);
    const kept = shapes.get(table)?.divider;
    const [read] = kept ? lexMarkdown(`${header}\n${kept}`) : [];
    const isKept =
      read?.type === "table" &&
      JSON.stringify((read as Tokens.Table).align.map((side) => (side ? aligns[side] : null))) ===
        JSON.stringify(alignment);
    const divider = isKept
      ? kept
      : `| ${alignment.map((side) => (side ? dividers[side] : "---")).join(" | ")} |`;
    return [header, divider, ...rows].join("\n");
  };

  const writeList = (list: Node, marker: string) => {
    const { loose = false, numbering = "counted" } = shapes.get(list) ?? {};
    const isOrdered = list.type === nodes.orderedList;
    const start = Number(list.attrs["start"]);
    let last = start - 1;
    return list.children
      .map((item, index) => {
        const counted = numbering === "repeated" ? start : last + 1;
        const number = numbering === "own" ? (shapes.get(item)?.number ?? counted) : counted;
        last = number;
        const mark = isOrdered ? `${number}${marker}` : marker;
        const own = shapes.get(item) ?? {};
        const source = sourceOf(item);
        const [found, lead = "", old = ""] = (source && itemStart.exec(source)) || [];
        const gap =
          index === list.childCount - 1
            ? ""
            : own.gap?.includes("\n")
              ? own.gap
              : loose
                ? "\n\n"
                : "\n";
        if (source !== undefined && found !== undefined && old.length === mark.length)
          return `${lead}${mark}${source.slice(lead.length + old.length)}${gap}`;
        const opening = `${own.lead ?? ""}${mark}${" ".repeat(own.pad ?? 1)}`;
        const checked = item.attrs["checked"];
        const isTask = checked !== null && item.firstChild?.type === nodes.paragraph;
        const box = !isTask ? "" : checked ? "[x] " : "[ ] ";
        const body = writeBlocks(item.children, loose);
        const written =
          `${opening}${box}${indentLines(body, " ".repeat(opening.length))}`.trimEnd();
        return withEdges(item, written) + gap;
      })
      .join("");
  };

  const markerOf = (list: Node) =>
    shapes.get(list)?.marker ?? (list.type === nodes.orderedList ? "." : "-");

  const writeBlock = (node: Node): string => {
    switch (node.type) {
      case nodes.paragraph:
        return splicedBlock(node) ?? writeText(node);
      case nodes.heading: {
        const kept = splicedBlock(node);
        if (kept !== undefined) return kept;
        const text = writeText(node, false, true);
        const level = node.attrs["level"] as number;
        const { underline } = shapes.get(node) ?? {};
        return underline && text !== "" && level === (underline.includes("=") ? 1 : 2)
          ? `${text}\n${underline}`
          : `${"#".repeat(level)} ${text}`.trimEnd();
      }
      case nodes.quote: {
        const prefix = shapes.get(node)?.prefix ?? "> ";
        return writeBlocks(node.children, true)
          .split("\n")
          .map((line) => (line === "" ? prefix.trimEnd() : prefix + line))
          .join("\n");
      }
      case nodes.code:
        return writeCode(node);
      case nodes.raw:
        return node.textContent;
      case nodes.rule:
        return "---";
      case nodes["table"]:
        return writeTable(node);
      default:
        return writeList(node, markerOf(node));
    }
  };

  const gapAfter = (node: Node, next: Node, loose: boolean) => {
    const { gap, before } = shapes.get(node) ?? {};
    const isBlank = gap !== undefined && /\n[ \t]*\n/.test(gap);
    const joins = node.type === next.type && joining.has(node.type);
    if (gap?.includes("\n") && (isBlank || (before === next.type.name && !joins))) return gap;
    return !loose && isList(next) ? "\n" : "\n\n";
  };

  const writeEach = (
    children: readonly Node[],
    loose: boolean,
    visit?: (node: Node, from: number, to: number, index: number) => void,
  ): string => {
    let out = "";
    let last: { node: Node; marker?: string | undefined } | undefined;
    for (const [index, node] of children.entries()) {
      const cached = sourceOf(node);
      let source = cached ?? withEdges(node, writeBlock(node));
      let marker = isList(node) ? markerOf(node) : undefined;
      if (marker && last?.node.type === node.type && last.marker === marker) {
        marker = otherMarker(marker);
        source = writeList(node, marker);
      }
      if (cached === undefined) sources.set(node, source);
      if (source === "") {
        visit?.(node, out.length, out.length, index);
        continue;
      }
      if (last) {
        const looksUnderlined = last.node.isTextblock && /^-[ \t]*(?:\n|$)/.test(source);
        out += looksUnderlined ? "\n\n" : gapAfter(last.node, node, loose);
      }
      const from = out.length;
      out += source;
      visit?.(node, from, out.length, index);
      last = { node, marker };
    }
    return out;
  };

  const writeBlocks = (children: readonly Node[], loose: boolean) => writeEach(children, loose);

  const inFileLines = (text: string) => {
    if (given.length === 0) return text;
    const lines = text.split("\n");
    const isKept = (index: number, old: number) => given[old]?.replace(/\r$/, "") === lines[index];
    const shift = given.length - lines.length;
    let start = 0;
    while (start < lines.length && isKept(start, start)) start += 1;
    let end = lines.length;
    while (end > start && isKept(end - 1, end - 1 + shift)) end -= 1;
    const isUsual = given.filter((line) => line.endsWith("\r")).length * 2 >= given.length - 1;
    return lines
      .map((line, index) => {
        const isLast = index === lines.length - 1;
        const old = index < start ? given[index] : index >= end ? given[index + shift] : undefined;
        return old ?? (isUsual && !isLast ? `${line}\r` : line);
      })
      .join("\n");
  };

  const readBlocks = (source: string): Node[] => {
    const text = source.replaceAll("\r\n", "\n");
    return readTokens(lexMarkdown(text, links));
  };

  const carry = (from: Node | undefined, to: Node | undefined, part: "all" | "gap" | "look") => {
    if (!from || !to || from === to) return;
    const { gap, before: following, original, text: _, ...look } = shapes.get(from) ?? {};
    const kept = from.type === to.type ? look : {};
    const isSame = part === "all" && from.type === to.type && isSameOutline(from, to);
    const isText = to.isTextblock || to.type === nodes["table_row"];
    const old = isText ? (sourceOf(from) ?? original) : (original ?? sourceOf(from));
    shapes.set(to, {
      ...shapes.get(to),
      ...(part === "gap" ? {} : kept),
      ...(part === "look" ? {} : { gap, before: following }),
      original: isSame ? old : undefined,
      text: isSame && isText ? plainText(from) : undefined,
    });
    if (part !== "gap" && !to.isTextblock) follow(from, to);
  };

  const follow = (before: Node, after: Node) => {
    if (before === after || before.isTextblock !== after.isTextblock) return;
    const old = before.children;
    const next = after.children;
    let start = 0;
    while (start < old.length && start < next.length && old[start] === next[start]) start += 1;
    let end = 0;
    while (
      end < old.length - start &&
      end < next.length - start &&
      old.at(-1 - end) === next.at(-1 - end)
    )
      end += 1;
    const oldMiddle = old.slice(start, old.length - end);
    const middle = next.slice(start, next.length - end);
    if (oldMiddle.length === middle.length)
      for (const [index, node] of oldMiddle.entries()) carry(node, middle[index], "all");
    else {
      carry(oldMiddle[0], middle[0], "look");
      if (middle.length > 1 && oldMiddle.length > 1) carry(oldMiddle.at(-1), middle.at(-1), "look");
      carry(oldMiddle.at(-1), middle.at(-1), "gap");
    }
  };

  const adopt = (read: Node, shown: Node) => {
    if (read === shown || !read.sameMarkup(shown)) return;
    const source = sources.get(read);
    const shape = shapes.get(read);
    if (source !== undefined && read.eq(shown)) sources.set(shown, source);
    else sources.delete(shown);
    if (shape) shapes.set(shown, shape);
    if (read.isTextblock) return;
    for (const [index, child] of shown.children.entries())
      if (read.maybeChild(index)) adopt(read.child(index), child);
  };

  const update = ({ source, parts }: DocumentText, next: string): DocumentUpdate | null => {
    const shortest = Math.min(source.length, next.length);
    let start = 0;
    while (start < shortest && source[start] === next[start]) start += 1;
    let end = 0;
    while (end < shortest - start && source.at(-1 - end) === next.at(-1 - end)) end += 1;
    const first = parts.findLastIndex(({ to }) => to < start);
    const last = parts.findIndex(({ from }) => from > source.length - end);
    const before = parts[first];
    const after = parts[last];
    if (!before || !after || before.from === before.to || after.from === after.to) return null;
    const text = next.slice(before.from, after.to + next.length - source.length);
    const old = source.slice(before.from, after.to);
    if ([text, old].some((part) => /\r|^ {0,3}\[[^\]]+\]:/m.test(part))) return null;
    const read = readTokens(lexMarkdown(text, links));
    const [opening, ...rest] = read;
    const closing = rest.pop();
    if (!opening?.eq(before.node) || !closing?.eq(after.node)) return null;
    return {
      from: before.at + before.node.nodeSize,
      to: after.at,
      nodes: rest,
      adopt: (doc) => {
        const { gap, before: following } = shapes.get(opening)!;
        shapes.set(before.node, { ...shapes.get(before.node), gap, before: following });
        for (const [index, node] of rest.entries()) {
          const shown = doc.maybeChild(first + 1 + index);
          if (shown) adopt(node, shown);
        }
      },
    };
  };

  const withBlock = (read: Node, index: number, block: Node) => {
    const same = read.child(index);
    const { gap, before } = shapes.get(same) ?? {};
    sources.set(block, sourceOf(same)!);
    shapes.set(block, { ...shapes.get(block), gap, before });
    return read.copy(read.content.replaceChild(index, block));
  };

  const textOf = (doc: Node): DocumentText => {
    const parts: DocumentPart[] = [];
    const positions: number[] = [];
    doc.forEach((_, offset) => positions.push(offset));
    const body = writeEach(doc.children, true, (node, from, to, index) =>
      parts.push({
        node,
        at: positions[index]!,
        from: from + head.length,
        to: to + head.length,
      }),
    );
    return { source: body === "" ? "" : head + body + tail, parts };
  };

  return {
    read: (source) => {
      given = source.includes("\r\n") ? source.split("\n") : [];
      const text = source.replaceAll("\r\n", "\n");
      tail = text.slice(withoutBlankTail(text).length);
      head = "";
      links = {};
      const matter = frontMatter.exec(text)?.[0] ?? "";
      const tokens = lexMarkdown(text.slice(matter.length), links);
      for (const token of tokens)
        if (token.type === "def")
          links[token["tag"]] ??= { href: token["href"], title: token["title"] };
      const front = matter ? [remember(nodes.raw.create(null, schema.text(matter)), matter)] : [];
      const content = readTokens(tokens, (space) => {
        if (front[0]) shapes.set(front[0], { gap: space });
        else head += space;
      });
      if (front[0] && content[0])
        shapes.set(front[0], { ...shapes.get(front[0]), before: content[0].type.name });
      const all = [...front, ...content];
      return nodes.doc.create(null, all.length > 0 ? all : nodes.paragraph.create());
    },
    write: (doc) => inFileLines(textOf(doc).source),
    text: textOf,
    readBlocks,
    writeBlocks: (blocks) => writeBlocks(blocks, true),
    follow,
    adopt,
    update,
    withBlock,
  };
};
