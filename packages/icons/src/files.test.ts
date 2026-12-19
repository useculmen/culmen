import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { fileIcon, fileIconNames } from "./files.ts";

test("picks an icon by exact file name, then by the longest extension", () => {
  expect(fileIcon("package.json")).toBe("nodejs");
  expect(fileIcon("tsconfig.json")).not.toBe("file");
  expect(fileIcon("types.d.ts")).toBe("typescript-def");
  expect(fileIcon("app.test.ts")).toBe("test-ts");
  expect(fileIcon("app.ts")).toBe("typescript");
  expect(fileIcon("archive.tar.gz")).toBe("zip");
});

test("reads the last segment of a path and ignores case", () => {
  expect(fileIcon("packages/app/README.md")).toBe("readme");
  expect(fileIcon("C:\\work\\Photo.JPG")).toBe("image");
});

test("falls back to a plain file", () => {
  expect(fileIcon("Makefile")).toBe("file");
  expect(fileIcon("notes.unknown")).toBe("file");
});

test("the file sprite draws every name", () => {
  const sprite = readFileSync(new URL("../dist/files.svg", import.meta.url), "utf8");
  expect([...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(([, id]) => id)).toEqual(fileIconNames);
});
