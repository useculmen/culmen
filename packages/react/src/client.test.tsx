import { expect, test } from "vitest";

const sources = import.meta.glob<string>(
  ["./**/*.{ts,tsx}", "!./**/*.{test,stories,test-d}.*", "!./*/example.tsx", "!./story-support/*"],
  { query: "?raw", import: "default", eager: true },
);

const modules = import.meta.glob<Record<string, unknown>>(
  ["./*/*.tsx", "!./**/*.{test,stories}.tsx", "!./*/example.tsx", "!./story-support/*"],
  { eager: true },
);

const onServer = new Set(["Suspense", "createElement", "memo", "useId", "useMemo"]);

const isClient = (path: string) => sources[path]!.startsWith('"use client";');

const browserNeeds = (source: string) => {
  const imports = [...source.matchAll(/^import (?!type\b)([^;"]*?) ?(?:from )?"([^"]+)";/gm)];
  return [
    ...imports.flatMap(([, names = "", from = ""]) => {
      if (/^(@ui-sdk\/react|react-dom)\b/.test(from)) return [from];
      const values = [...names.matchAll(/(?<!\btype )\b(?!type\b)\w+/g)].map(([name]) => name);
      if (from === "react") return values.filter((name) => !onServer.has(name));
      return from.startsWith(".") ? values.filter((name) => /^use[A-Z]/.test(name)) : [];
    }),
    ...(source.match(/\s(?:on[A-Z]\w*|ref)=/g) ?? []),
  ];
};

test.each(Object.entries(modules))("%s works from a server component", (path, module) => {
  expect(Object.values(module).filter((value) => typeof value !== "function")).toEqual([]);
  if (!isClient(path)) expect(browserNeeds(sources[path]!)).toEqual([]);
});
