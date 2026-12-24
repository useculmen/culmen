import { Fragment, type Mark, type MarkType, type Node } from "prosemirror-model";
import type { Token, Tokens } from "marked";
import { documentSchema as schema } from "./schema.ts";

const { marks, nodes } = schema;
const lineBreak = /^<br\s*\/?>$/i;

const textNodes = (text: string, outer: readonly Mark[]): Node[] =>
  text
    .split("\n")
    .flatMap((line, index) => [
      ...(index === 0 ? [] : [schema.text(" ", marks.softBreak.create().addToSet(outer))]),
      ...(line === "" ? [] : [schema.text(line, outer)]),
    ]);

export const readInline = (
  tokens: readonly Token[] = [],
  outer: readonly Mark[] = [],
): readonly Node[] =>
  tokens.flatMap((token): readonly Node[] => {
    const inside = (mark: Mark) =>
      readInline((token as Tokens.Generic).tokens, mark.addToSet(outer));
    switch (token.type) {
      case "strong":
        return inside(marks.strong.create());
      case "em":
        return inside(marks.emphasis.create());
      case "del":
        return inside(marks.delete.create());
      case "link":
        return inside(marks.link.create({ href: token["href"], title: token["title"] || null }));
      case "codespan":
        return textNodes(token["text"], marks.codeSpan.create().addToSet(outer));
      case "br":
        return [nodes.break.create(null, null, outer)];
      case "checkbox":
        return [];
      case "image":
        return [
          nodes.image.create(
            { src: token["href"], alt: token["text"], title: token["title"] || null },
            null,
            outer,
          ),
        ];
      case "mention":
      case "citation":
        return [
          nodes.reference.create(
            { kind: token.type, id: token["id"], label: token["label"] },
            null,
            outer,
          ),
        ];
      case "html":
        return lineBreak.test(token.raw)
          ? [nodes.break.create({ source: token.raw }, null, outer)]
          : [nodes.html.create({ source: token.raw }, null, outer)];
      case "text":
        return (token as Tokens.Text).tokens
          ? readInline((token as Tokens.Text).tokens, outer)
          : textNodes(token["text"], outer);
      default:
        return textNodes("text" in token ? String(token["text"]) : token.raw, outer);
    }
  });

export interface Run {
  node: Node;
  text: string;
  marks: readonly Mark[];
}

const isBlank = (run: Run) => run.node.isText && run.text.trim() === "";

const around = new Set([marks.link, marks.strong, marks.emphasis, marks.delete]);

const sameMarks = (a: readonly Mark[], b: readonly Mark[]) =>
  a.length === b.length && a.every((mark, index) => mark.eq(b[index]!));

const hasCode = (run: Run) => marks.codeSpan.isInSet(run.marks) !== undefined;

export const isSoftBreak = (run: Run): boolean => marks.softBreak.isInSet(run.marks) !== undefined;

const isLineEnd = (run: Run | undefined) =>
  run !== undefined &&
  (isSoftBreak(run) || (run.node.type === nodes.break && run.node.attrs["source"] === null));

const isSpace = (run: Run) => isLineEnd(run) || (isBlank(run) && !hasCode(run));

const withSharedMarks = (runs: readonly Run[]): Run[] =>
  runs.map((run, index) => {
    if (!isSpace(run)) return run;
    const before = runs.slice(0, index).findLast((other) => !isSpace(other));
    const after = runs.slice(index + 1).find((other) => !isSpace(other));
    const shared = (before?.marks ?? []).filter(
      (mark) => around.has(mark.type) && after?.marks.some((other) => other.eq(mark)),
    );
    const own = run.marks.filter((mark) => !around.has(mark.type));
    return { ...run, marks: shared.reduce((set, mark) => [...mark.addToSet(set)], own) };
  });

const splitEdges = (node: Node): Run[] => {
  const isSoft = marks.softBreak.isInSet(node.marks) !== undefined;
  const own = isSoft || !node.isText ? marks.codeSpan.removeFromSet(node.marks) : node.marks;
  if (!node.isText) return [{ node, text: "", marks: own }];
  const text = node.text!.replaceAll("\n", " ");
  if (marks.codeSpan.isInSet(own)) return [{ node, text, marks: own }];
  const rest = text.trimStart();
  const inner = rest.trimEnd();
  return [text.slice(0, text.length - rest.length), inner, rest.slice(inner.length)]
    .filter((part) => part !== "")
    .map((part) => ({ node, text: part, marks: own }));
};

const isTrimmed = (run: Run | undefined) =>
  run !== undefined && (run.node.type === nodes.break || (isBlank(run) && !hasCode(run)));

const withoutLineEdges = (runs: readonly Run[]): Run[] =>
  runs.flatMap((run, index) => {
    if (!run.node.isText || hasCode(run) || isSoftBreak(run)) return [run];
    const start = isLineEnd(runs[index - 1]) ? run.text.trimStart() : run.text;
    const text = isLineEnd(runs[index + 1]) ? start.trimEnd() : start;
    return text === "" ? [] : [{ ...run, text }];
  });

const joinRuns = (runs: readonly Run[]): Run[] =>
  runs.reduce<Run[]>((done, run) => {
    const last = done.at(-1);
    if (last?.node.isText && run.node.isText && sameMarks(last.marks, run.marks))
      done[done.length - 1] = { ...last, text: last.text + run.text };
    else done.push(run);
    return done;
  }, []);

export const runsOf = (content: Fragment | readonly Node[]): Run[] => {
  const found: Run[] = [];
  Fragment.from(content as Node[]).forEach((node) => found.push(...splitEdges(node)));
  const runs = withSharedMarks(withoutLineEdges(found));
  while (isTrimmed(runs[0]) && runs[0]!.node.type !== nodes.break) runs.shift();
  while (isTrimmed(runs.at(-1))) runs.pop();
  const joined = joinRuns(runs);
  const [first] = joined;
  const last = joined.at(-1);
  if (first?.node.isText && !hasCode(first)) joined[0] = { ...first, text: first.text.trimStart() };
  if (last?.node.isText && !hasCode(last))
    joined[joined.length - 1] = { ...joined.at(-1)!, text: joined.at(-1)!.text.trimEnd() };
  return joined;
};

export const runsKey = (runs: readonly Run[]): string =>
  JSON.stringify(
    runs.map(({ node, text, marks: own }) => [
      node.isText ? text : [node.type.name, node.attrs],
      own.map((mark) => [mark.type.name, mark.attrs]),
    ]),
  );

const edgePunctuation = {
  start: /^[^\p{L}\p{N}\s]+/u,
  end: /[^\p{L}\p{N}\s]+$/u,
} as const;

const trimmedMark = (runs: readonly Run[], type: MarkType, side: "start" | "end"): Run[] =>
  runs.flatMap((run, index) => {
    const mark = type.isInSet(run.marks);
    const outside = runs[side === "start" ? index - 1 : index + 1];
    const touches =
      outside &&
      (outside.node.isText
        ? /[\p{L}\p{N}]/u.test(side === "start" ? outside.text.at(-1)! : outside.text[0]!)
        : !isLineEnd(outside));
    const cut = edgePunctuation[side].exec(run.text)?.[0];
    if (!mark || !cut || !touches || hasCode(run) || type.isInSet(outside.marks)) return [run];
    const bare = { ...run, text: cut, marks: mark.removeFromSet(run.marks) };
    const text = side === "start" ? run.text.slice(cut.length) : run.text.slice(0, -cut.length);
    const kept = text === "" ? [] : [{ ...run, text }];
    return side === "start" ? [bare, ...kept] : [...kept, bare];
  });

const styles: readonly MarkType[] = [marks.strong, marks.emphasis, marks.delete];

const withPlainEdges = (runs: readonly Run[]): Run[] =>
  joinRuns(
    styles.reduce<Run[]>(
      (done, type) =>
        withSharedMarks(
          trimmedMark(withSharedMarks(trimmedMark(done, type, "start")), type, "end"),
        ),
      [...runs],
    ),
  );

const withoutMarks = (runs: readonly Run[], types: readonly MarkType[]): Run[] =>
  joinRuns(
    runs.map((run) => ({ ...run, marks: run.marks.filter(({ type }) => !types.includes(type)) })),
  );

const withWholeWords = (runs: readonly Run[]): Run[] => {
  let word: readonly Mark[] | null = null;
  const pieces = runs.flatMap((run) =>
    run.node.isText && !hasCode(run)
      ? (run.text.match(/\s+|\S+/g) ?? []).map((text) => ({ ...run, text }))
      : [run],
  );
  return withPlainEdges(
    joinRuns(
      pieces.map((run) => {
        if (isSpace(run)) {
          word = null;
          return run;
        }
        word ??= run.marks.filter(({ type }) => styles.includes(type));
        const own = run.marks.filter(({ type }) => !styles.includes(type));
        return {
          ...run,
          marks: word.reduce<readonly Mark[]>((set, mark) => mark.addToSet(set), own),
        };
      }),
    ),
  );
};

export const simplerRuns: readonly ((runs: readonly Run[]) => Run[])[] = [
  withPlainEdges,
  withWholeWords,
  (runs) => withoutMarks(runs, styles),
  (runs) => withoutMarks(runs, [...styles, marks.codeSpan]),
];

export type Escaping = "none" | "some" | "all";

const escapes: Record<Escaping, (text: string, startsLine: boolean) => string> = {
  none: (text) => text,
  some: (text, startsLine) => {
    const escaped = text
      .replace(/[\\`*[\]<~]/g, "\\$&")
      .replace(/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, "\\_");
    return startsLine
      ? escaped.replace(/^(\s*)(?:([-+>#=|:])|(\d+)([.)]))/, (_, space, mark, digits, dot) =>
          mark ? `${space}\\${mark}` : `${space}${digits}\\${dot}`,
        )
      : escaped;
  },
  all: (text, startsLine) =>
    escapes
      .some(text, startsLine)
      .replace(/(?<!\\)_/g, "\\_")
      .replace(/(?<!\\)[|!{}#]/g, "\\$&")
      .replaceAll("://", "\\://")
      .replace(/www\./gi, (www) => `${www.slice(0, 3)}\\.`)
      .replaceAll("@", "\\@"),
};

const codeSpan = (text: string) => {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  const isPadded = /^`|`$/.test(text) || (/^ .* $/.test(text) && text.trim() !== "");
  return isPadded ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
};

const targetOf = (href: string, title: string | null) => {
  const address =
    /[\s()<>\\]/.test(href) || href === "" ? `<${href.replace(/[<>\\]/g, "\\$&")}>` : href;
  return title ? `${address} "${title.replace(/["\\]/g, "\\$&")}"` : address;
};

const leaf = ({ node }: Run, inCell: boolean): string => {
  const { attrs, type } = node;
  if (type === nodes.break) return attrs["source"] ?? (inCell ? "<br>" : "\\\n");
  if (type === nodes.image)
    return `![${String(attrs["alt"]).replace(/[[\]\\]/g, "\\$&")}](${targetOf(attrs["src"], attrs["title"])})`;
  if (type === nodes.reference) {
    const label = String(attrs["label"]).replace(/[[\]\\]/g, "\\$&");
    const id = String(attrs["id"]).replace(/[()\\]/g, "\\$&");
    return `[${label}](${attrs["kind"] === "citation" ? "cite" : "mention"}:${id})`;
  }
  return String(attrs["source"]);
};

export interface InlineStyle {
  escaping: Escaping;
  emphasis: "_" | "*";
  inCell: boolean;
}

export const writeInline = (
  runs: readonly Run[],
  { escaping, emphasis, inCell }: InlineStyle,
): string => {
  const isBare = ({ node, text, marks: own }: Run, index: number, link: Mark) =>
    escaping !== "all" &&
    node.isText &&
    !link.attrs["title"] &&
    (text === link.attrs["href"] || `mailto:${text}` === link.attrs["href"]) &&
    own.length === 1 &&
    ![runs[index - 1], runs[index + 1]].some((run) => run?.marks.some((mark) => mark.eq(link)));
  const open: Mark[] = [];
  let out = "";
  let hasSpaceAtEnd = false;
  const delimiter = (mark: Mark, isClosing: boolean) => {
    if (mark.type === marks.link)
      return isClosing ? `](${targetOf(mark.attrs["href"], mark.attrs["title"])})` : "[";
    if (mark.type === marks.strong) return "**";
    return mark.type === marks.delete ? "~~" : emphasis;
  };
  const lasts = (mark: Mark, from: number) => {
    let index = from;
    while (runs[index]?.marks.some((other) => other.eq(mark))) index += 1;
    return index;
  };
  const closeTo = (kept: number) => {
    if (open.length === kept) return;
    const end = hasSpaceAtEnd ? out.trimEnd() : out;
    const space = out.slice(end.length);
    out = end;
    while (open.length > kept) out += delimiter(open.pop()!, true);
    out += space;
  };
  for (const [index, run] of runs.entries()) {
    const link = marks.link.isInSet(run.marks);
    const bare = link !== undefined && isBare(run, index, link);
    const wanted = run.marks.filter(
      ({ type }) =>
        type !== marks.codeSpan && type !== marks.softBreak && !(bare && type === marks.link),
    );
    const kept = open.findIndex((mark) => !wanted.some((other) => other.eq(mark)));
    closeTo(kept === -1 ? open.length : kept);
    const opening = wanted
      .filter((mark) => !open.some((other) => other.eq(mark)))
      .toSorted((a, b) => lasts(b, index) - lasts(a, index));
    const isText = run.node.isText && !hasCode(run);
    const space = isText && opening.length > 0 ? /^\s*/.exec(run.text)![0] : "";
    out += isSoftBreak(run) && !inCell ? space.replace(/^ /, "\n") : space;
    if (isText && space === run.text) continue;
    for (const mark of opening) {
      open.push(mark);
      out += delimiter(mark, false);
    }
    const text = run.text.slice(space.length);
    if (isSoftBreak(run) && !inCell) out += text.replace(/^ /, "\n");
    else if (!run.node.isText) out += leaf(run, inCell);
    else if (hasCode(run)) out += codeSpan(run.text);
    else if (bare) out += text;
    else out += escapes[escaping](text, out === "" || out.endsWith("\n"));
    hasSpaceAtEnd = isText;
  }
  closeTo(0);
  return inCell ? out.replace(/(?<!\\)((?:\\\\)*)\|/g, "$1\\|") : out;
};
