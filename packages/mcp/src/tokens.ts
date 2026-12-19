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

export const filterTokens = (tokens: readonly Token[], query: string) => {
  const terms = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return tokens.filter((token) => terms.every((term) => token.name.includes(term)));
};
