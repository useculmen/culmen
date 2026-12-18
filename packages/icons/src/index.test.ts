import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { iconNames } from "./index.ts";

test("the sprite draws every name with one path and nothing else", () => {
  const sprite = readFileSync(new URL("../dist/sprite.svg", import.meta.url), "utf8");
  const symbols = [
    ...sprite.matchAll(/<symbol id="([^"]+)" viewBox="0 0 24 24"><path d="M[^"]+"\/><\/symbol>/g),
  ];
  expect(symbols.map(([, id]) => id)).toEqual(iconNames);
  expect(symbols.map(([symbol]) => symbol).join("")).toBe(
    sprite.replace(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg">|<\/svg>\n$/g, ""),
  );
});
