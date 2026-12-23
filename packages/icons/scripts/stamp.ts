import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileTypes, PAGE, type FileTypeShape } from "../drawings/file-types.ts";
import areas from "../drawings/index.ts";
import { finishes, type Finish, type Surface } from "../src/finishes.ts";
import type { IconShape } from "../src/model.ts";

export const pictureNames = (name: string) => ({
  straight: `${name}.webp`,
  tilted: `${name}-tilted.webp`,
});

export interface Shot {
  shape: IconShape;
  finish: Finish;
}

const sources = ["studio.ts", "finishes.ts"].map((file) =>
  readFileSync(new URL(`../src/${file}`, import.meta.url)),
);

const pageOf = ({ line, spots, fine }: FileTypeShape): IconShape => ({
  body: [PAGE],
  ...(line && { peak: line, peakWidth: fine ? 1.3 : 1.7 }),
  ...(spots && { spots: [...spots] }),
  motion: "pop",
});

const plain = (color: string) => ({ color, edge: color });

export const shots: Record<string, Shot> = Object.fromEntries([
  ...Object.values(areas)
    .flatMap((area) => Object.entries<IconShape>(area))
    .map(([name, shape]) => [name, { shape, finish: finishes.porcelain }]),
  ...Object.entries<FileTypeShape>(fileTypes).flatMap(([type, fileType]) => {
    const color = plain(fileType.color[0]);
    const shape = pageOf(fileType);
    const pictured = (page: Surface, mark: Surface): Shot => ({
      shape,
      finish: { base: page, detail: mark, peak: shape.peak || shape.spots ? mark : page },
    });
    return [
      [`file-type-${type}-line`, pictured({ ...color, color: "#eef2fc" }, color)],
      [`file-type-${type}-filled`, pictured(color, { color: "#ffffff", edge: "#dfe6f7" })],
    ];
  }),
]);

export function stamp({ shape, finish }: Shot) {
  const { body, ring, line, detail, spots, peak, peakWidth } = shape;
  const hash = createHash("sha256")
    .update(Buffer.concat(sources))
    .update(JSON.stringify({ body, ring, line, detail, spots, peak, peakWidth }));
  if (finish !== finishes.porcelain) hash.update(JSON.stringify(finish));
  return hash.digest("hex").slice(0, 12);
}
