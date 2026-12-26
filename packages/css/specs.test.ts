import { existsSync, globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { storyTitle, type ComponentSpec } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { version } from "../core/package.json";

const packages = join(import.meta.dirname, "..");
const kebab = (name: string) => name.replaceAll(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();

const specs = Object.entries(
  import.meta.glob<ComponentSpec>("../core/src/specs/*.ts", { eager: true, import: "default" }),
).map(([file, spec]) => [basename(file, ".ts"), spec] as const);

const examples = import.meta.glob<string>("../solid/src/*/example.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});

const sheet = (name: string) => {
  const file = join(packages, "css/src", `${name}.css`);
  return existsSync(file) ? readFileSync(file, "utf8") : undefined;
};

const everySheet = globSync("*.css", { cwd: join(packages, "css/src") })
  .map((file) => readFileSync(join(packages, "css/src", file), "utf8"))
  .join("\n");

test("every stylesheet has a spec", () => {
  const names = new Set(specs.map(([name]) => name));
  expect(
    globSync("*.css", { cwd: join(packages, "css/src") })
      .map((file) => basename(file, ".css"))
      .filter((name) => !names.has(name)),
  ).toEqual([]);
});

test("components import the icons they draw, so none needs a provider", () => {
  const components = globSync("{solid,react}/src/*/*.tsx", {
    cwd: packages,
    exclude: ["**/{*.test,*.stories,example}.tsx", "**/story-support/**"],
  });
  expect(components.length).toBeGreaterThan(0);
  expect(
    components.filter((file) =>
      /(?<![-\w])(icon|startIcon|endIcon)=(\{[^}]*)?["`]/.test(
        readFileSync(join(packages, file), "utf8"),
      ),
    ),
  ).toEqual([]);
});

test("specs name only components that must not go around them", () => {
  const names = new Set(specs.map(([, spec]) => spec.name));
  expect(
    specs.flatMap(([, { notInside = [] }]) => notInside.filter((name) => !names.has(name))),
  ).toEqual([]);
});

describe.each(specs)("%s spec", (name, spec) => {
  test("is named after its file", () => {
    expect(kebab(spec.name).replace(/^a2-ui/, "a2ui")).toBe(name);
  });

  test("says which version it arrived in, at most the next one", () => {
    const [major, minor] = version.split(".").map(Number);
    const [sinceMajor, sinceMinor] = spec.since.split(".").map(Number);
    expect(sinceMajor).toBeLessThanOrEqual(major!);
    if (sinceMajor === major) expect(sinceMinor).toBeLessThanOrEqual(minor! + 1);
  });

  test("has a stylesheet, a conformance suite, a Solid folder, a story and an example", () => {
    expect(sheet(name)).toBeDefined();
    expect(existsSync(join(packages, "conformance/src", `${name}.ts`))).toBe(true);
    expect(existsSync(join(packages, "solid/src", name, "index.ts"))).toBe(true);
    expect(existsSync(join(packages, "solid/src", name, `${name}.stories.tsx`))).toBe(true);
    expect(examples[`../solid/src/${name}/example.tsx`]).toBeDefined();
  });

  test("has an example that imports the stylesheet of each component it uses", () => {
    const example = examples[`../solid/src/${name}/example.tsx`]!;
    const used = Array.from(example.matchAll(/ from "\.\.\/([a-z0-9-]+)\//g), ([, id]) => id!);
    const loaded = new Set<string>();
    const load = (id: string) => {
      if (loaded.has(id)) return;
      loaded.add(id);
      for (const [, next] of sheet(id)?.matchAll(/@import "\.\/([a-z0-9-]+)\.css"/g) ?? [])
        load(next!);
    };
    for (const [, id] of example.matchAll(/^import "@culmen\/css\/([a-z0-9-]+)\.css";$/gm))
      load(id!);
    expect([name, ...used].filter((id) => sheet(id) !== undefined && !loaded.has(id))).toEqual([]);
  });

  test("titles its story after its category", () => {
    const story = readFileSync(join(packages, "solid/src", name, `${name}.stories.tsx`), "utf8");
    expect(story.match(/^  title: "(.*)",$/m)?.[1]).toBe(storyTitle(spec));
  });

  test("says what the component is for and when to use it", () => {
    expect(spec.summary.length).toBeGreaterThan(20);
    expect(spec.summary.length).toBeLessThanOrEqual(300);
    expect(spec.useWhen.length).toBeGreaterThan(0);
    expect(spec.doNotUseWhen.length).toBeGreaterThan(0);
    expect(spec.a11y.wcag.length).toBeGreaterThan(0);
  });

  test("documents only CSS variables that a stylesheet defines", () => {
    expect(
      spec.cssVars.filter((variable) => !new RegExp(`${variable}\\s*:`).test(everySheet)),
    ).toEqual([]);
  });

  test("names a part for every element class in its markup", () => {
    const parts = new Set(Object.keys(spec.parts).map(kebab));
    const classes = [
      ...spec.markup.html.matchAll(new RegExp(`culmen-${name}__([a-z0-9-]+)`, "g")),
    ].map((match) => match[1]!);
    expect([...new Set(classes)].filter((part) => !parts.has(part))).toEqual([]);
  });
});
