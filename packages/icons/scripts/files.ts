import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileTypeIconNames } from "../src/files.ts";

const theme = new URL(".", import.meta.resolve("material-icon-theme/package.json"));
const manifest: {
  fileNames: Record<string, string>;
  fileExtensions: Record<string, string>;
  light: { fileNames: Record<string, string>; fileExtensions: Record<string, string> };
} = JSON.parse(readFileSync(new URL("dist/material-icons.json", theme), "utf8"));

const curated = new Set<string>(fileTypeIconNames);

for (const icon of [
  ...Object.values(manifest.light.fileNames),
  ...Object.values(manifest.light.fileExtensions),
])
  if (curated.has(icon.replace(/_light$/, "")))
    throw new Error(`${icon} means ${icon.replace(/_light$/, "")} needs a second drawing per mode`);

const pick = (entries: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(entries)
      .filter(([, icon]) => curated.has(icon))
      .map(([key, icon]) => [key.toLowerCase(), icon])
      .toSorted(([a], [b]) => (a! < b! ? -1 : 1)),
  );

writeFileSync(
  new URL("../src/file-associations.json", import.meta.url),
  `${JSON.stringify(
    { names: pick(manifest.fileNames), extensions: pick(manifest.fileExtensions) },
    null,
    2,
  )}\n`,
);

const symbols = fileTypeIconNames.map((name) => {
  const svg = readFileSync(new URL(`icons/${name}.svg`, theme), "utf8").trim();
  const [, attributes = "", body = ""] = /^<svg ([^>]*)>(.*)<\/svg>$/s.exec(svg) ?? [];
  const kept = [...attributes.matchAll(/([\w:]+)="([^"]*)"/g)].filter(
    ([, key]) => key !== "xmlns" && key !== "xml:space",
  );
  if (
    !kept.every(([, key]) => key === "viewBox" || key === "fill") ||
    !kept.some(([, key]) => key === "viewBox") ||
    /\sid=|url\(|style/.test(body)
  )
    throw new Error(`${name} is not a self-contained glyph`);
  return `<symbol id="${name}" ${kept.map(([pair]) => pair).join(" ")}>${body}</symbol>`;
});

const dist = new URL("../dist/", import.meta.url);
mkdirSync(dist, { recursive: true });
writeFileSync(
  new URL("files.svg", dist),
  `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>\n`,
);
copyFileSync(new URL("LICENSE", theme), new URL("LICENSE-material-icon-theme", dist));
