import { readFile } from "node:fs/promises";

export interface Token {
  name: string;
  value: string;
}

export const loadTokens = async (): Promise<Token[]> => {
  const css = await readFile(new URL(import.meta.resolve("@culmen/tokens/tokens.css")), "utf8");
  const base = css.slice(css.indexOf("{") + 1, css.indexOf("}"));
  return [...base.matchAll(/(?<name>--culmen-[a-z0-9-]+):\s*(?<value>[^;]+);/g)].map((match) => ({
    name: match.groups?.["name"] ?? "",
    value: match.groups?.["value"]?.trim() ?? "",
  }));
};

const meanings: Readonly<Record<string, readonly string[]>> = {
  animation: ["duration", "easing"],
  background: ["bg-canvas", "bg-surface", "color-bg", "bg"],
  border: ["border-default", "border-control", "border"],
  brand: ["accent"],
  button: ["control", "accent"],
  card: ["surface"],
  colour: ["color"],
  corner: ["radius"],
  curve: ["easing"],
  destructive: ["danger"],
  divider: ["border"],
  elevation: ["shadow"],
  error: ["danger"],
  field: ["control", "surface"],
  foreground: ["fg"],
  gap: ["space"],
  gray: ["neutral"],
  grey: ["neutral"],
  height: ["size-control", "height"],
  input: ["control", "surface"],
  invalid: ["danger"],
  large: ["lg"],
  margin: ["space"],
  mono: ["family-code"],
  monospace: ["family-code"],
  motion: ["duration", "easing"],
  orange: ["amber"],
  outline: ["focus-ring"],
  overlay: ["backdrop", "overlay"],
  padding: ["space"],
  page: ["canvas"],
  primary: ["accent"],
  rounded: ["radius"],
  scrim: ["backdrop"],
  secondary: ["muted"],
  small: ["sm"],
  spacing: ["space", "spacing"],
  speed: ["duration"],
  text: ["fg-default", "fg-muted", "text", "fg", "font"],
  touch: ["target"],
  transition: ["duration", "easing"],
  typeface: ["family"],
  typography: ["font"],
  yellow: ["amber"],
};

const absent = [
  {
    words: ["breakpoint", "responsive", "viewport"],
    says: "Culmen has no breakpoint tokens, because a media or container query cannot read a custom property. Write the width in the query, in rem.",
  },
  {
    words: ["zindex", "z", "layer", "stacking"],
    says: "Culmen has no z-index tokens. Its menus, popovers and dialogs open in the browser's top layer, above every z-index.",
  },
  { words: ["opacity", "alpha"], says: "Culmen has no opacity tokens." },
  { words: ["gradient"], says: "Culmen has no gradient tokens." },
];

const ignored = new Set([
  "a",
  "css",
  "culmen",
  "custom",
  "for",
  "of",
  "on",
  "property",
  "the",
  "token",
]);

const termsOf = (query: string) =>
  (
    query
      .replaceAll(/([a-z])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .replaceAll(/\bborder[\s-]+radius\b/g, "radius")
      .match(/[a-z0-9]+/g) ?? []
  )
    .map((word) => (word.length > 3 && !/(?:ss|us)$/.test(word) ? word.replace(/s$/, "") : word))
    .filter((word) => !ignored.has(word));

const rankOf = (name: string, term: string) => {
  const nameParts = `-${name.replace("--culmen-", "")}-`;
  const wanted = Object.hasOwn(meanings, term) ? (meanings[term] ?? []) : [];
  const meant = wanted.findIndex((word) => nameParts.includes(`-${word}-`));
  if (meant >= 0) return meant;
  const isNamed = nameParts.includes(term.length > 2 ? `-${term}` : `-${term}-`);
  return isNamed ? wanted.length : undefined;
};

export const filterTokens = (tokens: readonly Token[], query: string) => {
  const terms = termsOf(query);
  return tokens
    .flatMap((token) => {
      const ranks = terms.flatMap((term) => rankOf(token.name, term) ?? []);
      return ranks.length === terms.length
        ? [{ token, rank: ranks.reduce((sum, rank) => sum + rank, 0) }]
        : [];
    })
    .toSorted((a, b) => a.rank - b.rank)
    .map(({ token }) => token);
};

export const tokenText = (tokens: readonly Token[], query: string) => {
  const terms = termsOf(query);
  const lacking = absent.find(({ words }) => terms.some((term) => words.includes(term)));
  if (lacking) return lacking.says;
  const matches = filterTokens(tokens, query);
  if (matches.length > 0) return matches.map(({ name, value }) => `${name}: ${value};`).join("\n");
  const kinds = new Set(tokens.map(({ name }) => name.replace("--culmen-", "").split("-", 1)[0]));
  return `No token has every word of "${query}", so search for one word at a time. The tokens are about ${[...kinds].join(", ")}.`;
};
