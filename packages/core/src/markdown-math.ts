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

const blankLine = /\n[ \t]*\n/;

const texSign = /[\\^_{=]/;

const wordAfterSeparator = /(?:^|[\s/(,.-])[a-z]{2,}/i;

const isPrice = (body: string) =>
  /^\d/.test(body) && !texSign.test(body) && wordAfterSeparator.test(body);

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
  if (source[0] !== "$" || /[\w$]$/.test(before)) return undefined;
  if (source[1] === "$") return source[2] === "$" ? undefined : delimited(source, "$$", true);
  const end = endOf(source, 1, "$");
  if (end < 2 || /\s/.test(source[1]!)) return undefined;
  const body = source.slice(1, end);
  const isOpen = source[end] === mathEnd;
  if (isPrice(body)) return undefined;
  if (isOpen ? !texSign.test(body) : /\s$/.test(body)) return undefined;
  if (!isOpen && !closesBeforeText.test(source.slice(end + 1, end + 4))) return undefined;
  return found(source.slice(0, end + 1), body, false, isOpen);
};

const blockOpening = /^( {0,3})(\$\$(?!\$)|\\\[)([ \t]*\n)?/;

export const findBlockMath = (source: string, mayBeOpen: boolean): FoundMath | undefined => {
  const opening = blockOpening.exec(source);
  if (!opening) return undefined;
  const [whole, indent = "", marker, ownLine] = opening;
  const close = marker === "$$" ? "$$" : "\\]";
  const from = indent.length + 2;
  const at = source.indexOf(close, ownLine === undefined ? from : whole.length);
  const isOpen = at < 0;
  if (isOpen && !mayBeOpen) return undefined;
  const text = source.slice(from, isOpen ? undefined : at);
  if (ownLine === undefined && blankLine.test(text)) return undefined;
  if (isOpen) return found(source, text.replace(mathEnd, ""), true, true);
  const rest = /^[ \t]*(?:\n|$)/.exec(source.slice(at + 2));
  return rest ? found(source.slice(0, at + 2 + rest[0].length), text, true, false) : undefined;
};

export const blockMathStart = (source: string, mayBeOpen: boolean): number | undefined => {
  if (!mayBeOpen && !source.includes("$$") && !source.includes("\\]")) return undefined;
  for (const { index } of source.matchAll(/\n(?= {0,3}(?:\$\$|\\\[))/g))
    if (findBlockMath(source.slice(index + 1), mayBeOpen)) return index + 1;
  return undefined;
};

const codeSpan = /^(`+)(?!`)[\s\S]*?[^`]\1(?!`)/;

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
    const length = rest[0] === "\\" ? 2 : 1;
    masked += rest.slice(0, length);
    at += length;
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
