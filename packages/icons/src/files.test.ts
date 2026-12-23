import { expect, test } from "vitest";
import { fileTypes as shapes } from "../drawings/file-types.ts";
import { fileTypes } from "./file-types.ts";
import { fileTypeIcon, fileTypeStyles, nameFileType } from "./files.ts";
import { loadedIcon, loadIcon } from "./load.ts";

test("picks an icon by exact file name, then by the longest extension", () => {
  expect(fileTypeIcon("package.json")).toBe("file-type-node");
  expect(fileTypeIcon("tsconfig.json")).not.toBe("file-type-other");
  expect(fileTypeIcon("types.d.ts")).toBe("file-type-typescript-types");
  expect(fileTypeIcon("app.test.ts")).toBe("file-type-typescript-test");
  expect(fileTypeIcon("app.ts")).toBe("file-type-typescript");
  expect(fileTypeIcon("app.ts", "filled")).toBe("file-type-typescript-filled");
  expect(fileTypeIcon("archive.tar.gz")).toBe("file-type-archive");
});

test("reads the last segment of a path and ignores case", () => {
  expect(fileTypeIcon("packages/app/README.md")).toBe("file-type-readme");
  expect(fileTypeIcon("C:\\work\\Photo.JPG")).toBe("file-type-image");
});

test("falls back to a plain file", () => {
  expect(fileTypeIcon("Makefile")).toBe("file-type-other");
  expect(fileTypeIcon("notes.unknown")).toBe("file-type-other");
  expect(fileTypeIcon("constructor")).toBe("file-type-other");
  expect(fileTypeIcon("notes.constructor")).toBe("file-type-other");
});

test("loads a drawing for every type in every style", async () => {
  await loadIcon("file-type-other");
  expect(loadedIcon("search")).toBeUndefined();
  const names = fileTypes.flatMap((type) =>
    fileTypeStyles.map((style) => nameFileType(type, style)),
  );
  expect(names.filter((name) => loadedIcon(name)?.name !== name)).toEqual([]);
});

const luminance = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
};

test.each([
  ["light", 0, "#f3f4f7"],
  ["dark", 1, "#1b2130"],
] as const)("every color stands out on a %s surface", (_, mode, surface) => {
  const contrast = (color: string) => {
    const [dim, bright] = [luminance(color), luminance(surface)].toSorted((a, b) => a - b);
    return (bright! + 0.05) / (dim! + 0.05);
  };
  expect(Object.entries(shapes).filter(([, { color }]) => contrast(color[mode]) < 4.5)).toEqual([]);
});
