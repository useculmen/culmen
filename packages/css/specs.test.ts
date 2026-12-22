import { existsSync, globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { storyTitle, type ComponentSpec } from "@culmen/core";
import { describe, expect, test } from "vitest";

const packages = join(import.meta.dirname, "..");
const kebab = (name: string) => name.replaceAll(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();

const specs = Object.entries(
  import.meta.glob<ComponentSpec>("../core/src/specs/*.ts", { eager: true, import: "default" }),
).map(([file, spec]) => [basename(file, ".ts"), spec] as const);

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
    exclude: ["**/*.{test,stories}.tsx", "**/story-support/**"],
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

describe.each(specs)("%s spec", (name, spec) => {
  test("is named after its file", () => {
    expect(kebab(spec.name).replace(/^a2-ui/, "a2ui")).toBe(name);
  });

  test("has a stylesheet, a conformance suite and a Solid folder", () => {
    expect(sheet(name)).toBeDefined();
    expect(existsSync(join(packages, "conformance/src", `${name}.ts`))).toBe(true);
    expect(existsSync(join(packages, "solid/src", name, "index.ts"))).toBe(true);
    expect(existsSync(join(packages, "solid/src", name, `${name}.stories.tsx`))).toBe(true);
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
