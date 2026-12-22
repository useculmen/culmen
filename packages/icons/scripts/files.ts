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

const attributesOf = (text: string) =>
  Object.fromEntries(
    [...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key!, value!]),
  );

const outline = (tag: string, shape: Record<string, string>) => {
  const { d, cx, cy, r, x, y, width, height, rx, ...look } = shape;
  if (tag === "path") return { d: d!, ...look };
  if (tag === "circle")
    return {
      d: `M${+cx! - +r!} ${cy}a${r} ${r} 0 1 0 ${2 * +r!} 0a${r} ${r} 0 1 0 ${-2 * +r!} 0z`,
      ...look,
    };
  if (tag !== "rect") throw new Error(`${tag} has no outline`);
  const corner = +(rx ?? 0);
  const arc = (dx: number, dy: number) => `a${corner} ${corner} 0 0 1 ${dx} ${dy}`;
  const [across, down] = [+width! - 2 * corner, +height! - 2 * corner];
  return {
    d: `M${+x! + corner} ${y}h${across}${arc(corner, corner)}v${down}${arc(-corner, corner)}h${-across}${arc(-corner, -corner)}v${-down}${arc(corner, -corner)}z`,
    ...look,
  };
};

const drawingOf = (body: string, root: Record<string, string>) => {
  const groups: Record<string, string>[] = [];
  const paths: ReturnType<typeof outline>[] = [];
  for (const [, close, tag, text] of body.matchAll(/<(\/?)(\w+)([^>]*)>/g)) {
    if (close) {
      if (tag === "g") groups.pop();
      continue;
    }
    const own = attributesOf(text!);
    const inherited = groups.at(-1) ?? {};
    if (own["transform"] && inherited["transform"])
      throw new Error("Two transforms cannot be merged");
    if (tag === "g") groups.push({ ...inherited, ...own });
    else paths.push(outline(tag!, { ...inherited, ...own }));
  }
  return { ...root, paths };
};

const drawings: Record<string, object> = {};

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
  drawings[name] = drawingOf(body, attributesOf(kept.map(([pair]) => pair).join(" ")));
  return `<symbol id="${name}" ${kept.map(([pair]) => pair).join(" ")}>${body}</symbol>`;
});

writeFileSync(
  new URL("../src/file-drawings.ts", import.meta.url),
  `import type { FileTypeIconName } from "./files.ts";

export interface FileTypeDrawing {
  viewBox: string;
  fill?: string;
  paths: readonly {
    d: string;
    fill?: string;
    stroke?: string;
    "fill-rule"?: "evenodd";
    "stroke-width"?: string;
    transform?: string;
  }[];
}

export const fileTypeDrawings: Record<FileTypeIconName, FileTypeDrawing> = ${JSON.stringify(drawings)};
`,
);

const dist = new URL("../dist/", import.meta.url);
mkdirSync(dist, { recursive: true });
writeFileSync(
  new URL("files.svg", dist),
  `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>\n`,
);
copyFileSync(new URL("LICENSE", theme), new URL("LICENSE-material-icon-theme", dist));
