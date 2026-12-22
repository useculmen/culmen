import { A2uiProblem } from "./a2ui-values.ts";

interface Loop {
  readonly set: bigint;
  readonly span: number;
}

interface Part {
  readonly first: bigint;
  readonly nullable: boolean;
  readonly heads: readonly Loop[];
  readonly tails: readonly Loop[];
  readonly choices: number;
  readonly backtracks: number;
  readonly scans: boolean;
  readonly aside: number;
  readonly size: number;
}

const longest = 256;
const longestValue = 4096;
const choiceLimit = 4096;
const spanLimit = 65;
const stepSize = 8;
const workLimit = 2 * longestValue ** 2;

const atom =
  /\\(?:x[\da-f]{2}|u[\da-f]{4}|u\{[\da-f]+\}|0(?!\d)|[dDwWsSbBtnvfr^$\\.*+?()[\]{}|/])|\[(?:\\[^pPkc\d]|\\0|[^\]\\])*\]|[^\\()[\]{}*+?|]/iuy;
const quantifier = /(?:[*+?]|\{(\d+)(,(\d*))?\})\??/y;
const assertion = /^(?:[\^$]|\\[bB])$/;

const empty: Part = {
  first: 0n,
  nullable: true,
  heads: [],
  tails: [],
  choices: 1,
  backtracks: 0,
  scans: false,
  aside: 0,
  size: 0,
};

const degree = ({ backtracks, scans, aside }: Part) =>
  Math.max(backtracks + (scans ? 1 : 0), aside);

const edges = (pattern: string): readonly string[] => {
  const codes = new Set(Array.from({ length: 128 }, (_, code) => code));
  const around = (code: number) => [code - 1, code, code + 1].forEach((near) => codes.add(near));
  [0xa0, 0x1680, 0x2000, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff].forEach(around);
  for (const character of pattern) around(character.codePointAt(0)!);
  for (const [, hex] of pattern.matchAll(/\\[xu]\{?([\da-f]+)/gi)) {
    const code = Number.parseInt(hex!, 16);
    [code, code >> 4, code >> 8].forEach(around);
  }
  return [...codes]
    .filter((code) => code >= 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff))
    .map((code) => String.fromCodePoint(code));
};

const charactersOf = (source: string, probes: readonly string[]) => {
  const expression = new RegExp(`^${source}$`, "u");
  return probes.reduce(
    (set, probe, index) => (expression.test(probe) ? set | (1n << BigInt(index)) : set),
    0n,
  );
};

const follow = (before: Part, next: Part): Part | undefined => {
  if (
    before.tails.some(({ set, span }) =>
      next.heads.some((head) => (set & head.set) !== 0n && Math.max(span, head.span) === Infinity),
    )
  )
    return undefined;
  const meets = ({ set }: Loop) => (set & next.first) !== 0n;
  const met = before.tails.filter(meets);
  const kept = next.nullable ? before.tails.filter((loop) => !meets(loop)) : [];
  const unbounded = met.filter(({ span }) => span === Infinity).length;
  const spans = met.reduce((all, { span }) => (span === Infinity ? all : all * span), 1);
  const alone =
    before.choices === 1 && before.backtracks === 0 && !before.scans && before.tails.length === 0;
  return {
    first: before.nullable ? before.first | next.first : before.first,
    nullable: before.nullable && next.nullable,
    heads: before.nullable ? [...before.heads, ...next.heads] : before.heads,
    tails: [...kept, ...next.tails],
    choices: before.choices * next.choices * spans,
    backtracks: before.backtracks + unbounded + next.backtracks + (alone ? 0 : next.aside),
    scans:
      next.scans ||
      kept.some(({ span }) => span === Infinity) ||
      (unbounded === 0 && next.backtracks === 0 && before.scans),
    aside: alone ? Math.max(before.aside, next.aside) : before.aside,
    size: before.size + next.size,
  };
};

const either = (branches: readonly Part[]): Part => {
  let seen = 0n;
  const distinct = branches.every(({ first, nullable }) => {
    const apart = !nullable && (seen & first) === 0n;
    seen |= first;
    return apart;
  });
  const choices = branches.map((branch) => branch.choices);
  return {
    first: seen,
    nullable: branches.some(({ nullable }) => nullable),
    heads: branches.flatMap(({ heads }) => heads),
    tails: branches.flatMap(({ tails }) => tails),
    choices: distinct ? Math.max(...choices) : choices.reduce((all, count) => all + count, 0),
    backtracks: Math.max(...branches.map(({ backtracks }) => backtracks)),
    scans: branches.some(({ scans }) => scans),
    aside: Math.max(...branches.map(({ aside }) => aside)),
    size: branches.reduce((all, { size }) => all + size, 0),
  };
};

const repeat = (part: Part, from: number, to: number): Part | undefined => {
  const span = to - from + 1;
  const loop = { set: part.first, span };
  const loops = span > 1 ? [loop] : [];
  if (to <= 1)
    return { ...part, nullable: part.nullable || from === 0, tails: [...part.tails, ...loops] };
  if (degree(part) > 0) return undefined;
  const again = part.tails.reduce(
    (all, { set, span: inner }) => ((set & part.first) === 0n ? all : all * inner),
    part.choices,
  );
  if (to === Infinity && (part.nullable || again > 1)) return undefined;
  return {
    ...part,
    nullable: part.nullable || from === 0,
    heads: span > spanLimit ? [loop] : [],
    tails: [...part.tails, ...loops],
    choices: to === Infinity ? 1 : again ** to,
    scans: to === Infinity,
    size: part.size * (to === Infinity ? Math.max(from, 1) : to),
  };
};

const measure = (pattern: string): Part | undefined => {
  const probes = edges(pattern);
  const every = (1n << BigInt(probes.length)) - 1n;
  let at = 0;
  const eat = (text: string) => {
    if (!pattern.startsWith(text, at)) return false;
    at += text.length;
    return true;
  };
  const match = (expression: RegExp) => {
    expression.lastIndex = at;
    const found = expression.exec(pattern);
    if (found) at += found[0].length;
    return found;
  };

  const item = (looking: boolean): Part | undefined => {
    if (!eat("(")) {
      const [source] = match(atom) ?? [];
      if (source === undefined) return undefined;
      return assertion.test(source)
        ? empty
        : { ...empty, first: charactersOf(source, probes), nullable: false, size: 1 };
    }
    const lookahead = eat("?=") || eat("?!");
    if ((lookahead && looking) || (!lookahead && !eat("?:") && pattern[at] === "?"))
      return undefined;
    const inner = alternatives(looking || lookahead);
    if (!inner || !eat(")")) return undefined;
    return lookahead
      ? { ...empty, first: every, choices: inner.choices, aside: degree(inner), size: inner.size }
      : inner;
  };

  const repeated = (part: Part): Part | undefined => {
    const found = match(quantifier);
    if (!found) return part;
    const [text, least, range, most] = found;
    if (text.startsWith("?")) return repeat(part, 0, 1);
    if (least === undefined) return repeat(part, text.startsWith("+") ? 1 : 0, Infinity);
    const from = Number(least);
    return repeat(part, from, range === undefined ? from : most === "" ? Infinity : Number(most));
  };

  const alternatives = (looking: boolean): Part | undefined => {
    const branches: Part[] = [];
    do {
      let branch: Part | undefined = empty;
      while (at < pattern.length && pattern[at] !== "|" && pattern[at] !== ")") {
        const next = item(looking);
        const part = next && repeated(next);
        branch = part && follow(branch, part);
        if (!branch) return undefined;
      }
      branches.push(branch);
    } while (eat("|"));
    return either(branches);
  };

  const cost = alternatives(false);
  return at < pattern.length ? undefined : cost;
};

const compile = (pattern: string): RegExp | undefined => {
  try {
    const expression = new RegExp(pattern, "u");
    const cost = measure(pattern);
    if (!cost || cost.choices > choiceLimit || cost.size > choiceLimit) return undefined;
    const anchored = pattern.startsWith("^") && !pattern.includes("|");
    const work =
      cost.choices *
      longestValue ** (degree(cost) + (anchored ? 0 : 1)) *
      Math.max(cost.size / stepSize, 1);
    return work <= workLimit ? expression : undefined;
  } catch {
    return undefined;
  }
};

const compiled = new Map<string, RegExp | undefined>();

export const matchesA2uiPattern = (value: string, pattern: unknown): boolean => {
  if (typeof pattern !== "string" || [...pattern].length > longest)
    throw new A2uiProblem("The pattern must be text of at most 256 characters.");
  if (!compiled.has(pattern)) {
    if (compiled.size >= 100) compiled.clear();
    compiled.set(pattern, compile(pattern));
  }
  const expression = compiled.get(pattern);
  if (!expression)
    throw new A2uiProblem("The pattern is not supported or could take too long to match.");
  return [...value].length <= longestValue && expression.test(value);
};
