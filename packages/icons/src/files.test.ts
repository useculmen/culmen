import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { fileTypeIcon, fileTypeIconNames } from "./files.ts";

test("picks an icon by exact file name, then by the longest extension", () => {
  expect(fileTypeIcon("package.json")).toBe("nodejs");
  expect(fileTypeIcon("tsconfig.json")).not.toBe("file");
  expect(fileTypeIcon("types.d.ts")).toBe("typescript-def");
  expect(fileTypeIcon("app.test.ts")).toBe("test-ts");
  expect(fileTypeIcon("app.ts")).toBe("typescript");
  expect(fileTypeIcon("archive.tar.gz")).toBe("zip");
});

test("reads the last segment of a path and ignores case", () => {
  expect(fileTypeIcon("packages/app/README.md")).toBe("readme");
  expect(fileTypeIcon("C:\\work\\Photo.JPG")).toBe("image");
});

test("falls back to a plain file", () => {
  expect(fileTypeIcon("Makefile")).toBe("file");
  expect(fileTypeIcon("notes.unknown")).toBe("file");
});

test("the file sprite draws every name", () => {
  const sprite = readFileSync(new URL("../dist/files.svg", import.meta.url), "utf8");
  expect([...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(([, id]) => id)).toEqual(
    fileTypeIconNames,
  );
});
