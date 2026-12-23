import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileTypes, type FileTypeShape } from "../drawings/file-types.ts";
import { importName } from "./draw.ts";
import { fileTypeDrawings } from "./draw-file-type.ts";

const theme = new URL(".", import.meta.resolve("material-icon-theme/package.json"));
const manifest: {
  fileNames: Record<string, string>;
  fileExtensions: Record<string, string>;
} = JSON.parse(readFileSync(new URL("dist/material-icons.json", theme), "utf8"));

const types: Record<string, string> = Object.fromEntries(
  Object.entries<FileTypeShape>(fileTypes).flatMap(([type, { matches }]) =>
    matches.map((icon) => [icon, type]),
  ),
);

const pick = (entries: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(entries)
      .filter(([, icon]) => types[icon])
      .map(([key, icon]) => [key.toLowerCase(), types[icon]!] as const)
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

writeFileSync(
  new URL("../src/file-types.ts", import.meta.url),
  `export const fileTypes = ${JSON.stringify(Object.keys(fileTypes))} as const;\n\nexport type FileType = (typeof fileTypes)[number];\n`,
);

writeFileSync(
  new URL("../src/file-drawings.ts", import.meta.url),
  `import type { IconDrawing } from "./drawing.ts";\nimport type { FileTypeIconName } from "./files.ts";\n\nexport const fileTypeDrawings: Record<FileTypeIconName, IconDrawing> = ${JSON.stringify(
    Object.fromEntries(fileTypeDrawings.map((drawing) => [drawing.name, drawing])),
  )};\n`,
);

writeFileSync(
  new URL("../src/file-type-icons.ts", import.meta.url),
  `import type { IconDrawing } from "./drawing.ts";\n\n${fileTypeDrawings
    .map(
      (drawing) =>
        `export const ${importName(drawing.name)}: IconDrawing = ${JSON.stringify(drawing)};\n`,
    )
    .join("")}`,
);

const dist = new URL("../dist/", import.meta.url);
mkdirSync(dist, { recursive: true });
copyFileSync(new URL("LICENSE", theme), new URL("LICENSE-material-icon-theme", dist));
