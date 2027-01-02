export type CodeTokenKind =
  | "comment"
  | "keyword"
  | "string"
  | "number"
  | "function"
  | "tag"
  | "attribute";

export interface CodeToken {
  text: string;
  kind: CodeTokenKind | null;
}

export type CodeHighlighter = (code: string, language: string) => readonly CodeToken[] | null;

interface Grammar {
  rules: readonly (readonly [CodeTokenKind | "word", string])[];
  keywords: ReadonlySet<string>;
  caseless?: boolean;
  settled?: RegExp;
}

const words = (list: string) => new Set(list.split(" "));

const number = String.raw`0[xob][\da-f_]+n?|\d[\d_]*(?:\.\d[\d_]*)?(?:e[+-]?\d+)?[a-z%]*`;
const double = String.raw`"(?:[^"\\\r\n]|\\.)*"?`;
const single = String.raw`'(?:[^'\\\r\n]|\\.)*'?`;
const identifier = String.raw`[a-z_$][\w$]*`;

const cLike: Grammar = {
  rules: [
    ["comment", String.raw`\/\/.*|\/\*[\s\S]*?(?:\*\/|$)`],
    ["string", String.raw`${double}|${single}|` + "`(?:[^`\\\\]|\\\\.)*`?"],
    ["number", number],
    ["word", identifier],
  ],
  keywords: words(
    "abstract as async await break case catch class const continue default defer delete do else enum export extends false final finally fn for from func function go if impl implements import in instanceof interface let match mod mut new nil null override package private protected pub public readonly return self static struct super switch this throw throws trait true try type typeof undefined use var void where while yield",
  ),
};

const hash: Grammar = {
  rules: [
    ["comment", "#.*"],
    ["string", `"""[\\s\\S]*?(?:"""|$)|'''[\\s\\S]*?(?:'''|$)|${double}|${single}`],
    ["number", number],
    ["word", identifier],
  ],
  keywords: words(
    "and as assert async await begin break case class continue def del do done elif else elsif end except esac export fi finally for from function global if import in is lambda local module nil None nonlocal not or pass raise rescue return self then True False unless until while with yield",
  ),
};

const sql: Grammar = {
  rules: [
    ["comment", String.raw`--.*|\/\*[\s\S]*?(?:\*\/|$)`],
    ["string", `${single}|${double}`],
    ["number", number],
    ["word", identifier],
  ],
  keywords: words(
    "add all alter and as asc between by case create delete desc distinct drop else end exists false from full group having if in index inner insert into is join key left like limit not null offset on or order outer primary references returning right select set table then true union unique update values view when where with",
  ),
  caseless: true,
};

const formula: Grammar = {
  rules: [
    ["string", `"(?:[^"]|"")*"?`],
    ["attribute", String.raw`\[[^\]\r\n]*\]|\$?[a-z]{1,3}\$?[1-9]\d*(?![\w(])`],
    ["number", number],
    ["word", String.raw`[a-z_][\w.]*`],
  ],
  keywords: words("true false"),
  caseless: true,
};

const json: Grammar = {
  rules: [
    ["attribute", `${double}(?=\\s*:)`],
    ["string", double],
    ["number", String.raw`-?\d+(?:\.\d+)?(?:e[+-]?\d+)?`],
    ["word", identifier],
  ],
  keywords: words("true false null"),
  settled: /\S/,
};

const css: Grammar = {
  rules: [
    ["comment", String.raw`\/\*[\s\S]*?(?:\*\/|$)`],
    ["string", `${double}|${single}`],
    ["keyword", String.raw`@[\w-]+|!important`],
    ["attribute", String.raw`--[\w-]+|[a-z-]+(?=\s*:[^:{};]*[;}])`],
    ["number", String.raw`#[\da-f]{3,8}\b|-?\d*\.?\d+[a-z%]*`],
    ["function", String.raw`[\w-]+(?=\()`],
  ],
  keywords: new Set(),
  settled: /[:{};][^:{};]*[:{};]/,
};

const markup: Grammar = {
  rules: [
    ["comment", String.raw`<!--[\s\S]*?(?:-->|$)`],
    ["tag", String.raw`<\/?[a-z][\w:-]*|\/?>`],
    ["string", `${double}|${single}`],
    ["attribute", String.raw`[a-z_:][\w:.-]*(?==)`],
  ],
  keywords: new Set(),
};

const languages: readonly (readonly [string, Grammar])[] = [
  [
    "js javascript jsx mjs cjs ts typescript tsx mts cts java c h cpp cc hpp c++ cs csharp go golang rust rs swift kotlin kt php scala dart",
    cLike,
  ],
  [
    "py python pyi rb ruby sh bash shell zsh console yaml yml toml r perl dockerfile makefile",
    hash,
  ],
  ["sql", sql],
  ["formula", formula],
  ["json jsonc", json],
  ["css scss less", css],
  ["html htm xml svg vue svelte", markup],
];

const grammars = new Map(
  languages.flatMap(([names, grammar]) => names.split(" ").map((name) => [name, grammar] as const)),
);

export const languageOf = (fileName: string) =>
  fileName
    .replace(/^.*[/\\]/, "")
    .replace(/^.*\./, "")
    .toLowerCase();

const call = /[ \t]{0,8}\(/y;

const compiled = new Map<Grammar, RegExp>();

const pattern = (grammar: Grammar) => {
  let regex = compiled.get(grammar);
  if (!regex) {
    regex = new RegExp(grammar.rules.map(([, source]) => `(${source})`).join("|"), "giy");
    compiled.set(grammar, regex);
  }
  return regex;
};

export type TakeToken = (from: number, to: number, kind: CodeTokenKind | null) => boolean;

export interface CodeScanner {
  scan: (code: string, from: number, take: TakeToken) => void;
  isSettled: (between: string) => boolean;
}

export const codeScanner = (language: string): CodeScanner | null => {
  const grammar = grammars.get(language.toLowerCase());
  if (!grammar) return null;
  const regex = pattern(grammar);
  const { rules, keywords, caseless, settled } = grammar;
  const kindOfWord = (code: string, word: string, end: number): CodeTokenKind | null => {
    if (keywords.has(caseless ? word.toLowerCase() : word)) return "keyword";
    call.lastIndex = end;
    return call.test(code) ? "function" : null;
  };
  return {
    isSettled: (between) => settled?.test(between) ?? true,
    scan: (code, from, take) => {
      let index = from;
      while (index < code.length) {
        regex.lastIndex = index;
        const match = regex.exec(code);
        if (!match || match[0] === "") {
          index += 1;
          if (!take(index - 1, index, null)) return;
          continue;
        }
        let rule = 0;
        while (match[rule + 1] === undefined) rule += 1;
        const kind = rules[rule]![0];
        const start = index;
        index += match[0].length;
        if (!take(start, index, kind === "word" ? kindOfWord(code, match[0], index) : kind)) return;
      }
    },
  };
};

export const highlightCode: CodeHighlighter = (code, language) => {
  const scanner = codeScanner(language);
  if (!scanner) return null;
  const tokens: CodeToken[] = [];
  let plainFrom = 0;
  scanner.scan(code, 0, (from, to, kind) => {
    if (kind === null) return true;
    if (from > plainFrom) tokens.push({ text: code.slice(plainFrom, from), kind: null });
    tokens.push({ text: code.slice(from, to), kind });
    plainFrom = to;
    return true;
  });
  if (plainFrom < code.length) tokens.push({ text: code.slice(plainFrom), kind: null });
  return tokens;
};

export const highlightLines = (
  lines: readonly string[],
  language: string,
  highlight: CodeHighlighter,
): readonly (readonly CodeToken[])[] | null => {
  const code = lines.join("\n");
  const tokens = highlight(code, language);
  if (!tokens || tokens.map(({ text }) => text).join("") !== code) return null;
  const found: CodeToken[][] = [[]];
  for (const { text, kind } of tokens) {
    for (const [index, part] of text.split("\n").entries()) {
      if (index > 0) found.push([]);
      if (part) found.at(-1)!.push({ text: part, kind });
    }
  }
  return found;
};
