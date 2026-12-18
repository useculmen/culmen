import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { glyphs } from "./glyphs.ts";

type Node = [string, Record<string, string>];

const tabler = new URL(".", import.meta.resolve("@tabler/icons/package.json"));
const outline: Record<string, Node[]> = JSON.parse(
  readFileSync(new URL("tabler-nodes-outline.json", tabler), "utf8"),
);

const symbols = Object.entries(glyphs).map(([name, glyph]) => {
  const nodes = outline[glyph];
  if (
    !nodes?.every(([tag, attributes]) => tag === "path" && Object.keys(attributes).join() === "d")
  )
    throw new Error(`${glyph} is not a plain outline glyph`);
  const path = nodes.map(([, { d }]) => d).join("");
  return `<symbol id="${name}" viewBox="0 0 24 24"><path d="${path}"/></symbol>`;
});

const dist = new URL("../dist/", import.meta.url);
mkdirSync(dist, { recursive: true });
writeFileSync(
  new URL("sprite.svg", dist),
  `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>\n`,
);
copyFileSync(new URL("LICENSE", tabler), new URL("LICENSE-tabler", dist));
