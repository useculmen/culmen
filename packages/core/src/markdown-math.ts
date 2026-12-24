export interface MarkdownMath {
  type: "math";
  text: string;
  source: string;
  display: boolean;
  open?: true;
}

export interface FoundMath extends MarkdownMath {
  length: number;
}

export const mathEnd = "\u0003";

const inlineLimit = 2000;

const texSign = /[\\^_{=]/;

const wordAfterSeparator = /(?:^|[\s/(,.-])[a-z]{2,}/i;

const isPrice = (body: string) =>
  /^\d/.test(body) && !texSign.test(body) && wordAfterSeparator.test(body);

const startsAsText = /^(?:[)}"'”’»]|\](?![\w\\+-])|[,;*]+\s)/;

const quoteMark = /["“”]|\s['‘]/;

const hasPairedBrackets = (body: string) => {
  let depth = 0;
  for (const [index, character] of [...body].entries()) {
    const isOpening =
      "({".includes(character) ||
      (character === "[" && index < body.length - 1) ||
      (character === "]" && index === 0);
    if (isOpening) depth += 1;
    else if (")}[]".includes(character)) depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
};

const closesBeforeText = /^(?:(?:th|st|nd|rd|s)\b|(?!\w))/;

const found = (
  source: string,
  text: string,
  display: boolean,
  isOpen: boolean,
): FoundMath | undefined => {
  if (!text.trim()) return undefined;
  return {
    type: "math",
    text: text.trim(),
    source: source.replace(mathEnd, "").trim(),
    display,
    length: source.length,
    ...(isOpen && { open: true }),
  };
};

const endOf = (source: string, from: number, close: string) => {
  const text = source.slice(0, from + inlineLimit);
  if (!text.includes(close, from) && !text.includes(mathEnd, from)) return -1;
  for (let at = from; at < text.length; at += 1) {
    if (text[at] === mathEnd || text.startsWith(close, at)) return at;
    if (text[at] === "\\" && text[at + 1] !== mathEnd) at += 1;
    else if (text[at] === "\n" && /^[ \t]*\n/.test(text.slice(at + 1))) return -1;
  }
  return -1;
};

const delimited = (source: string, close: string, display: boolean) => {
  const end = endOf(source, 2, close);
  if (end < 0) return undefined;
  const isOpen = source[end] === mathEnd;
  const length = end + (isOpen ? 1 : close.length);
  if (close === "\\]" && /^[([:]/.test(source.slice(length))) return undefined;
  return found(source.slice(0, length), source.slice(2, end), display, isOpen);
};

export const findInlineMath = (source: string, before = ""): FoundMath | undefined => {
  if (source.startsWith("\\(")) return delimited(source, "\\)", false);
  if (source.startsWith("\\[")) return delimited(source, "\\]", true);
  if (source[0] !== "$" || /[\w$]/.test(before)) return undefined;
  if (source[1] === "$") {
    if (source[2] === "$" || startsAsText.test(source.slice(2))) return undefined;
    const math = delimited(source, "$$", true);
    return math && source[math.length] === "$" ? undefined : math;
  }
  const end = endOf(source, 1, "$");
  if (end < 2 || /\s/.test(source[1]!)) return undefined;
  const body = source.slice(1, end);
  const isOpen = source[end] === mathEnd;
  if (isPrice(body) || startsAsText.test(body)) return undefined;
  if (!body.includes("\\") && (quoteMark.test(body) || (!isOpen && !hasPairedBrackets(body))))
    return undefined;
  if (isOpen ? !texSign.test(body) : /\s$/.test(body)) return undefined;
  if (!isOpen && !closesBeforeText.test(source.slice(end + 1, end + 4))) return undefined;
  return found(source.slice(0, end + 1), body, false, isOpen);
};

const nextOf = <T extends { index: number }>(search: (from: number) => T | null) => {
  let from = Infinity;
  let next: T | null = null;
  return (at: number) => {
    if (at < from || (next && next.index < at)) {
      from = at;
      next = search(at);
    }
    return next;
  };
};

const nextMatch = (source: string, pattern: RegExp) =>
  nextOf((from) => {
    pattern.lastIndex = from;
    return pattern.exec(source);
  });

const blockMathFinder = (source: string, mayBeOpen: boolean) => {
  const opening = /( {0,3})(\$\$(?!\$)|\\\[)([ \t]*\n)?/y;
  const nextDollars = nextMatch(source, /\$\$(?:([ \t]*(?:\n|$))|)/g);
  const nextBracket = nextMatch(source, /\\\](?:([ \t]*(?:\n|$))|)/g);
  const nextBlankLine = nextMatch(source, /\n[ \t]*\n/g);
  return (at: number): FoundMath | undefined => {
    opening.lastIndex = at;
    const match = opening.exec(source);
    if (!match) return undefined;
    const [whole, indent = "", marker, ownLine] = match;
    const from = at + indent.length + 2;
    const nextClose = marker === "$$" ? nextDollars : nextBracket;
    const close = nextClose(ownLine === undefined ? from : at + whole.length);
    if (close ? close[1] === undefined : !mayBeOpen) return undefined;
    const end = close?.index ?? source.length;
    if (ownLine === undefined && (nextBlankLine(from)?.index ?? end) < end) return undefined;
    const text = source.slice(from, end).replace(mathEnd, "");
    return found(source.slice(at, end + (close?.[0].length ?? 0)), text, true, !close);
  };
};

export interface BlockMath {
  find: (at: number) => FoundMath | undefined;
  nextStart: (from: number) => number | undefined;
}

export const readBlockMath = (source: string, mayBeOpen: boolean): BlockMath => {
  if (!source.includes("$$") && !source.includes("\\["))
    return { find: () => undefined, nextStart: () => undefined };
  const lineBefore = /\n(?= {0,3}(?:\$\$|\\\[))/g;
  const findAhead = blockMathFinder(source, mayBeOpen);
  const nextLine = nextOf((from) => {
    lineBefore.lastIndex = from;
    for (let line = lineBefore.exec(source); line; line = lineBefore.exec(source))
      if (findAhead(line.index + 1)) return line;
    return null;
  });
  return {
    find: blockMathFinder(source, mayBeOpen),
    nextStart: (from) => {
      const line = nextLine(from);
      return line ? line.index + 1 : undefined;
    },
  };
};

const codeSpan = /^(`+)(?!`)[\s\S]*?[^`]\1(?!`)/;

const markRun = /^(?:`+|\\[\s\S]|[\s\S])/;

export const scanMath = (source: string): { masked: string; open: number | undefined } => {
  let masked = "";
  let at = 0;
  while (at < source.length) {
    const next = source.slice(at).search(/[$\\`]/);
    if (next < 0) break;
    masked += source.slice(at, at + next);
    at += next;
    const rest = source.slice(at);
    const code = codeSpan.exec(rest);
    const before = source.slice(Math.max(0, at - 1), at);
    const math = findInlineMath(rest, before);
    if (code || math) {
      const length = code?.[0].length ?? math!.length;
      masked += code ? code[0] : "a".repeat(length);
      at += length;
      continue;
    }
    if (rest.length < inlineLimit && findInlineMath(rest + mathEnd, before))
      return { masked: masked + rest, open: at };
    const [run] = markRun.exec(rest)!;
    masked += run;
    at += run.length;
  }
  return { masked: masked + source.slice(at), open: undefined };
};

export const maskMath = (source: string, masked: string): string => {
  const { masked: covered } = scanMath(source);
  if (covered === source) return masked;
  return masked
    .split("")
    .map((character, index) => (covered[index] === source[index] ? character : "a"))
    .join("");
};
