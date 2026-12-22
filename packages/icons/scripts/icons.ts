import { mkdirSync, writeFileSync } from "node:fs";
import areas from "../drawings/index.ts";
import type { IconDrawing } from "../src/drawing.ts";
import { draw, type Drawing } from "./draw.ts";
import { fileTypeDrawings } from "./draw-file-type.ts";

const icons: [string, Drawing][] = Object.values(areas).flatMap((area) => Object.entries(area));
const names = icons.map(([name]) => name);
if (new Set(names).size !== names.length) throw new Error("Two icons share a name");

const drawn = icons.map(([name, drawing]) => ({ name, ...draw(name, drawing) }));
const importName = (name: string) =>
  `${name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())}Icon`;

const attributes = (values: object) =>
  Object.entries(values)
    .map(([name, value]) => ` ${name}="${value}"`)
    .join("");

const markup = ({ style, paths }: Omit<IconDrawing, "name">) => {
  const drawing = paths.map((path) => `<path${attributes(path)}/>`).join("");
  return style ? `<g style="${style}">${drawing}</g>` : drawing;
};

const src = new URL("../src/", import.meta.url);
const dist = new URL("../dist/", import.meta.url);
mkdirSync(dist, { recursive: true });

for (const [style, sprite] of [
  ["line", "sprite.svg"],
  ["solid", "solid.svg"],
] as const) {
  writeFileSync(
    new URL(`${style}.ts`, src),
    `import type { IconDrawing } from "./drawing.ts";\n\n${drawn
      .map(
        (icon) =>
          `export const ${importName(icon.name)}: IconDrawing = ${JSON.stringify({ name: icon.name, ...icon[style] })};\n`,
      )
      .join("")}`,
  );
  writeFileSync(
    new URL(sprite, dist),
    `<svg xmlns="http://www.w3.org/2000/svg">${[
      ...drawn.map((icon) => ({ name: icon.name, ...icon[style] })),
      ...fileTypeDrawings,
    ]
      .map(
        (icon) =>
          `<symbol id="${icon.name}" viewBox="0 0 24 24" overflow="visible">${markup(icon)}</symbol>`,
      )
      .join("")}</svg>\n`,
  );
}

writeFileSync(
  new URL("named.ts", src),
  `import type { IconDrawing } from "./drawing.ts";\nimport type { IconName } from "./names.ts";\n\nexport const namedIcons: Record<IconName, IconDrawing> = ${JSON.stringify(
    Object.fromEntries(drawn.map(({ name, line }) => [name, { name, ...line }])),
  )};\n`,
);

writeFileSync(
  new URL("models.ts", src),
  `import type { IconModel } from "./model.ts";\n\n${icons
    .map(([name, { body, ring, line, detail, spots, peak, motion, origin, moves }]) => {
      const shape = { body, ring, line, detail, spots, peak, motion, origin, moves };
      return `export const ${importName(name)}: IconModel = ${JSON.stringify({ name, ...shape })};\n`;
    })
    .join("")}`,
);

const key = (name: string) => (/^\w+$/.test(name) ? name : `"${name}"`);
writeFileSync(
  new URL("names.ts", src),
  `export const iconNames = [\n${names.map((name) => `  "${name}",\n`).join("")}] as const;\n\nexport type IconName = (typeof iconNames)[number];\n`,
);
writeFileSync(
  new URL("meanings.ts", src),
  `import type { IconName } from "./names.ts";\n\nexport const iconMeanings: Record<IconName, { area: string; means: string; words: string[] }> = {\n${Object.entries(
    areas,
  )
    .flatMap(([area, drawings]) =>
      Object.entries(drawings).map(
        ([name, { means, words }]) =>
          `  ${key(name)}: {\n    area: "${area}",\n    means: ${JSON.stringify(means)},\n    words: ${JSON.stringify(words).replaceAll(",", ", ")},\n  },\n`,
      ),
    )
    .join("")}};\n`,
);
