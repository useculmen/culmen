import { expect, test } from "vitest";

const name = (path: string, pattern: RegExp) => path.match(pattern)![1]!;

const stylesheets = new Map(
  Object.entries(
    import.meta.glob<string>("../../css/src/*.css", {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  ).map(([path, source]) => [name(path, /([^/]+)\.css$/), source]),
);

const sources = Object.entries(
  import.meta.glob<string>(["./*/*.{ts,tsx}", "!./**/*.{test,stories}.tsx", "!./*/example.tsx"], {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);

const imported = (component: string, seen = new Set<string>()) => {
  for (const [, dependency] of stylesheets
    .get(component)!
    .matchAll(/@import "\.\/([^"]+)\.css"/g)) {
    if (seen.has(dependency!)) continue;
    seen.add(dependency!);
    imported(dependency!, seen);
  }
  return seen;
};

const rendered = new Map<string, Set<string>>();
for (const [path, source] of sources) {
  const component = name(path, /^\.\/([^/]+)\//);
  const used = rendered.get(component) ?? new Set<string>();
  const drawn = source.replaceAll(/import type [^;]+;/g, "");
  for (const [, other] of drawn.matchAll(/from "\.\.\/([a-z0-9-]+)\//g)) used.add(other!);
  for (const [, block] of source.matchAll(/\bculmen-([a-z0-9]+(?:-[a-z0-9]+)*)(?=[\s"'`]|__)/g))
    used.add(block!);
  rendered.set(component, used);
}

test.each(
  [...rendered]
    .filter(([component]) => stylesheets.has(component))
    .map(([component, used]) => [
      component,
      [...used].filter((other) => other !== component && stylesheets.has(other)),
    ]),
)("%s.css imports the stylesheets of the components it renders", (component, needed) => {
  expect([...imported(component)]).toEqual(expect.arrayContaining(needed));
});
