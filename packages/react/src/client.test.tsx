import { expect, test } from "vitest";

const sources = import.meta.glob<string>("./*/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
});

const modules = import.meta.glob<Record<string, unknown>>(
  ["./*/*.tsx", "!./**/*.{test,stories}.tsx", "!./*/example.tsx", "!./story-support/*"],
  { eager: true },
);

test.each(Object.entries(modules))("%s works from a server component", (path, module) => {
  expect(sources[path]).toMatch(/^"use client";/);
  expect(Object.values(module).filter((value) => typeof value !== "function")).toEqual([]);
});
